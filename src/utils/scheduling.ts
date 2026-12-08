import type {
  Appointment,
  BlockedDate,
  BusinessHour,
  BusinessSettings,
  Service,
} from '../types/database';

export interface TimeSlot {
  start: Date;
  end: Date;
  label: string;
  startTimeDb: string;
  endTimeDb: string;
  isAvailable: boolean;
  unavailableReason?: string;
}

export const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export function parseDateParts(dateStr: string | null | undefined): {
  year: number;
  month: number;
  day: number;
} {
  if (typeof dateStr !== 'string' || !dateStr.includes('-')) {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
    };
  }
  const parts = dateStr.split('-');
  const year = Number.parseInt(parts[0] ?? '2026', 10);
  const month = Number.parseInt(parts[1] ?? '1', 10);
  const day = Number.parseInt(parts[2] ?? '1', 10);
  return {
    year: Number.isFinite(year) ? year : 2026,
    month: Number.isFinite(month) ? month : 1,
    day: Number.isFinite(day) ? day : 1,
  };
}

export function parseTimeParts(timeStr: string | null | undefined): {
  hours: number;
  minutes: number;
} {
  if (typeof timeStr !== 'string' || !timeStr.includes(':')) {
    return { hours: 0, minutes: 0 };
  }
  const parts = timeStr.split(':');
  const hours = Number.parseInt(parts[0] ?? '0', 10);
  const minutes = Number.parseInt(parts[1] ?? '0', 10);
  return {
    hours: Number.isFinite(hours) ? hours : 0,
    minutes: Number.isFinite(minutes) ? minutes : 0,
  };
}

export function combineLocalDateAndTime(dateStr: string, timeStr: string): Date {
  const { year, month, day } = parseDateParts(dateStr);
  const { hours, minutes } = parseTimeParts(timeStr);
  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

export function createLocalDate(dateStr: string): Date {
  const { year, month, day } = parseDateParts(dateStr);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

export function formatDbDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDbTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}:00`;
}

export function formatTimeFromDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatTimeStringDisplay(timeStr: string): string {
  if (!timeStr) return '';
  const today = formatDbDate(new Date());
  const dateObj = combineLocalDateAndTime(today, timeStr);
  return formatTimeFromDate(dateObj);
}

export function formatDateLong(dateStr: string): string {
  if (!dateStr) return '';
  const dateObj = createLocalDate(dateStr);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(dateObj);
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return '';
  const dateObj = createLocalDate(dateStr);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(dateObj);
}

export function formatCurrency(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

export function getUpcomingDates(daysCount: number = 14): string[] {
  const dates: string[] = [];
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  for (let i = 0; i < daysCount; i++) {
    const next = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate() + i,
      0,
      0,
      0,
      0
    );
    dates.push(formatDbDate(next));
  }
  return dates;
}

export interface SlotComputationResult {
  slots: TimeSlot[];
  dayClosedReason: string | null;
}

export function computeAvailableSlots(params: {
  selectedDate: string;
  service: Service | null;
  businessHours: BusinessHour[];
  blockedDates: BlockedDate[];
  settings: BusinessSettings | null;
  existingAppointments: Pick<
    Appointment,
    'appointment_date' | 'start_time' | 'end_time' | 'status'
  >[];
}): SlotComputationResult {
  const {
    selectedDate,
    service,
    businessHours,
    blockedDates,
    settings,
    existingAppointments,
  } = params;

  if (!selectedDate) {
    return {
      slots: [],
      dayClosedReason: 'Select a preferred collection date to inspect time windows.',
    };
  }

  if (!service) {
    return {
      slots: [],
      dayClosedReason: 'Select a delivery service first to calculate time windows.',
    };
  }

  const todayStr = formatDbDate(new Date());
  if (selectedDate < todayStr) {
    return {
      slots: [],
      dayClosedReason: 'Past dates cannot be scheduled for collection.',
    };
  }

  const blocked = blockedDates.find((b) => b.blocked_date === selectedDate);
  if (blocked) {
    return {
      slots: [],
      dayClosedReason: blocked.reason
        ? `Collection unavailable on this date: ${blocked.reason}`
        : 'Collection is unavailable on this scheduled blocked date.',
    };
  }

  const selectedDateObj = createLocalDate(selectedDate);
  const weekday = selectedDateObj.getDay();
  const dayHours = businessHours.find((h) => h.weekday === weekday);

  if (!dayHours || !dayHours.is_open || !dayHours.start_time || !dayHours.end_time) {
    return {
      slots: [],
      dayClosedReason: `Dispatch operations are closed on ${WEEKDAY_NAMES[weekday]}s.`,
    };
  }

  const openTime = combineLocalDateAndTime(selectedDate, dayHours.start_time);
  const closeTime = combineLocalDateAndTime(selectedDate, dayHours.end_time);
  const durationMinutes = Math.max(15, Number(service.duration_minutes) || 30);
  const intervalMinutes = Math.max(
    15,
    Number(settings?.slot_interval_minutes) || 30
  );
  const noticeHours = Math.max(0, Number(settings?.booking_notice_hours) || 0);

  if (
    closeTime.getTime() <= openTime.getTime() ||
    openTime.getTime() + durationMinutes * 60000 > closeTime.getTime()
  ) {
    return {
      slots: [],
      dayClosedReason:
        'Configured operating hours cannot accommodate this service duration on the selected day.',
    };
  }

  const nowMs = Date.now();
  const earliestAllowedMs = nowMs + noticeHours * 60 * 60 * 1000;

  const activeDayBookings = existingAppointments
    .filter(
      (appt) =>
        appt.appointment_date === selectedDate &&
        appt.status.toLowerCase() !== 'cancelled'
    )
    .map((appt) => ({
      start: combineLocalDateAndTime(selectedDate, appt.start_time),
      end: combineLocalDateAndTime(selectedDate, appt.end_time),
    }));

  const slots: TimeSlot[] = [];

  for (
    let cursorMs = openTime.getTime();
    cursorMs + durationMinutes * 60000 <= closeTime.getTime();
    cursorMs += intervalMinutes * 60000
  ) {
    const start = new Date(cursorMs);
    const end = new Date(cursorMs + durationMinutes * 60000);

    // Never show slots already in the past
    if (start.getTime() <= nowMs) {
      continue;
    }

    let isAvailable = true;
    let unavailableReason: string | undefined;

    if (start.getTime() < earliestAllowedMs) {
      isAvailable = false;
      unavailableReason = `Requires ${noticeHours}h advance notice`;
    } else {
      const overlaps = activeDayBookings.some(
        (existing) =>
          start.getTime() < existing.end.getTime() &&
          end.getTime() > existing.start.getTime()
      );
      if (overlaps) {
        isAvailable = false;
        unavailableReason = 'Already booked';
      }
    }

    slots.push({
      start,
      end,
      label: `${formatTimeFromDate(start)} – ${formatTimeFromDate(end)}`,
      startTimeDb: formatDbTime(start),
      endTimeDb: formatDbTime(end),
      isAvailable,
      unavailableReason,
    });
  }

  if (slots.length === 0) {
    return {
      slots: [],
      dayClosedReason:
        'No collection windows remain for today. Please choose an upcoming date.',
    };
  }

  return { slots, dayClosedReason: null };
}
