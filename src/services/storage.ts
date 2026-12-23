import type { AppSettings, CachedExchangeRates, ShiftEntry } from '../types/worklog';

const SETTINGS_KEY = 'oblik_hodyn_settings_v1';
const SHIFTS_KEY = 'oblik_hodyn_shifts_v1';
const FX_CACHE_KEY = 'oblik_hodyn_fx_cache_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  hourlyRate: 170,
  breakMinutes: 45,
  currencyCode: 'CZK',
  currencySymbol: 'Kč',
  theme: 'system',
  csvDelimiter: ',',
  showConversions: true,
  secondaryCurrencies: ['UAH', 'USD'],
  useManualRates: false,
  manualRates: {},
  modules: {
    notes: true,
    shiftOverrides: false,
    templates: true,
  },
  templates: [
    { id: 'morning', label: 'Ранкова', startTime: '06:00', endTime: '14:45' },
    { id: 'day', label: 'Денна', startTime: '08:00', endTime: '16:45' },
    { id: 'evening', label: 'Вечірня', startTime: '14:00', endTime: '22:45' },
  ],
};

export interface WorklogStorageAdapter {
  loadSettings: () => AppSettings;
  saveSettings: (settings: AppSettings) => void;
  loadShifts: () => ShiftEntry[];
  saveShifts: (shifts: ShiftEntry[]) => void;
  loadFxCache: () => CachedExchangeRates | null;
  saveFxCache: (cache: CachedExchangeRates) => void;
  clearAll: () => void;
}

function sanitizeSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_SETTINGS;
  const obj = raw as Partial<AppSettings>;

  const hourlyRate =
    typeof obj.hourlyRate === 'number' && Number.isFinite(obj.hourlyRate) && obj.hourlyRate >= 0
      ? obj.hourlyRate
      : DEFAULT_SETTINGS.hourlyRate;

  const breakMinutes =
    typeof obj.breakMinutes === 'number' &&
    Number.isFinite(obj.breakMinutes) &&
    obj.breakMinutes >= 0
      ? Math.round(obj.breakMinutes)
      : DEFAULT_SETTINGS.breakMinutes;

  const theme =
    obj.theme === 'light' || obj.theme === 'dark' || obj.theme === 'system'
      ? obj.theme
      : DEFAULT_SETTINGS.theme;

  const csvDelimiter =
    obj.csvDelimiter === ',' || obj.csvDelimiter === ';'
      ? obj.csvDelimiter
      : DEFAULT_SETTINGS.csvDelimiter;

  const showConversions =
    typeof obj.showConversions === 'boolean'
      ? obj.showConversions
      : DEFAULT_SETTINGS.showConversions;

  const secondaryCurrencies = Array.isArray(obj.secondaryCurrencies)
    ? obj.secondaryCurrencies
        .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
        .map((c) => c.trim().toUpperCase().slice(0, 8))
    : DEFAULT_SETTINGS.secondaryCurrencies;

  const useManualRates =
    typeof obj.useManualRates === 'boolean'
      ? obj.useManualRates
      : DEFAULT_SETTINGS.useManualRates;

  const manualRates: Record<string, number> = {};
  if (obj.manualRates && typeof obj.manualRates === 'object') {
    for (const [k, v] of Object.entries(obj.manualRates)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        manualRates[k.toUpperCase().slice(0, 8)] = v;
      }
    }
  }

  const modules = {
    notes:
      typeof obj.modules?.notes === 'boolean'
        ? obj.modules.notes
        : DEFAULT_SETTINGS.modules.notes,
    shiftOverrides:
      typeof obj.modules?.shiftOverrides === 'boolean'
        ? obj.modules.shiftOverrides
        : DEFAULT_SETTINGS.modules.shiftOverrides,
    templates:
      typeof obj.modules?.templates === 'boolean'
        ? obj.modules.templates
        : DEFAULT_SETTINGS.modules.templates,
  };

  const templates =
    Array.isArray(obj.templates) && obj.templates.length > 0
      ? obj.templates.filter(
          (t) =>
            t &&
            typeof t.id === 'string' &&
            typeof t.label === 'string' &&
            /^\d{2}:\d{2}$/.test(t.startTime) &&
            /^\d{2}:\d{2}$/.test(t.endTime)
        )
      : DEFAULT_SETTINGS.templates;

  return {
    hourlyRate,
    breakMinutes,
    currencyCode:
      typeof obj.currencyCode === 'string' && obj.currencyCode.trim()
        ? obj.currencyCode.trim().slice(0, 8)
        : DEFAULT_SETTINGS.currencyCode,
    currencySymbol:
      typeof obj.currencySymbol === 'string' && obj.currencySymbol.trim()
        ? obj.currencySymbol.trim().slice(0, 8)
        : DEFAULT_SETTINGS.currencySymbol,
    theme,
    csvDelimiter,
    showConversions,
    secondaryCurrencies,
    useManualRates,
    manualRates,
    modules,
    templates,
  };
}

export const localWorklogStorage: WorklogStorageAdapter = {
  loadSettings(): AppSettings {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return DEFAULT_SETTINGS;
      return sanitizeSettings(JSON.parse(raw));
    } catch {
      return DEFAULT_SETTINGS;
    }
  },

  saveSettings(settings: AppSettings): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors silently
    }
  },

  loadShifts(): ShiftEntry[] {
    try {
      const raw = localStorage.getItem(SHIFTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (s): s is ShiftEntry =>
          !!s &&
          typeof s.id === 'string' &&
          typeof s.date === 'string' &&
          typeof s.startTime === 'string' &&
          typeof s.endTime === 'string' &&
          typeof s.breakMinutes === 'number' &&
          typeof s.hourlyRate === 'number'
      );
    } catch {
      return [];
    }
  },

  saveShifts(shifts: ShiftEntry[]): void {
    try {
      localStorage.setItem(SHIFTS_KEY, JSON.stringify(shifts));
    } catch {
      // Ignore storage quota errors silently
    }
  },

  loadFxCache(): CachedExchangeRates | null {
    try {
      const raw = localStorage.getItem(FX_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<CachedExchangeRates>;
      if (
        !parsed ||
        typeof parsed.base !== 'string' ||
        typeof parsed.updatedAt !== 'number' ||
        !parsed.rates ||
        typeof parsed.rates !== 'object'
      ) {
        return null;
      }
      return parsed as CachedExchangeRates;
    } catch {
      return null;
    }
  },

  saveFxCache(cache: CachedExchangeRates): void {
    try {
      localStorage.setItem(FX_CACHE_KEY, JSON.stringify(cache));
    } catch {
      // Ignore storage quota errors silently
    }
  },

  clearAll(): void {
    try {
      localStorage.removeItem(SHIFTS_KEY);
    } catch {
      // Ignore storage errors
    }
  },
};

export { sanitizeSettings };
