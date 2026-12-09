export type ThemeMode = 'dark' | 'light';

export type DayKey = 'dom' | 'seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab';

export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';

export interface ShopConfig {
  shopName: string;
  slogan: string;
  address: string;
  logoUrl: string;
  defaultTheme: ThemeMode;
  whatsappNumber: string;
  whatsappUrl: string;
  instagramUrl: string;
  instagramHandle: string;
  paymentMethods: string[];
  updatedAt?: unknown;
}

export interface BusinessHour {
  id: DayKey;
  dayKey: DayKey;
  dayIndex: number;
  dayName: string;
  isOpen: boolean;
  intervals: string[];
  updatedAt?: unknown;
}

export interface Professional {
  id: string;
  name: string;
  role: string;
  bio: string;
  photoUrl: string;
  active: boolean;
  updatedAt?: unknown;
}

export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  price: number;
  durationMinutes: number;
  active: boolean;
  updatedAt?: unknown;
}

export interface PlanItem {
  id: string;
  name: string;
  includedServices: string;
  price: number;
  billingCycle: string;
  description: string;
  active: boolean;
  updatedAt?: unknown;
}

export interface ProductItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string;
  stock: number;
  active: boolean;
  updatedAt?: unknown;
}

export interface BookedSlot {
  id: string;
  appointmentId: string;
  professionalId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  durationMinutes: number;
  status: AppointmentStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Appointment {
  id: string;
  professionalId: string;
  professionalName: string;
  serviceId: string;
  serviceName: string;
  servicePrice: number;
  durationMinutes: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  notes: string;
  paymentMethod: string;
  status: AppointmentStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  role: 'admin';
  pushEnabled: boolean;
  updatedAt?: unknown;
}
