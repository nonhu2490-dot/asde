import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_BUSINESS_HOURS,
  DEFAULT_PLANS,
  DEFAULT_PROFESSIONALS,
  DEFAULT_SERVICES,
  DEFAULT_SHOP_CONFIG,
  isLegacySeededServices,
} from '../data/defaults';
import type {
  Appointment,
  AppointmentStatus,
  BusinessHour,
  PlanItem,
  ProductItem,
  Professional,
  ServiceItem,
  ShopConfig,
} from '../types/barbershop';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

function sanitizeId(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 120) || `id-${Date.now()}`;
}

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export function createClientBookingId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `apt-${Date.now()}-${rand}`;
}

export async function migrateLegacyServicesIfNeeded(): Promise<void> {
  try {
    const legacyIds = ['corte', 'barba', 'corte-barba', 'sobrancelha'] as const;
    const corteMaquinaSnap = await getDoc(doc(db, 'services', 'corte-maquina'));
    if (corteMaquinaSnap.exists()) {
      return;
    }

    const legacySnaps = await Promise.all(
      legacyIds.map((id) => getDoc(doc(db, 'services', id)))
    );
    const existingLegacy = legacySnaps
      .filter((snap) => snap.exists())
      .map((snap) => ({
        id: snap.id,
        price: Number((snap.data() as { price?: unknown }).price ?? 0),
      }));

    const hasLegacyCatalog = isLegacySeededServices(existingLegacy);
    let shouldSeedEmptyCatalog = false;
    if (!hasLegacyCatalog && existingLegacy.length === 0) {
      const anyServiceSnap = await getDocs(query(collection(db, 'services'), limit(1)));
      shouldSeedEmptyCatalog = anyServiceSnap.empty;
    }

    if (!hasLegacyCatalog && !shouldSeedEmptyCatalog) {
      return;
    }

    const batch = writeBatch(db);
    for (const s of DEFAULT_SERVICES) {
      batch.set(doc(db, 'services', s.id), {
        name: s.name,
        description: s.description,
        price: s.price,
        durationMinutes: s.durationMinutes,
        active: s.active,
        updatedAt: serverTimestamp(),
      });
    }

    if (hasLegacyCatalog) {
      batch.delete(doc(db, 'services', 'corte'));
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'services');
  }
}

