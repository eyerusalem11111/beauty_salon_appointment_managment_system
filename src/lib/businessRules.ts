import {
  Appointment,
  AppointmentStatus,
  DayOfWeek,
  SessionData,
  ShiftSchedule,
  User,
  UserRole,
} from '../types';
import { ACTIVE_BLOCKING_STATUSES, ALLOWED_TRANSITIONS } from './constants';

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  const h = ((hRaw || 0) % 24 + 24) % 24;
  const m = mRaw || 0;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${displayH}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  if (rem === 0) return `${hrs} hr${hrs > 1 ? 's' : ''}`;
  return `${hrs}h ${rem}m`;
}

export function formatCurrency(amount: number, symbol = 'ETB'): string {
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  if (symbol === 'ETB') return `${formatted} ETB`;
  return `${symbol}${formatted}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(dateISO: string, days: number): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function getDayOfWeekFromISO(dateISO: string): DayOfWeek {
  const [y, m, d] = dateISO.split('-').map(Number);
  return new Date(y, m - 1, d).getDay() as DayOfWeek;
}

export function formatDateShort(dateISO: string): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateLong(dateISO: string): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTimestamp(iso: string): string {
  const dt = new Date(iso);
  return dt.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-()]/g, '').trim();
}

export function generateBookingCode(): string {
  const year = new Date().getFullYear();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `VM-${year}-${num}`;
}

export function generateDemoOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function getAppointmentRangeEpochMinutes(date: string, startTime: string, endTime: string): [number, number] {
  const [y, m, d] = date.split('-').map(Number);
  const baseDayEpochMin = Math.floor(Date.UTC(y, m - 1, d) / 60000);
  const s = timeToMinutes(startTime);
  let e = timeToMinutes(endTime);
  if (e <= s) e += 1440;
  return [baseDayEpochMin + s, baseDayEpochMin + e];
}

function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

// Business Rule 1: No overlapping appointments for a stylist
export function checkStylistOverlap(
  appointments: Appointment[],
  stylistId: string,
  date: string,
  startTime: string,
  endTime: string,
  excludeAppointmentId?: string
): Appointment | null {
  const [targetStart, targetEnd] = getAppointmentRangeEpochMinutes(date, startTime, endTime);
  for (const appt of appointments) {
    if (appt.id === excludeAppointmentId) continue;
    if (appt.stylistId !== stylistId) continue;
    if (!ACTIVE_BLOCKING_STATUSES.includes(appt.status)) continue;
    const [aStart, aEnd] = getAppointmentRangeEpochMinutes(appt.date, appt.startTime, appt.endTime);
    if (rangesOverlap(targetStart, targetEnd, aStart, aEnd)) {
      return appt;
    }
  }
  return null;
}

// Business Rule 2: No overlapping appointments for a customer
export function checkCustomerOverlap(
  appointments: Appointment[],
  customerId: string,
  date: string,
  startTime: string,
  endTime: string,
  excludeAppointmentId?: string
): Appointment | null {
  if (!customerId) return null;
  const [targetStart, targetEnd] = getAppointmentRangeEpochMinutes(date, startTime, endTime);
  for (const appt of appointments) {
    if (appt.id === excludeAppointmentId) continue;
    if (appt.customerId !== customerId) continue;
    if (!ACTIVE_BLOCKING_STATUSES.includes(appt.status)) continue;
    const [aStart, aEnd] = getAppointmentRangeEpochMinutes(appt.date, appt.startTime, appt.endTime);
    if (rangesOverlap(targetStart, targetEnd, aStart, aEnd)) {
      return appt;
    }
  }
  return null;
}

export function getStylistShiftForDate(
  schedules: ShiftSchedule[],
  stylistId: string,
  date: string
): ShiftSchedule | null {
  const day = getDayOfWeekFromISO(date);
  return schedules.find((s) => s.stylistId === stylistId && s.dayOfWeek === day) || null;
}

export function isWithinStylistShift(
  schedules: ShiftSchedule[],
  stylistId: string,
  date: string,
  startTime: string,
  durationMinutes: number
): boolean {
  const shift = getStylistShiftForDate(schedules, stylistId, date);
  if (!shift || !shift.isWorking || shift.preset === 'Off') return false;

  const shiftStart = timeToMinutes(shift.startTime);
  let shiftEnd = timeToMinutes(shift.endTime);
  const isOvernight = shiftEnd <= shiftStart;
  if (isOvernight) shiftEnd += 1440;

  let slotStart = timeToMinutes(startTime);
  if (isOvernight && slotStart < shiftStart) slotStart += 1440;
  const slotEnd = slotStart + durationMinutes;

  return slotStart >= shiftStart && slotEnd <= shiftEnd;
}

export interface AvailableSlot {
  startTime: string;
  endTime: string;
  label: string;
  isAvailable: boolean;
  reason?: string;
  assignedStylistId?: string;
}

export function generateSlotsForStylistDate(
  schedules: ShiftSchedule[],
  appointments: Appointment[],
  stylistId: string,
  customerId: string,
  date: string,
  durationMinutes: number,
  intervalMinutes = 30,
  excludeAppointmentId?: string
): AvailableSlot[] {
  const shift = getStylistShiftForDate(schedules, stylistId, date);
  if (!shift || !shift.isWorking || shift.preset === 'Off') return [];

  const shiftStart = timeToMinutes(shift.startTime);
  let shiftEnd = timeToMinutes(shift.endTime);
  if (shiftEnd <= shiftStart) shiftEnd += 1440;

  const slots: AvailableSlot[] = [];
  for (let t = shiftStart; t + durationMinutes <= shiftEnd; t += intervalMinutes) {
    const startTime = minutesToTime(t);
    const endTime = minutesToTime(t + durationMinutes);
    const crossesMidnight = t >= 1440;
    const slotDate = crossesMidnight ? addDaysISO(date, 1) : date;

    const stylistConflict = checkStylistOverlap(appointments, stylistId, slotDate, startTime, endTime, excludeAppointmentId);
    const customerConflict = checkCustomerOverlap(appointments, customerId, slotDate, startTime, endTime, excludeAppointmentId);

    let isAvailable = true;
    let reason: string | undefined;
    if (stylistConflict) {
      isAvailable = false;
      reason = 'Stylist booked';
    } else if (customerConflict) {
      isAvailable = false;
      reason = 'Your conflict';
    }

    slots.push({
      startTime,
      endTime,
      label: crossesMidnight ? `${formatTime12h(startTime)} (+1d)` : formatTime12h(startTime),
      isAvailable,
      reason,
      assignedStylistId: stylistId,
    });
  }

  return slots;
}

// Generate slots across ALL active stylists for "Any Available Stylist" mode
export function generateSlotsForAnyStylist(
  stylists: User[],
  schedules: ShiftSchedule[],
  appointments: Appointment[],
  customerId: string,
  date: string,
  durationMinutes: number,
  intervalMinutes = 30,
  excludeAppointmentId?: string
): AvailableSlot[] {
  const slots: AvailableSlot[] = [];
  for (let t = 0; t < 1440; t += intervalMinutes) {
    const startTime = minutesToTime(t);
    const endTime = minutesToTime(t + durationMinutes);
    const customerConflict = checkCustomerOverlap(appointments, customerId, date, startTime, endTime, excludeAppointmentId);

    let freeStylist: User | undefined;
    for (const sty of stylists) {
      if (!isWithinStylistShift(schedules, sty.id, date, startTime, durationMinutes)) continue;
      if (checkStylistOverlap(appointments, sty.id, date, startTime, endTime, excludeAppointmentId)) continue;
      freeStylist = sty;
      break;
    }

    if (freeStylist) {
      slots.push({
        startTime,
        endTime,
        label: formatTime12h(startTime),
        isAvailable: !customerConflict,
        reason: customerConflict ? 'Your conflict' : undefined,
        assignedStylistId: freeStylist.id,
      });
    }
  }
  return slots;
}

export function canSubmitReview(appointment: Appointment, hasExistingReview: boolean): boolean {
  return appointment.status === 'Completed' && !hasExistingReview;
}

export function isValidStatusTransition(
  current: AppointmentStatus,
  next: AppointmentStatus,
  enabledStatuses?: AppointmentStatus[]
): boolean {
  if (enabledStatuses && !enabledStatuses.includes(next)) return false;
  return ALLOWED_TRANSITIONS[current].includes(next);
}

export function validateServicePrice(price: number): string | null {
  if (Number.isNaN(price) || price <= 0) {
    return 'Price must be a valid positive number in ETB.';
  }
  return null;
}

function base64UrlEncode(str: string): string {
  return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str: string): string {
  let normalized = str.replace(/-/g, '+').replace(/_/g, '/');
  while (normalized.length % 4) normalized += '=';
  return decodeURIComponent(escape(atob(normalized)));
}

export function createMockSession(userId: string, role: UserRole): SessionData {
  const issuedAt = Date.now();
  const expiresAt = issuedAt + 1000 * 60 * 60 * 24 * 7;
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(JSON.stringify({ sub: userId, role, iat: issuedAt, exp: expiresAt }));
  const signature = base64UrlEncode(`bsams_sig_${userId}_${role}_${issuedAt}`);
  return { token: `${header}.${payload}.${signature}`, userId, role, issuedAt, expiresAt };
}

export function parseMockSession(raw: string | null): SessionData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SessionData;
    if (!parsed.token || !parsed.userId || !parsed.role) return null;
    if (Date.now() > parsed.expiresAt) return null;
    const parts = parsed.token.split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(base64UrlDecode(parts[1]));
    if (payload.sub !== parsed.userId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function escapeCsvValue(value: string | number | boolean | undefined): string {
  const s = String(value ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}
