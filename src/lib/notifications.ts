import type { Appointment } from '../types/barbershop';
import { formatDateBRShort } from './schedule';

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestAdminNotificationPermission(): Promise<NotificationPermission> {
  if (!isNotificationSupported()) return 'denied';
  if (Notification.permission === 'granted') return 'granted';
  return Notification.requestPermission();
}

export async function showAdminPushNotification(
  title: string,
  body: string,
  tag = 'js-barbearia-alert'
): Promise<boolean> {
  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      if (registration && 'showNotification' in registration) {
        await registration.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag,
          data: { url: '/admin' },
        });
        return true;
      }
    }

    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      tag,
    });
    return true;
  } catch {
    return false;
  }
}

export async function notifyNewAppointment(apt: Appointment): Promise<boolean> {
  const title = 'Novo Agendamento — JS Barbearia';
  const body = `${apt.clientName} agendou ${apt.serviceName} com ${apt.professionalName} em ${formatDateBRShort(apt.date)} às ${apt.time}.`;
  return showAdminPushNotification(title, body, `apt-${apt.id}`);
}