export async function seedInitialDatabaseIfNeeded(): Promise<void> {
  let configExists = false;
  try {
    const configRef = doc(db, 'shopConfig', 'main');
    const existing = await getDoc(configRef);
    configExists = existing.exists();

    if (!configExists) {
      const batch = writeBatch(db);
      batch.set(configRef, {
        ...DEFAULT_SHOP_CONFIG,
        updatedAt: serverTimestamp(),
      });

      for (const h of DEFAULT_BUSINESS_HOURS) {
        batch.set(doc(db, 'businessHours', h.dayKey), {
          dayKey: h.dayKey,
          dayIndex: h.dayIndex,
          dayName: h.dayName,
          isOpen: h.isOpen,
          intervals: h.intervals,
          updatedAt: serverTimestamp(),
        });
      }

      for (const p of DEFAULT_PROFESSIONALS) {
        batch.set(doc(db, 'professionals', p.id), {
          name: p.name,
          role: p.role,
          bio: p.bio,
          photoUrl: p.photoUrl,
          active: p.active,
          updatedAt: serverTimestamp(),
        });
      }

      for (const s of DEFAULT_SERVICES) {
        batch.set(doc(db, 'services', s.id), {
          name: s.name,
          description: s.description,
          price: s.price,
          durationMinutes: s.durationMinutes,
          active: s.active,
          updatedAt: serverTimestamp(),
        });
      }

      for (const plan of DEFAULT_PLANS) {
        batch.set(doc(db, 'plans', plan.id), {
          name: plan.name,
          includedServices: plan.includedServices,
          price: plan.price,
          billingCycle: plan.billingCycle,
          description: plan.description,
          active: plan.active,
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      return;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'shopConfig/main');
  }

  if (configExists) {
    await migrateLegacyServicesIfNeeded();
  }
}

export async function createAppointmentAtomic(input: {
  professionalId: string;
  professionalName: string;
  serviceId: string;
  serviceName: string;
  servicePrice: number;
  durationMinutes: number;
  date: string;
  time: string;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  notes: string;
  paymentMethod: string;
}): Promise<string> {
  const id = createClientBookingId();
  try {
    const batch = writeBatch(db);
    const appointmentRef = doc(db, 'appointments', id);
    const slotRef = doc(db, 'bookedSlots', id);

    batch.set(appointmentRef, {
      professionalId: sanitizeId(input.professionalId),
      professionalName: clampStr(input.professionalName, 80),
      serviceId: sanitizeId(input.serviceId),
      serviceName: clampStr(input.serviceName, 80),
      servicePrice: Math.max(0, Number(input.servicePrice) || 0),
      durationMinutes: Math.min(480, Math.max(5, Math.round(input.durationMinutes))),
      date: clampStr(input.date, 10),
      time: clampStr(input.time, 5),
      clientName: clampStr(input.clientName, 100),
      clientPhone: clampStr(input.clientPhone, 30),
      clientEmail: clampStr(input.clientEmail || '', 120),
      notes: clampStr(input.notes, 400),
      paymentMethod: clampStr(input.paymentMethod, 40),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(slotRef, {
      appointmentId: id,
      professionalId: sanitizeId(input.professionalId),
      date: clampStr(input.date, 10),
      time: clampStr(input.time, 5),
      durationMinutes: Math.min(480, Math.max(5, Math.round(input.durationMinutes))),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `appointments/${id}`);
  }
}

export async function updateShopConfig(config: ShopConfig): Promise<void> {
  const ref = doc(db, 'shopConfig', 'main');
  try {
    await setDoc(ref, {
      shopName: clampStr(config.shopName, 80),
      slogan: clampStr(config.slogan, 300),
      address: clampStr(config.address, 200),
      logoUrl: config.logoUrl.slice(0, 500000),
      defaultTheme: config.defaultTheme === 'light' ? 'light' : 'dark',
      whatsappNumber: clampStr(config.whatsappNumber, 25),
      whatsappUrl: clampStr(config.whatsappUrl, 300),
      instagramUrl: clampStr(config.instagramUrl, 300),
      instagramHandle: clampStr(config.instagramHandle, 60),
      paymentMethods: config.paymentMethods.slice(0, 10).map((p) => clampStr(p, 40)).filter(Boolean),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'shopConfig/main');
  }
}

export async function updateBusinessHour(hour: BusinessHour): Promise<void> {
  const ref = doc(db, 'businessHours', hour.dayKey);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        isOpen: Boolean(hour.isOpen),
        intervals: hour.intervals.slice(0, 4).map((i) => clampStr(i, 20)).filter(Boolean),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        dayKey: hour.dayKey,
        dayIndex: hour.dayIndex,
        dayName: clampStr(hour.dayName, 30),
        isOpen: Boolean(hour.isOpen),
        intervals: hour.intervals.slice(0, 4).map((i) => clampStr(i, 20)).filter(Boolean),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `businessHours/${hour.dayKey}`);
  }
}

export async function saveProfessional(prof: Professional): Promise<void> {
  const id = sanitizeId(prof.id || `prof-${Date.now()}`);
  try {
    await setDoc(doc(db, 'professionals', id), {
      name: clampStr(prof.name, 80),
      role: clampStr(prof.role, 80),
      bio: clampStr(prof.bio, 300),
      photoUrl: prof.photoUrl.slice(0, 500000),
      active: Boolean(prof.active),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `professionals/${id}`);
  }
}

export async function removeProfessional(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'professionals', sanitizeId(id)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `professionals/${id}`);
  }
}

export async function saveService(service: ServiceItem): Promise<void> {
  const id = sanitizeId(service.id || `srv-${Date.now()}`);
  try {
    await setDoc(doc(db, 'services', id), {
      name: clampStr(service.name, 80),
      description: clampStr(service.description, 300),
      price: Math.max(0, Number(service.price) || 0),
      durationMinutes: Math.min(480, Math.max(5, Math.round(service.durationMinutes))),
      active: Boolean(service.active),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `services/${id}`);
  }
}

export async function removeService(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'services', sanitizeId(id)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `services/${id}`);
  }
}

export async function savePlan(plan: PlanItem): Promise<void> {
  const id = sanitizeId(plan.id || `plan-${Date.now()}`);
  try {
    await setDoc(doc(db, 'plans', id), {
      name: clampStr(plan.name, 120),
      includedServices: clampStr(plan.includedServices, 150),
      price: Math.max(0, Number(plan.price) || 0),
      billingCycle: clampStr(plan.billingCycle, 30),
      description: clampStr(plan.description, 400),
      active: Boolean(plan.active),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `plans/${id}`);
  }
}

export async function removePlan(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'plans', sanitizeId(id)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `plans/${id}`);
  }
}

export async function saveProduct(product: ProductItem): Promise<void> {
  const id = sanitizeId(product.id || `prod-${Date.now()}`);
  try {
    await setDoc(doc(db, 'products', id), {
      name: clampStr(product.name, 100),
      description: clampStr(product.description, 400),
      price: Math.max(0, Number(product.price) || 0),
      category: clampStr(product.category, 60),
      imageUrl: product.imageUrl.slice(0, 500000),
      stock: Math.max(0, Math.round(Number(product.stock) || 0)),
      active: Boolean(product.active),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${id}`);
  }
}

export async function removeProduct(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', sanitizeId(id)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${id}`);
  }
}

export async function updateAppointmentAdmin(
  apt: Appointment,
  patch: {
    status?: AppointmentStatus;
    date?: string;
    time?: string;
    professionalId?: string;
    professionalName?: string;
    notes?: string;
  }
): Promise<void> {
  try {
    const batch = writeBatch(db);
    const aptRef = doc(db, 'appointments', apt.id);
    const slotRef = doc(db, 'bookedSlots', apt.id);

    const nextStatus = patch.status ?? apt.status;
    const nextDate = patch.date ?? apt.date;
    const nextTime = patch.time ?? apt.time;
    const nextProfId = patch.professionalId ?? apt.professionalId;
    const nextProfName = patch.professionalName ?? apt.professionalName;

    batch.update(aptRef, {
      status: nextStatus,
      date: clampStr(nextDate, 10),
      time: clampStr(nextTime, 5),
      professionalId: sanitizeId(nextProfId),
      professionalName: clampStr(nextProfName, 80),
      notes: clampStr(patch.notes ?? apt.notes, 400),
      updatedAt: serverTimestamp(),
    });

    batch.update(slotRef, {
      status: nextStatus,
      date: clampStr(nextDate, 10),
      time: clampStr(nextTime, 5),
      professionalId: sanitizeId(nextProfId),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${apt.id}`);
  }
}

export async function deleteAppointmentAdmin(id: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'appointments', sanitizeId(id)));
    batch.delete(doc(db, 'bookedSlots', sanitizeId(id)));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `appointments/${id}`);
  }
}

export async function registerAdminUid(uid: string, email: string, pushEnabled: boolean): Promise<void> {
  try {
    await setDoc(doc(db, 'admins', sanitizeId(uid)), {
      email: clampStr(email, 120),
      role: 'admin',
      pushEnabled: Boolean(pushEnabled),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${uid}`);
  }
}

export async function updateAdminPushPreference(uid: string, pushEnabled: boolean): Promise<void> {
  try {
    const ref = doc(db, 'admins', sanitizeId(uid));
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        pushEnabled: Boolean(pushEnabled),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `admins/${uid}`);
  }
}
