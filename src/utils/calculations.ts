import type {
  ComputedShift,
  DaySummary,
  MonthSummary,
  ShiftEntry,
} from '../types/worklog';

export function parseTimeToMinutes(time: string): number {
  const [hStr, mStr] = time.split(':');
  const h = Number.parseInt(hStr ?? '0', 10);
  const m = Number.parseInt(mStr ?? '0', 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return Math.max(0, Math.min(23, h)) * 60 + Math.max(0, Math.min(59, m));
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  return getTodayIso().slice(0, 7);
}

export function computeShift(entry: ShiftEntry): ComputedShift {
  const startMin = parseTimeToMinutes(entry.startTime);
  const endMin = parseTimeToMinutes(entry.endTime);

  let grossMinutes = endMin - startMin;
  let isOvernight = false;

  if (grossMinutes < 0) {
    grossMinutes += 24 * 60;
    isOvernight = true;
  }

  const requestedBreak = Math.max(0, Math.round(entry.breakMinutes));
  const effectiveBreakMinutes = Math.min(grossMinutes, requestedBreak);
  const netMinutes = Math.max(0, grossMinutes - effectiveBreakMinutes);

  const grossHours = grossMinutes / 60;
  const netHours = netMinutes / 60;
  const safeRate = Math.max(0, entry.hourlyRate);
  const earnings = Math.round(netHours * safeRate * 100) / 100;

  return {
    ...entry,
    monthKey: entry.date.slice(0, 7),
    grossMinutes,
    effectiveBreakMinutes,
    netMinutes,
    grossHours,
    netHours,
    earnings,
    isOvernight,
  };
}

export function computeAllShifts(entries: ShiftEntry[]): ComputedShift[] {
  return entries
    .map(computeShift)
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      if (a.startTime !== b.startTime) return b.startTime.localeCompare(a.startTime);
      return b.createdAt - a.createdAt;
    });
}

export function groupByDay(shifts: ComputedShift[]): DaySummary[] {
  const map = new Map<string, ComputedShift[]>();

  for (const s of shifts) {
    const existing = map.get(s.date);
    if (existing) {
      existing.push(s);
    } else {
      map.set(s.date, [s]);
    }
  }

  const days: DaySummary[] = [];
  for (const [date, dayShifts] of map.entries()) {
    const ordered = [...dayShifts].sort((a, b) => a.startTime.localeCompare(b.startTime));
    let grossMinutes = 0;
    let breakMinutes = 0;
    let netMinutes = 0;
    let earnings = 0;

    for (const s of ordered) {
      grossMinutes += s.grossMinutes;
      breakMinutes += s.effectiveBreakMinutes;
      netMinutes += s.netMinutes;
      earnings += s.earnings;
    }

    days.push({
      date,
      monthKey: date.slice(0, 7),
      shifts: ordered,
      grossMinutes,
      breakMinutes,
      netMinutes,
      netHours: netMinutes / 60,
      earnings: Math.round(earnings * 100) / 100,
    });
  }

  return days.sort((a, b) => b.date.localeCompare(a.date));
}

export function groupByMonth(shifts: ComputedShift[]): MonthSummary[] {
  const map = new Map<string, { shifts: ComputedShift[]; days: Set<string> }>();

  for (const s of shifts) {
    const bucket = map.get(s.monthKey);
    if (bucket) {
      bucket.shifts.push(s);
      bucket.days.add(s.date);
    } else {
      map.set(s.monthKey, { shifts: [s], days: new Set([s.date]) });
    }
  }

  const months: MonthSummary[] = [];
  for (const [monthKey, bucket] of map.entries()) {
    let grossMinutes = 0;
    let breakMinutes = 0;
    let netMinutes = 0;
    let earnings = 0;

    for (const s of bucket.shifts) {
      grossMinutes += s.grossMinutes;
      breakMinutes += s.effectiveBreakMinutes;
      netMinutes += s.netMinutes;
      earnings += s.earnings;
    }

    const netHours = netMinutes / 60;
    months.push({
      monthKey,
      daysCount: bucket.days.size,
      shiftsCount: bucket.shifts.length,
      grossMinutes,
      breakMinutes,
      netMinutes,
      netHours,
      earnings: Math.round(earnings * 100) / 100,
      averageRate: netHours > 0 ? Math.round((earnings / netHours) * 100) / 100 : 0,
    });
  }

  return months.sort((a, b) => b.monthKey.localeCompare(a.monthKey));
}

export function formatCurrency(amount: number, symbol = 'Kč'): string {
  const formatted = new Intl.NumberFormat('uk-UA', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${formatted} ${symbol}`;
}

export function formatMinutesAsHm(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h} год ${String(m).padStart(2, '0')} хв`;
}

export function formatMinutesShort(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} хв`;
  if (m === 0) return `${h} год`;
  return `${h}:${String(m).padStart(2, '0')}`;
}

export function formatDecimalHours(minutes: number): string {
  return (Math.max(0, minutes) / 60).toFixed(2);
}

const UK_MONTHS_NOM = [
  'Січень',
  'Лютий',
  'Березень',
  'Квітень',
  'Травень',
  'Червень',
  'Липень',
  'Серпень',
  'Вересень',
  'Жовтень',
  'Листопад',
  'Грудень',
];

const UK_MONTHS_GEN = [
  'січня',
  'лютого',
  'березня',
  'квітня',
  'травня',
  'червня',
  'липня',
  'серпня',
  'вересня',
  'жовтня',
  'листопада',
  'грудня',
];

const UK_WEEKDAYS = [
  'неділя',
  'понеділок',
  'вівторок',
  'середа',
  'четвер',
  'пʼятниця',
  'субота',
];

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number.parseInt(yStr ?? '', 10);
  const m = Number.parseInt(mStr ?? '', 10);
  if (Number.isNaN(y) || Number.isNaN(m) || m < 1 || m > 12) return monthKey;
  return `${UK_MONTHS_NOM[m - 1]} ${y}`;
}

export function formatDateLong(isoDate: string): string {
  const [yStr, mStr, dStr] = isoDate.split('-');
  const y = Number.parseInt(yStr ?? '', 10);
  const m = Number.parseInt(mStr ?? '', 10);
  const d = Number.parseInt(dStr ?? '', 10);
  if (Number.isNaN(y) || Number.isNaN(m) || Number.isNaN(d) || m < 1 || m > 12) {
    return isoDate;
  }
  return `${d} ${UK_MONTHS_GEN[m - 1]} ${y}`;
}

export function getWeekdayName(isoDate: string): string {
  const [yStr, mStr, dStr] = isoDate.split('-');
  const y = Number.parseInt(yStr ?? '', 10);
  const m = Number.parseInt(mStr ?? '', 10);
  const d = Number.parseInt(dStr ?? '', 10);
  if (Number.isNaN(y) || Number.isNaN(m) || Number.isNaN(d)) return '';
  const dt = new Date(y, m - 1, d);
  return UK_WEEKDAYS[dt.getDay()] ?? '';
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `shift_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
