import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_BUSINESS_HOURS,
  DEFAULT_PLANS,
  DEFAULT_PROFESSIONALS,
  DEFAULT_SERVICES,
  DEFAULT_SHOP_CONFIG,
  isLegacySeededServices,
  sortServicesCanonical,
} from '../data/defaults';
import { auth, db } from '../lib/firebase';
import { notifyNewAppointment } from '../lib/notifications';
import { seedInitialDatabaseIfNeeded } from '../services/firestoreService';
import type {
  Appointment,
  BookedSlot,
  BusinessHour,
  DayKey,
  PlanItem,
  ProductItem,
  Professional,
  ServiceItem,
  ShopConfig,
  ThemeMode,
} from '../types/barbershop';

function readCached<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeCached(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

interface ShopContextValue {
  shopConfig: ShopConfig;
  businessHours: BusinessHour[];
  professionals: Professional[];
  services: ServiceItem[];
  plans: PlanItem[];
  products: ProductItem[];
  bookedSlots: BookedSlot[];
  appointments: Appointment[];
  theme: ThemeMode;
  setLocalTheme: (mode: ThemeMode) => void;
  user: User | null;
  authReady: boolean;
  isCloudAdmin: boolean;
  adminSessionActive: boolean;
  setAdminSessionActive: (active: boolean) => void;
  latestAppointmentAlert: Appointment | null;
  dismissAppointmentAlert: () => void;
  pushEnabled: boolean;
  setPushEnabled: (enabled: boolean) => void;
  loadingInitial: boolean;
}

const ShopContext = createContext<ShopContextValue | undefined>(undefined);

export const ShopProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [shopConfig, setShopConfig] = useState<ShopConfig>(() =>
    readCached('js_cache_config', DEFAULT_SHOP_CONFIG)
  );
  const [businessHours, setBusinessHours] = useState<BusinessHour[]>(() =>
    readCached('js_cache_hours', DEFAULT_BUSINESS_HOURS)
  );
  const [professionals, setProfessionals] = useState<Professional[]>(() =>
    readCached('js_cache_pros', DEFAULT_PROFESSIONALS)
  );
  const [services, setServices] = useState<ServiceItem[]>(() => {
    const cached = readCached('js_cache_services_v2', DEFAULT_SERVICES);
    return isLegacySeededServices(cached)
      ? DEFAULT_SERVICES
      : sortServicesCanonical(cached);
  });
  const [plans, setPlans] = useState<PlanItem[]>(() =>
    readCached('js_cache_plans', DEFAULT_PLANS)
  );
  const [products, setProducts] = useState<ProductItem[]>(() =>
    readCached('js_cache_products', [])
  );
  const [bookedSlots, setBookedSlots] = useState<BookedSlot[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const cachedDefaultTheme: ThemeMode =
    readCached<ShopConfig>('js_cache_config', DEFAULT_SHOP_CONFIG).defaultTheme === 'light'
      ? 'light'
      : 'dark';
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('js_user_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return cachedDefaultTheme;
  });
  const lastRemoteThemeRef = useRef<ThemeMode>(cachedDefaultTheme);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isRegisteredAdminDoc, setIsRegisteredAdminDoc] = useState(false);
  const [adminSessionActive, setAdminSessionActiveState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem('js_admin_session') === '1';
  });
  const [latestAppointmentAlert, setLatestAppointmentAlert] = useState<Appointment | null>(null);
  const [pushEnabled, setPushEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('js_admin_push_enabled') === 'true';
  });
  const [loadingInitial, setLoadingInitial] = useState(false);

  const initialAppointmentsLoadedRef = useRef(false);
  const seededRef = useRef(false);

  const isBootstrapOwner =
    Boolean(user) &&
    ((user?.email === 'juniorwebcode@gmail.com' && user?.emailVerified === true) ||
      user?.uid === 'PzfmxvmaS5V4trUVZ1dXNqIPmLN2');

  const isCloudAdmin = isBootstrapOwner || isRegisteredAdminDoc;

  // Apply theme to <html> and <meta name="theme-color">
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0A0A0A' : '#FAFAFA');
    }
  }, [theme]);

  const setAdminSessionActive = (active: boolean) => {
    setAdminSessionActiveState(active);
    if (typeof window !== 'undefined') {
      if (active) {
        sessionStorage.setItem('js_admin_session', '1');
      } else {
        sessionStorage.removeItem('js_admin_session');
      }
    }
  };

  const setLocalTheme = (mode: ThemeMode) => {
    setTheme(mode);
    if (typeof window !== 'undefined') {
      localStorage.setItem('js_user_theme', mode);
    }
  };

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setIsRegisteredAdminDoc(false);
        setAdminSessionActiveState(false);
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem('js_admin_session');
        }
      }
    });
    return unsub;
  }, []);

  // Registered admin doc listener
  useEffect(() => {
    if (!authReady || !user) {
      setIsRegisteredAdminDoc(false);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'admins', user.uid),
      (snap) => {
        setIsRegisteredAdminDoc(snap.exists());
      },
      () => {
        setIsRegisteredAdminDoc(false);
      }
    );
    return unsub;
  }, [authReady, user?.uid]);

  // Seed initial defaults once when cloud admin logs in
  useEffect(() => {
    if (authReady && isCloudAdmin && !seededRef.current) {
      seededRef.current = true;
      void seedInitialDatabaseIfNeeded();
    }
  }, [authReady, isCloudAdmin]);

  // Public real-time listeners with SWR localStorage persistence
  useEffect(() => {
    const unsubConfig = onSnapshot(
      doc(db, 'shopConfig', 'main'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as ShopConfig;
          const merged = { ...DEFAULT_SHOP_CONFIG, ...data };
          setShopConfig(merged);
          writeCached('js_cache_config', merged);
          const nextTheme: ThemeMode = data.defaultTheme === 'light' ? 'light' : 'dark';
          if (nextTheme !== lastRemoteThemeRef.current) {
            lastRemoteThemeRef.current = nextTheme;
            setTheme(nextTheme);
          }
        }
        setLoadingInitial(false);
      },
      () => {
        setLoadingInitial(false);
      }
    );

    const unsubHours = onSnapshot(
      query(collection(db, 'businessHours'), where('dayIndex', '>=', 0), limit(7)),
      (snap) => {
        if (!snap.empty) {
          const items = snap.docs
            .map((d) => ({ id: d.id as DayKey, ...(d.data() as Omit<BusinessHour, 'id'>) }))
            .sort((a, b) => a.dayIndex - b.dayIndex);
          setBusinessHours(items);
          writeCached('js_cache_hours', items);
        }
      },
      () => {}
    );

    const profQuery = isCloudAdmin
      ? query(collection(db, 'professionals'), limit(30))
      : query(collection(db, 'professionals'), where('active', '==', true), limit(30));
    const unsubProfs = onSnapshot(
      profQuery,
      (snap) => {
        if (!snap.empty) {
          const items = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Professional, 'id'>),
          }));
          setProfessionals(items);
          writeCached('js_cache_pros', items);
        }
      },
      () => {}
    );

    const servicesQuery = isCloudAdmin
      ? query(collection(db, 'services'), limit(50))
      : query(collection(db, 'services'), where('active', '==', true), limit(50));
    const unsubServices = onSnapshot(
      servicesQuery,
      (snap) => {
        if (!snap.empty) {
          const items = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ServiceItem, 'id'>),
          }));
          if (isLegacySeededServices(items)) {
            setServices(DEFAULT_SERVICES);
            return;
          }
          const sorted = sortServicesCanonical(items);
          setServices(sorted);
          writeCached('js_cache_services_v2', sorted);
        }
      },
      () => {}
    );

    const plansQuery = isCloudAdmin
      ? query(collection(db, 'plans'), limit(20))
      : query(collection(db, 'plans'), where('active', '==', true), limit(20));
    const unsubPlans = onSnapshot(
      plansQuery,
      (snap) => {
        if (!snap.empty) {
          const items = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<PlanItem, 'id'>),
          }));
          setPlans(items);
          writeCached('js_cache_plans', items);
        }
      },
      () => {}
    );

    const productsQuery = isCloudAdmin
      ? query(collection(db, 'products'), limit(50))
      : query(collection(db, 'products'), where('active', '==', true), limit(50));
    const unsubProducts = onSnapshot(
      productsQuery,
      (snap) => {
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ProductItem, 'id'>),
        }));
        setProducts(items);
        writeCached('js_cache_products', items);
      },
      () => {}
    );

    const unsubSlots = onSnapshot(
      query(collection(db, 'bookedSlots'), where('date', '>=', ''), limit(200)),
      (snap) => {
        setBookedSlots(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BookedSlot, 'id'>) }))
        );
      },
      () => {}
    );

    return () => {
      unsubConfig();
      unsubHours();
      unsubProfs();
      unsubServices();
      unsubPlans();
      unsubProducts();
      unsubSlots();
    };
  }, [isCloudAdmin]);

  // Admin-only appointments listener + real-time Push Notification trigger
  useEffect(() => {
    if (!authReady || !isCloudAdmin) {
      initialAppointmentsLoadedRef.current = false;
      setAppointments([]);
      return;
    }

    const q = query(
      collection(db, 'appointments'),
      orderBy('createdAt', 'desc'),
      limit(150)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Appointment, 'id'>),
        }));
        setAppointments(list);

        if (!initialAppointmentsLoadedRef.current) {
          initialAppointmentsLoadedRef.current = true;
          return;
        }

        for (const change of snap.docChanges()) {
          if (change.type === 'added') {
            const newApt: Appointment = {
              id: change.doc.id,
              ...(change.doc.data() as Omit<Appointment, 'id'>),
            };
            setLatestAppointmentAlert(newApt);
            if (pushEnabled) {
              void notifyNewAppointment(newApt);
            }
          }
        }
      },
      () => {}
    );

    return unsub;
  }, [authReady, isCloudAdmin, pushEnabled]);

  const handleSetPushEnabled = (enabled: boolean) => {
    setPushEnabled(enabled);
    if (typeof window !== 'undefined') {
      localStorage.setItem('js_admin_push_enabled', String(enabled));
    }
  };

  return (
    <ShopContext.Provider
      value={{
        shopConfig,
        businessHours,
        professionals,
        services,
        plans,
        products,
        bookedSlots,
        appointments,
        theme,
        setLocalTheme,
        user,
        authReady,
        isCloudAdmin,
        adminSessionActive,
        setAdminSessionActive,
        latestAppointmentAlert,
        dismissAppointmentAlert: () => setLatestAppointmentAlert(null),
        pushEnabled,
        setPushEnabled: handleSetPushEnabled,
        loadingInitial,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
};

export function useShop(): ShopContextValue {
  const ctx = useContext(ShopContext);
  if (!ctx) {
    throw new Error('useShop must be used within ShopProvider');
  }
  return ctx;
}
