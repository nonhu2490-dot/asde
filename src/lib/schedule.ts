import type { BookedSlot, BusinessHour } from '../types/barbershop';

const RIO_TZ = 'America/Sao_Paulo';

export function getRioNowParts(now = new Date()): {
  dateStr: string;
  timeMinutes: number;
  dayIndex: number;
} {
  const dateFmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: RIO_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const timeFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: RIO_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const dateStr = dateFmt.format(now);
  const [hh, mm] = timeFmt.format(now).split(':').map(Number);
  const [y, m, d] = dateStr.split('-').map(Number);
  const localMidnight = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return {
    dateStr,
    timeMinutes: hh * 60 + mm,
    dayIndex: localMidnight.getUTCDay(),
  };
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days, 12, 0, 0));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getDayIndexFromDateStr(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
}

export function formatDateBRShort(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y.slice(-2)}`;
}

export function formatDateBRFull(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'UTC',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  }).format(dt);
}

export function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTimeStr(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export interface SlotCandidate {
  time: string;
  available: boolean;
  reason?: 'past' | 'booked';
}

export function generateDaySlots(
  dateStr: string,
  businessHours: BusinessHour[],
  bookedSlots: BookedSlot[],
  professionalId: string,
  serviceDurationMinutes = 30,
  now = new Date()
): SlotCandidate[] {
  const dayIndex = getDayIndexFromDateStr(dateStr);
  const dayRule = businessHours.find((h) => h.dayIndex === dayIndex);

  if (!dayRule || !dayRule.isOpen || dayRule.intervals.length === 0) {
    return [];
  }

  const rioNow = getRioNowParts(now);
  const isToday = dateStr === rioNow.dateStr;
  const activeBookings = bookedSlots.filter(
    (b) =>
      b.professionalId === professionalId &&
      b.date === dateStr &&
      b.status !== 'cancelled'
  );

  const slots: SlotCandidate[] = [];
  const step = 30;

  for (const interval of dayRule.intervals) {
    const parts = interval.split('-').map((s) => s.trim());
    if (parts.length !== 2) continue;
    const startMin = parseTimeToMinutes(parts[0]);
    const endMin = parseTimeToMinutes(parts[1]);
    if (Number.isNaN(startMin) || Number.isNaN(endMin) || endMin <= startMin) continue;

    for (let t = startMin; t + serviceDurationMinutes <= endMin; t += step) {
      const timeStr = minutesToTimeStr(t);
      const isPast = isToday && t <= rioNow.timeMinutes;

      const overlaps = activeBookings.some((b) => {
        const bStart = parseTimeToMinutes(b.time);
        const bEnd = bStart + (b.durationMinutes || 30);
        const candEnd = t + serviceDurationMinutes;
        return t < bEnd && candEnd > bStart;
      });

      slots.push({
        time: timeStr,
        available: !isPast && !overlaps,
        reason: isPast ? 'past' : overlaps ? 'booked' : undefined,
      });
    }
  }

  return slots;
}

export function getNextAvailableSlot(
  professionalId: string,
  businessHours: BusinessHour[],
  bookedSlots: BookedSlot[],
  durationMinutes = 30,
  now = new Date()
): { date: string; time: string; formatted: string } | null {
  const rioNow = getRioNowParts(now);

  for (let offset = 0; offset < 21; offset++) {
    const dateStr = addDaysToDateStr(rioNow.dateStr, offset);
    const candidates = generateDaySlots(
      dateStr,
      businessHours,
      bookedSlots,
      professionalId,
      durationMinutes,
      now
    );
    const firstOpen = candidates.find((c) => c.available);
    if (firstOpen) {
      return {
        date: dateStr,
        time: firstOpen.time,
        formatted: `${formatDateBRShort(dateStr)} ${firstOpen.time}`,
      };
    }
  }

  return null;
}

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function getShopOpenStatus(
  businessHours: BusinessHour[],
  now = new Date()
): { isOpenNow: boolean; currentLabel: string; detail: string } {
  const rioNow = getRioNowParts(now);
  const todayRule = businessHours.find((h) => h.dayIndex === rioNow.dayIndex);

  if (todayRule && todayRule.isOpen && todayRule.intervals.length > 0) {
    for (const interval of todayRule.intervals) {
      const parts = interval.split('-').map((s) => s.trim());
      if (parts.length !== 2) continue;
      const start = parseTimeToMinutes(parts[0]);
      const end = parseTimeToMinutes(parts[1]);
      if (rioNow.timeMinutes >= start && rioNow.timeMinutes < end) {
        return {
          isOpenNow: true,
          currentLabel: 'Aberto agora',
          detail: `Atendimento hoje até ${parts[1]}`,
        };
      }
      if (rioNow.timeMinutes < start) {
        return {
          isOpenNow: false,
          currentLabel: 'Fechado agora',
          detail: `Abre hoje às ${parts[0]}`,
        };
      }
    }
  }

  for (let offset = 1; offset <= 7; offset++) {
    const nextDateStr = addDaysToDateStr(rioNow.dateStr, offset);
    const nextDayIndex = getDayIndexFromDateStr(nextDateStr);
    const rule = businessHours.find((h) => h.dayIndex === nextDayIndex);
    if (rule && rule.isOpen && rule.intervals.length > 0) {
      const firstOpen = rule.intervals[0].split('-')[0]?.trim() || '';
      return {
        isOpenNow: false,
        currentLabel: 'Fechado agora',
        detail:
          offset === 1
            ? `Abre amanhã às ${firstOpen}`
            : `Abre ${rule.dayName.split('-')[0]} às ${firstOpen}`,
      };
    }
  }

  return {
    isOpenNow: false,
    currentLabel: 'Fechado agora',
    detail: 'Consulte nossos horários acima',
  };
}
