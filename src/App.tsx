import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Clock, Download, Moon, Settings, Sun } from 'lucide-react';
import { DailyBreakdown } from './components/DailyBreakdown';
import { MonthlyBreakdown } from './components/MonthlyBreakdown';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SettingsView } from './components/SettingsView';
import { ShiftForm } from './components/ShiftForm';
import { SummaryMetrics } from './components/SummaryMetrics';
import { useExchangeRates } from './hooks/useExchangeRates';
import { useTheme } from './hooks/useTheme';
import {
  localWorklogStorage,
  sanitizeSettings,
} from './services/storage';
import type { AppSettings, AppTab, ShiftEntry } from './types/worklog';
import {
  computeAllShifts,
  getCurrentMonthKey,
  groupByDay,
  groupByMonth,
} from './utils/calculations';
import {
  downloadJsonBackup,
  downloadShiftsCsv,
  parseJsonBackup,
} from './utils/csv';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() =>
    localWorklogStorage.loadSettings()
  );
  const [shifts, setShifts] = useState<ShiftEntry[]>(() =>
    localWorklogStorage.loadShifts()
  );
  const [activeTab, setActiveTab] = useState<AppTab>('log');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [editingShift, setEditingShift] = useState<ShiftEntry | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const formAnchorRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const resolvedTheme = useTheme(settings.theme);
  const currentMonthKey = getCurrentMonthKey();

  const fx = useExchangeRates(
    settings.currencyCode,
    settings.secondaryCurrencies,
    settings.showConversions,
    settings.useManualRates,
    settings.manualRates
  );

  useEffect(() => {
    localWorklogStorage.saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    localWorklogStorage.saveShifts(shifts);
  }, [shifts]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const computedShifts = useMemo(() => computeAllShifts(shifts), [shifts]);

  const months = useMemo(() => groupByMonth(computedShifts), [computedShifts]);
  const allMonthKeys = useMemo(() => months.map((m) => m.monthKey), [months]);

  const filteredShifts = useMemo(() => {
    if (selectedMonth === 'all') return computedShifts;
    return computedShifts.filter((s) => s.monthKey === selectedMonth);
  }, [computedShifts, selectedMonth]);

  const dailyGroups = useMemo(() => groupByDay(filteredShifts), [filteredShifts]);

  const currentMonthSummary = useMemo(
    () => months.find((m) => m.monthKey === currentMonthKey),
    [months, currentMonthKey]
  );

  const grandTotals = useMemo(() => {
    let netMinutes = 0;
    let breakMinutes = 0;
    let earnings = 0;
    for (const s of computedShifts) {
      netMinutes += s.netMinutes;
      breakMinutes += s.effectiveBreakMinutes;
      earnings += s.earnings;
    }
    return {
      netMinutes,
      breakMinutes,
      earnings: Math.round(earnings * 100) / 100,
    };
  }, [computedShifts]);

  const handleToggleTheme = () => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    setSettings((prev) => ({ ...prev, theme: next }));
  };

  const handleSaveShift = (entry: ShiftEntry, isEdit: boolean) => {
    setShifts((prev) => {
      if (isEdit) {
        return prev.map((s) => (s.id === entry.id ? entry : s));
      }
      return [entry, ...prev];
    });
    setEditingShift(null);
    notify(isEdit ? 'Зміну оновлено' : 'Зміну додано');
  };

  const handleEditShift = (shift: ShiftEntry) => {
    setEditingShift(shift);
    setActiveTab('log');
    window.setTimeout(() => {
      formAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleDeleteShift = (id: string) => {
    setShifts((prev) => prev.filter((s) => s.id !== id));
    if (editingShift?.id === id) setEditingShift(null);
    notify('Зміну видалено');
  };

  const handleApplyDefaultsToAll = () => {
    const now = Date.now();
    setShifts((prev) =>
      prev.map((s) => ({
        ...s,
        hourlyRate: settings.hourlyRate,
        breakMinutes: settings.breakMinutes,
        updatedAt: now,
      }))
    );
    notify('Усі записи перераховано за новими параметрами');
  };

  const handleExportCsv = (scope: 'all' | 'filtered') => {
    const targetShifts = scope === 'filtered' ? filteredShifts : computedShifts;
    if (targetShifts.length === 0) {
      notify('Немає записів для експорту');
      return;
    }
    const label = scope === 'filtered' && selectedMonth !== 'all' ? selectedMonth : 'all';
    downloadShiftsCsv(
      targetShifts,
      settings.currencyCode || 'CZK',
      settings.csvDelimiter,
      label
    );
    notify('CSV файл завантажено');
  };

  const handleExportBackup = () => {
    downloadJsonBackup(settings, shifts);
    notify('Резервну копію JSON збережено');
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseJsonBackup(text);
      if (!parsed) {
        notify('Невірний формат файлу резервної копії');
        return;
      }
      setSettings(sanitizeSettings(parsed.settings));
      setShifts(parsed.shifts);
      setSelectedMonth('all');
      setEditingShift(null);
      notify(`Відновлено записів: ${parsed.shifts.length}`);
    } catch {
      notify('Не вдалося прочитати файл');
    }
  };

  const handleClearAllShifts = () => {
    setShifts([]);
    localWorklogStorage.clearAll();
    setSelectedMonth('all');
    setEditingShift(null);
    notify('Усі записи видалено');
  };

  const handleOpenMonth = (monthKey: string) => {
    setSelectedMonth(monthKey);
    setActiveTab('log');
  };

  const handleRefreshRates = async () => {
    const ok = await fx.refresh();
    notify(ok ? 'Курс валют оновлено' : 'Не вдалося оновити курс валют');
  };

  const navItems: { id: AppTab; label: string; icon: React.ReactNode }[] = [
    { id: 'log', label: 'Облік', icon: <Clock className="w-5 h-5" /> },
    { id: 'months', label: 'Місяці', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'settings', label: 'Налаштування', icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-dvh bg-canvas text-ink flex flex-col">
      {/* Sticky Top Header (<= 56px on mobile, clean 3-zone contract on desktop) */}
      <header className="sticky top-0 z-30 h-14 bg-surface/90 backdrop-blur-md border-b border-line pt-safe">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('log')}
            className="text-base sm:text-lg font-bold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer"
          >
            Облік годин
          </button>

          {/* Zone 2: Desktop single-line text navigation */}
          <nav
            aria-label="Основна навігація"
            className="hidden lg:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    active
                      ? 'text-ink border-accent font-semibold'
                      : 'text-ink-muted border-transparent hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action on desktop / compact theme toggle on mobile */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleTheme}
              className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors cursor-pointer"
              aria-label={
                resolvedTheme === 'dark'
                  ? 'Увімкнути світлу тему'
                  : 'Увімкнути темну тему'
              }
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-5 h-5" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleExportCsv('all')}
              disabled={computedShifts.length === 0}
              className="hidden lg:inline-flex min-h-[40px] items-center gap-2 px-4 py-2 rounded-xl bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover transition-colors disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Експорт CSV
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-24 lg:pb-12">
        {activeTab === 'log' && (
          <div className="space-y-6">
            {/* Subtle inline PWA install offer on mobile/desktop when installable */}
            <div className="flex items-center justify-between gap-3 empty:hidden lg:hidden">
              <PWAInstallButton variant="compact" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column on Desktop: Sticky Shift Form */}
              <div
                ref={formAnchorRef}
                className="lg:col-span-4 lg:sticky lg:top-20 scroll-mt-20 order-2 lg:order-1"
              >
                <ShiftForm
                  settings={settings}
                  editingShift={editingShift}
                  onSave={handleSaveShift}
                  onCancelEdit={() => setEditingShift(null)}
                />
              </div>

              {/* Right Column on Desktop: Summary + Daily Breakdown */}
              <div className="lg:col-span-8 space-y-6 order-1 lg:order-2">
                <SummaryMetrics
                  currentMonthKey={currentMonthKey}
                  currentMonthEarnings={currentMonthSummary?.earnings ?? 0}
                  currentMonthNetMinutes={currentMonthSummary?.netMinutes ?? 0}
                  currentMonthShiftsCount={currentMonthSummary?.shiftsCount ?? 0}
                  totalEarnings={grandTotals.earnings}
                  totalNetMinutes={grandTotals.netMinutes}
                  totalShiftsCount={computedShifts.length}
                  currencyCode={settings.currencyCode}
                  currencySymbol={settings.currencySymbol}
                  defaultRate={settings.hourlyRate}
                  defaultBreakMinutes={settings.breakMinutes}
                  showConversions={settings.showConversions}
                  conversionTargets={fx.targets}
                  useManualRates={settings.useManualRates}
                  ratesUpdatedAt={fx.updatedAt}
                  ratesLoading={fx.isLoading}
                  ratesError={fx.error}
                  onRefreshRates={handleRefreshRates}
                  resolvedTheme={resolvedTheme}
                  onToggleTheme={handleToggleTheme}
                />

                <div className="hidden lg:block">
                  <DailyBreakdown
                    days={dailyGroups}
                    allMonthKeys={allMonthKeys}
                    selectedMonth={selectedMonth}
                    onSelectMonth={setSelectedMonth}
                    currencySymbol={settings.currencySymbol}
                    onEdit={handleEditShift}
                    onDelete={handleDeleteShift}
                    onExportCsv={handleExportCsv}
                    totalShiftsCount={computedShifts.length}
                  />
                </div>
              </div>

              {/* On mobile, keep daily breakdown right below the form */}
              <div className="order-3 lg:hidden">
                <DailyBreakdown
                  days={dailyGroups}
                  allMonthKeys={allMonthKeys}
                  selectedMonth={selectedMonth}
                  onSelectMonth={setSelectedMonth}
                  currencySymbol={settings.currencySymbol}
                  onEdit={handleEditShift}
                  onDelete={handleDeleteShift}
                  onExportCsv={handleExportCsv}
                  totalShiftsCount={computedShifts.length}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'months' && (
          <MonthlyBreakdown
            months={months}
            currentMonthKey={currentMonthKey}
            totalEarnings={grandTotals.earnings}
            totalNetMinutes={grandTotals.netMinutes}
            totalBreakMinutes={grandTotals.breakMinutes}
            totalShiftsCount={computedShifts.length}
            currencySymbol={settings.currencySymbol}
            showConversions={settings.showConversions}
            conversionTargets={fx.targets}
            onOpenMonth={handleOpenMonth}
            onExportAllCsv={() => handleExportCsv('all')}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            shiftsCount={computedShifts.length}
            liveRates={fx.liveRates}
            ratesUpdatedAt={fx.updatedAt}
            ratesLoading={fx.isLoading}
            onRefreshRates={handleRefreshRates}
            onUpdateSettings={setSettings}
            onApplyDefaultsToAll={handleApplyDefaultsToAll}
            onExportAllCsv={() => handleExportCsv('all')}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onClearAllShifts={handleClearAllShifts}
            onNotify={notify}
          />
        )}
      </main>

      {/* Fixed Bottom Tab Bar for Mobile Thumb Zone (height 64px) */}
      <nav
        aria-label="Мобільна навігація"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface/95 backdrop-blur-md border-t border-line pb-safe"
      >
        <div className="grid grid-cols-3 h-16">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
                  active ? 'text-accent font-semibold' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {item.icon}
                <span className="text-[11px] leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Transient Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-ink text-canvas text-xs font-semibold shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
