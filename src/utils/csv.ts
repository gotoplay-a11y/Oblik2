import type {
  AppSettings,
  BackupPayload,
  ComputedShift,
  CsvDelimiter,
  ShiftEntry,
} from '../types/worklog';
import {
  formatDecimalHours,
  formatMonthLabel,
  getTodayIso,
  getWeekdayName,
} from './calculations';

function escapeCsvField(value: string | number, delimiter: CsvDelimiter): string {
  const str = String(value);
  const needsQuotes =
    str.includes(delimiter) ||
    str.includes('"') ||
    str.includes('\n') ||
    str.includes('\r');
  if (!needsQuotes) return str;
  return `"${str.replace(/"/g, '""')}"`;
}

export function buildShiftsCsv(
  shifts: ComputedShift[],
  currencyCode: string,
  delimiter: CsvDelimiter = ','
): string {
  const headers = [
    'ID',
    'Дата',
    'День тижня',
    'Місяць',
    'Прийшов',
    'Пішов',
    'Загальний час (год)',
    'Загальний час (хв)',
    'Перерва (хв)',
    'Чистий час (год)',
    'Чистий час (хв)',
    `Ставка (${currencyCode}/год)`,
    `Заробіток (${currencyCode})`,
    'Нічна зміна',
    'Нотатка',
  ];

  // Export chronological order (oldest -> newest) for natural spreadsheet reading
  const ordered = [...shifts].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.startTime.localeCompare(b.startTime);
  });

  const rows: string[] = [headers.map((h) => escapeCsvField(h, delimiter)).join(delimiter)];

  let totalGrossMin = 0;
  let totalBreakMin = 0;
  let totalNetMin = 0;
  let totalEarnings = 0;

  for (const s of ordered) {
    totalGrossMin += s.grossMinutes;
    totalBreakMin += s.effectiveBreakMinutes;
    totalNetMin += s.netMinutes;
    totalEarnings += s.earnings;

    const rowValues: (string | number)[] = [
      s.id,
      s.date,
      getWeekdayName(s.date),
      formatMonthLabel(s.monthKey),
      s.startTime,
      s.endTime,
      formatDecimalHours(s.grossMinutes),
      s.grossMinutes,
      s.effectiveBreakMinutes,
      formatDecimalHours(s.netMinutes),
      s.netMinutes,
      s.hourlyRate.toFixed(2),
      s.earnings.toFixed(2),
      s.isOvernight ? 'Так' : 'Ні',
      s.note ?? '',
    ];

    rows.push(rowValues.map((v) => escapeCsvField(v, delimiter)).join(delimiter));
  }

  // Append clean summary total row aligned with all columns
  if (ordered.length > 0) {
    const avgRate =
      totalNetMin > 0 ? totalEarnings / (totalNetMin / 60) : 0;
    const totalRow: (string | number)[] = [
      'РАЗОМ',
      '',
      '',
      `Записів: ${ordered.length}`,
      '',
      '',
      formatDecimalHours(totalGrossMin),
      totalGrossMin,
      totalBreakMin,
      formatDecimalHours(totalNetMin),
      totalNetMin,
      avgRate.toFixed(2),
      (Math.round(totalEarnings * 100) / 100).toFixed(2),
      '',
      '',
    ];
    rows.push(totalRow.map((v) => escapeCsvField(v, delimiter)).join(delimiter));
  }

  // UTF-8 BOM guarantees clean Cyrillic rendering in Microsoft Excel & Google Sheets
  return `\uFEFF${rows.join('\r\n')}`;
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadShiftsCsv(
  shifts: ComputedShift[],
  currencyCode: string,
  delimiter: CsvDelimiter = ',',
  scopeLabel = 'all'
): void {
  const csv = buildShiftsCsv(shifts, currencyCode, delimiter);
  const filename = `oblik-hodyn-${scopeLabel}-${getTodayIso()}.csv`;
  triggerFileDownload(csv, filename, 'text/csv;charset=utf-8;');
}

export function downloadJsonBackup(
  settings: AppSettings,
  shifts: ShiftEntry[]
): void {
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    shifts,
  };
  const filename = `oblik-hodyn-backup-${getTodayIso()}.json`;
  triggerFileDownload(
    JSON.stringify(payload, null, 2),
    filename,
    'application/json;charset=utf-8;'
  );
}

export function parseJsonBackup(rawText: string): BackupPayload | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<BackupPayload>;
    if (!parsed || !Array.isArray(parsed.shifts)) return null;

    const validShifts: ShiftEntry[] = parsed.shifts
      .filter(
        (s): s is ShiftEntry =>
          !!s &&
          typeof s.id === 'string' &&
          typeof s.date === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(s.date) &&
          typeof s.startTime === 'string' &&
          /^\d{2}:\d{2}$/.test(s.startTime) &&
          typeof s.endTime === 'string' &&
          /^\d{2}:\d{2}$/.test(s.endTime) &&
          typeof s.breakMinutes === 'number' &&
          Number.isFinite(s.breakMinutes) &&
          typeof s.hourlyRate === 'number' &&
          Number.isFinite(s.hourlyRate)
      )
      .map((s) => ({
        id: s.id,
        date: s.date,
        startTime: s.startTime,
        endTime: s.endTime,
        breakMinutes: Math.max(0, Math.round(s.breakMinutes)),
        hourlyRate: Math.max(0, s.hourlyRate),
        note: typeof s.note === 'string' ? s.note.slice(0, 300) : '',
        createdAt: typeof s.createdAt === 'number' ? s.createdAt : Date.now(),
        updatedAt: typeof s.updatedAt === 'number' ? s.updatedAt : Date.now(),
      }));

    if (!parsed.settings || typeof parsed.settings !== 'object') {
      return null;
    }

    return {
      version: 1,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
      settings: parsed.settings as AppSettings,
      shifts: validShifts,
    };
  } catch {
    return null;
  }
}
