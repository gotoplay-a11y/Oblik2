export type ThemeMode = 'light' | 'dark' | 'system';

export type CsvDelimiter = ',' | ';';

export type AppTab = 'log' | 'months' | 'settings';

export interface ShiftTemplate {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
}

export interface ModuleFlags {
  notes: boolean;
  shiftOverrides: boolean;
  templates: boolean;
}

export interface AppSettings {
  hourlyRate: number;
  breakMinutes: number;
  currencyCode: string;
  currencySymbol: string;
  theme: ThemeMode;
  csvDelimiter: CsvDelimiter;
  showConversions: boolean;
  secondaryCurrencies: string[];
  useManualRates: boolean;
  manualRates: Record<string, number>;
  modules: ModuleFlags;
  templates: ShiftTemplate[];
}

export interface CachedExchangeRates {
  base: string;
  rates: Record<string, number>;
  updatedAt: number;
}

export interface ShiftEntry {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM ("Прийшов")
  endTime: string; // HH:MM ("Пішов")
  breakMinutes: number;
  hourlyRate: number;
  note?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ComputedShift extends ShiftEntry {
  monthKey: string; // YYYY-MM
  grossMinutes: number;
  effectiveBreakMinutes: number;
  netMinutes: number;
  grossHours: number;
  netHours: number;
  earnings: number;
  isOvernight: boolean;
}

export interface DaySummary {
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  shifts: ComputedShift[];
  grossMinutes: number;
  breakMinutes: number;
  netMinutes: number;
  netHours: number;
  earnings: number;
}

export interface MonthSummary {
  monthKey: string; // YYYY-MM
  daysCount: number;
  shiftsCount: number;
  grossMinutes: number;
  breakMinutes: number;
  netMinutes: number;
  netHours: number;
  earnings: number;
  averageRate: number;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  settings: AppSettings;
  shifts: ShiftEntry[];
}
