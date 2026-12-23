import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AppSettings,
  CsvDelimiter,
  ShiftTemplate,
  ThemeMode,
} from '../types/worklog';
import { CURRENCY_PRESETS } from '../utils/currencies';
import { createId } from '../utils/calculations';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  shiftsCount: number;
  liveRates: Record<string, number> | undefined;
  ratesUpdatedAt: number | null;
  ratesLoading: boolean;
  onRefreshRates: () => void;
  onUpdateSettings: (next: AppSettings) => void;
  onApplyDefaultsToAll: () => void;
  onExportAllCsv: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onClearAllShifts: () => void;
  onNotify: (message: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  shiftsCount,
  liveRates,
  ratesUpdatedAt,
  ratesLoading,
  onRefreshRates,
  onUpdateSettings,
  onApplyDefaultsToAll,
  onExportAllCsv,
  onExportBackup,
  onImportBackup,
  onClearAllShifts,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmApplyAll, setConfirmApplyAll] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const [newTplLabel, setNewTplLabel] = useState('');
  const [newTplStart, setNewTplStart] = useState('08:00');
  const [newTplEnd, setNewTplEnd] = useState('16:45');

  const handleRateChange = (val: string) => {
    const parsed = Number.parseFloat(val);
    onUpdateSettings({
      ...settings,
      hourlyRate: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
    });
  };

  const handleBreakChange = (val: string) => {
    const parsed = Number.parseInt(val, 10);
    onUpdateSettings({
      ...settings,
      breakMinutes: Number.isFinite(parsed) && parsed >= 0 ? Math.min(720, parsed) : 0,
    });
  };

  const handleSelectCurrencyPreset = (code: string, symbol: string) => {
    onUpdateSettings({
      ...settings,
      currencyCode: code,
      currencySymbol: symbol,
    });
    onNotify(`Валюту змінено на ${code} (${symbol})`);
  };

  const handleThemeChange = (theme: ThemeMode) => {
    onUpdateSettings({ ...settings, theme });
  };

  const handleDelimiterChange = (csvDelimiter: CsvDelimiter) => {
    onUpdateSettings({ ...settings, csvDelimiter });
  };

  const handleToggleModule = (key: keyof AppSettings['modules']) => {
    onUpdateSettings({
      ...settings,
      modules: {
        ...settings.modules,
        [key]: !settings.modules[key],
      },
    });
  };

  const handleAddTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newTplLabel.trim();
    if (!label) return;
    const tpl: ShiftTemplate = {
      id: createId(),
      label: label.slice(0, 24),
      startTime: newTplStart,
      endTime: newTplEnd,
    };
    onUpdateSettings({
      ...settings,
      templates: [...settings.templates, tpl],
    });
    setNewTplLabel('');
    onNotify('Шаблон зміни додано');
  };

  const handleRemoveTemplate = (id: string) => {
    onUpdateSettings({
      ...settings,
      templates: settings.templates.filter((t) => t.id !== id),
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportBackup(file);
    }
    e.target.value = '';
  };

  const themeOptions: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { value: 'light', label: 'Світла', icon: <Sun className="w-4 h-4" /> },
    { value: 'dark', label: 'Темна', icon: <Moon className="w-4 h-4" /> },
    { value: 'system', label: 'Системна', icon: <Monitor className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Default Calculation Settings */}
      <section className="rounded-2xl bg-surface border border-line p-5 sm:p-6">
        <h2 className="text-base font-semibold text-ink">
          Параметри підрахунку
        </h2>
        <p className="text-xs text-ink-muted mt-1 leading-relaxed">
          Формула: (години від «Прийшов» до «Пішов» − перерва) × оплата за годину. За замовчуванням: 170 Kč/год і 45 хв перерви.
        </p>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="settings-rate"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Оплата за годину ({settings.currencyCode})
            </label>
            <input
              id="settings-rate"
              type="number"
              min="0"
              step="0.5"
              inputMode="decimal"
              value={settings.hourlyRate}
              onChange={(e) => handleRateChange(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-line bg-canvas text-ink text-base font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
            />
          </div>

          <div>
            <label
              htmlFor="settings-break"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Перерва (хвилин)
            </label>
            <input
              id="settings-break"
              type="number"
              min="0"
              max="720"
              step="1"
              inputMode="numeric"
              value={settings.breakMinutes}
              onChange={(e) => handleBreakChange(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-line bg-canvas text-ink text-base font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
            />
          </div>
        </div>

        {shiftsCount > 0 && (
          <div className="mt-5 pt-4 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-ink-muted leading-relaxed">
              Нові значення автоматично діють для нових змін. За потреби перерахуйте всі {shiftsCount} попередніх записів.
            </p>
            {confirmApplyAll ? (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onApplyDefaultsToAll();
                    setConfirmApplyAll(false);
                  }}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Підтвердити
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmApplyAll(false)}
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-line text-ink text-xs font-medium hover:bg-surface-subtle transition-colors whitespace-nowrap cursor-pointer"
                >
                  Ні
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmApplyAll(true)}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-line text-ink text-xs font-semibold hover:bg-surface-subtle transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Оновити всі записи
              </button>
            )}
          </div>
        )}
      </section>

      {/* Currency Selection */}
      <section className="rounded-2xl bg-surface border border-line p-5 sm:p-6">
        <h2 className="text-base font-semibold text-ink">Валюта</h2>
        <p className="text-xs text-ink-muted mt-1 leading-relaxed">
          Оберіть популярну валюту або вкажіть власний код і символ для всіх підсумків та експорту CSV.
        </p>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2">
          {CURRENCY_PRESETS.map((preset) => {
            const active =
              settings.currencyCode.toUpperCase() === preset.code &&
              settings.currencySymbol === preset.symbol;
            return (
              <button
                key={preset.code}
                type="button"
                onClick={() =>
                  handleSelectCurrencyPreset(preset.code, preset.symbol)
                }
                className={`min-h-[56px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-line bg-canvas text-ink hover:bg-surface-subtle'
                }`}
              >
                <span className="block text-sm font-bold leading-tight">
                  {preset.code} · {preset.symbol}
                </span>
                <span
                  className={`block text-[11px] mt-0.5 truncate ${
                    active ? 'text-accent/90' : 'text-ink-muted'
                  }`}
                >
                  {preset.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 pt-4 border-t border-line">
          <div>
            <label
              htmlFor="currency-code"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Код валюти (для CSV)
            </label>
            <input
              id="currency-code"
              type="text"
              maxLength={8}
              value={settings.currencyCode}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  currencyCode: e.target.value.toUpperCase(),
                })
              }
              placeholder="CZK"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-line bg-canvas text-ink text-sm font-semibold font-mono focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
            />
          </div>

          <div>
            <label
              htmlFor="currency-symbol"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Символ (у додатку)
            </label>
            <input
              id="currency-symbol"
              type="text"
              maxLength={8}
              value={settings.currencySymbol}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  currencySymbol: e.target.value,
                })
              }
              placeholder="Kč"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-line bg-canvas text-ink text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
            />
          </div>
        </div>

        {/* Secondary currencies conversion */}
        <div className="mt-5 pt-5 border-t border-line space-y-4">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <span className="block text-sm font-medium text-ink">
                Перерахунок в інших валютах
              </span>
              <span className="block text-xs text-ink-muted mt-0.5">
                Показує приблизну суму в гривнях, доларах чи інших валютах під підсумками.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.showConversions}
              onChange={() =>
                onUpdateSettings({
                  ...settings,
                  showConversions: !settings.showConversions,
                })
              }
              className="w-5 h-5 accent-accent cursor-pointer shrink-0"
            />
          </label>

          {settings.showConversions && (
            <>
              <div>
                <p className="text-xs font-medium text-ink-muted mb-2">
                  Додаткові валюти для перерахунку
                </p>
                <div className="flex flex-wrap gap-2">
                  {CURRENCY_PRESETS.filter(
                    (p) => p.code !== settings.currencyCode.toUpperCase()
                  ).map((preset) => {
                    const selected = settings.secondaryCurrencies.includes(
                      preset.code
                    );
                    return (
                      <button
                        key={preset.code}
                        type="button"
                        onClick={() => {
                          const next = selected
                            ? settings.secondaryCurrencies.filter(
                                (c) => c !== preset.code
                              )
                            : [...settings.secondaryCurrencies, preset.code];
                          onUpdateSettings({
                            ...settings,
                            secondaryCurrencies: next,
                          });
                        }}
                        className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'border-accent bg-accent-soft text-accent'
                            : 'border-line bg-canvas text-ink-muted hover:text-ink'
                        }`}
                      >
                        {preset.code} · {preset.symbol}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2.5 text-xs font-medium text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.useManualRates}
                    onChange={() =>
                      onUpdateSettings({
                        ...settings,
                        useManualRates: !settings.useManualRates,
                      })
                    }
                    className="w-4 h-4 accent-accent cursor-pointer"
                  />
                  Вказати курс вручну
                </label>

                {!settings.useManualRates && (
                  <button
                    type="button"
                    onClick={onRefreshRates}
                    disabled={ratesLoading}
                    className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-line text-ink text-xs font-semibold hover:bg-surface-subtle transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${ratesLoading ? 'animate-spin' : ''}`}
                    />
                    {ratesLoading ? 'Оновлення...' : 'Оновити курс зараз'}
                  </button>
                )}
              </div>

              {settings.useManualRates && settings.secondaryCurrencies.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {settings.secondaryCurrencies
                    .filter((code) => code !== settings.currencyCode.toUpperCase())
                    .map((code) => {
                      const val = settings.manualRates[code];
                      const hint = liveRates?.[code];
                      return (
                        <div key={code}>
                          <label
                            htmlFor={`manual-rate-${code}`}
                            className="block text-xs font-medium text-ink-muted mb-1"
                          >
                            1 {settings.currencyCode.toUpperCase()} у {code}
                          </label>
                          <input
                            id={`manual-rate-${code}`}
                            type="number"
                            min="0"
                            step="0.0001"
                            inputMode="decimal"
                            value={val !== undefined ? String(val) : ''}
                            placeholder={
                              hint ? `Авто: ${hint.toFixed(hint < 1 ? 4 : 2)}` : '0.00'
                            }
                            onChange={(e) => {
                              const parsed = Number.parseFloat(e.target.value);
                              const nextRates = { ...settings.manualRates };
                              if (Number.isFinite(parsed) && parsed > 0) {
                                nextRates[code] = parsed;
                              } else {
                                delete nextRates[code];
                              }
                              onUpdateSettings({
                                ...settings,
                                manualRates: nextRates,
                              });
                            }}
                            className="w-full min-h-[42px] px-3 rounded-xl border border-line bg-canvas text-ink text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
                          />
                        </div>
                      );
                    })}
                </div>
              ) : (
                !settings.useManualRates &&
                ratesUpdatedAt && (
                  <p className="text-[11px] text-ink-muted tabular-nums">
                    Останнє оновлення курсу:{' '}
                    {new Intl.DateTimeFormat('uk-UA', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    }).format(new Date(ratesUpdatedAt))}
                    . Курс кешується для роботи офлайн.
                  </p>
                )
              )}
            </>
          )}
        </div>
      </section>

      {/* Theme Switcher */}
      <section className="rounded-2xl bg-surface border border-line p-5 sm:p-6">
        <h2 className="text-base font-semibold text-ink">Тема оформлення</h2>
        <div
          role="radiogroup"
          aria-label="Тема оформлення"
          className="mt-4 grid grid-cols-3 gap-2 p-1 rounded-xl bg-surface-subtle"
        >
          {themeOptions.map((opt) => {
            const active = settings.theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => handleThemeChange(opt.value)}
                className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {opt.icon}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-4">
          <PWAInstallButton variant="card" />
        </div>
      </section>

      {/* Extensible Modules */}
      <section className="rounded-2xl bg-surface border border-line p-5 sm:p-6">
        <h2 className="text-base font-semibold text-ink">Додаткові модулі</h2>
        <p className="text-xs text-ink-muted mt-1 leading-relaxed">
          Вмикайте лише потрібні функції у формі обліку — додаток готовий до подальшого розширення.
        </p>

        <div className="mt-4 divide-y divide-line">
          <label className="flex items-center justify-between gap-4 py-3.5 cursor-pointer">
            <div>
              <span className="block text-sm font-medium text-ink">
                Нотатки до змін
              </span>
              <span className="block text-xs text-ink-muted mt-0.5">
                Додає текстове поле до форми зміни та колонку в CSV.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.modules.notes}
              onChange={() => handleToggleModule('notes')}
              className="w-5 h-5 accent-accent cursor-pointer shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-4 py-3.5 cursor-pointer">
            <div>
              <span className="block text-sm font-medium text-ink">
                Індивідуальна ставка та перерва для зміни
              </span>
              <span className="block text-xs text-ink-muted mt-0.5">
                Дозволяє задавати іншу оплату або перерву для окремого дня.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.modules.shiftOverrides}
              onChange={() => handleToggleModule('shiftOverrides')}
              className="w-5 h-5 accent-accent cursor-pointer shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-4 py-3.5 cursor-pointer">
            <div>
              <span className="block text-sm font-medium text-ink">
                Швидкі шаблони змін
              </span>
              <span className="block text-xs text-ink-muted mt-0.5">
                Кнопки для заповнення типових змін одним натисканням.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.modules.templates}
              onChange={() => handleToggleModule('templates')}
              className="w-5 h-5 accent-accent cursor-pointer shrink-0"
            />
          </label>
        </div>

        {settings.modules.templates && (
          <div className="mt-4 pt-4 border-t border-line space-y-3">
            <p className="text-xs font-medium text-ink-muted">
              Налаштування шаблонів
            </p>
            <div className="divide-y divide-line">
              {settings.templates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <span className="text-sm text-ink tabular-nums">
                    {tpl.label}{' '}
                    <span className="font-mono text-xs text-ink-muted ml-1">
                      {tpl.startTime}–{tpl.endTime}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTemplate(tpl.id)}
                    className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-ink-muted hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
                    aria-label={`Видалити шаблон ${tpl.label}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddTemplate}
              className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto_auto] gap-2 pt-2"
            >
              <input
                type="text"
                maxLength={24}
                value={newTplLabel}
                onChange={(e) => setNewTplLabel(e.target.value)}
                placeholder="Назва (напр. Нічна)"
                className="min-h-[42px] px-3 rounded-xl border border-line bg-canvas text-ink text-xs focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
              />
              <input
                type="time"
                value={newTplStart}
                onChange={(e) => setNewTplStart(e.target.value)}
                className="min-h-[42px] px-2.5 rounded-xl border border-line bg-canvas text-ink text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
              />
              <input
                type="time"
                value={newTplEnd}
                onChange={(e) => setNewTplEnd(e.target.value)}
                className="min-h-[42px] px-2.5 rounded-xl border border-line bg-canvas text-ink text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
              />
              <button
                type="submit"
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Додати
              </button>
            </form>
          </div>
        )}
      </section>

      {/* CSV Export & Data Backup */}
      <section className="rounded-2xl bg-surface border border-line p-5 sm:p-6">
        <h2 className="text-base font-semibold text-ink">
          Експорт у CSV та резервна копія
        </h2>
        <p className="text-xs text-ink-muted mt-1 leading-relaxed">
          CSV містить усі колонки (дата, день, місяць, прийшов, пішов, загальні й чисті години, перерва, ставка, заробіток, нотатка) та підсумковий рядок у кодуванні UTF-8 з BOM.
        </p>

        <div className="mt-4">
          <p className="text-xs font-medium text-ink-muted mb-2">
            Роздільник колонок у CSV
          </p>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-surface-subtle max-w-sm">
            <button
              type="button"
              onClick={() => handleDelimiterChange(',')}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                settings.csvDelimiter === ','
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Кома (,) — стандарт
            </button>
            <button
              type="button"
              onClick={() => handleDelimiterChange(';')}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                settings.csvDelimiter === ';'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Крапка з комою (;) — Excel
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={shiftsCount === 0}
            onClick={onExportAllCsv}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-accent text-accent-ink text-sm font-semibold hover:bg-accent-hover transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Завантажити CSV ({shiftsCount})
          </button>

          <button
            type="button"
            onClick={onExportBackup}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-line text-ink text-sm font-medium hover:bg-surface-subtle transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Копія JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-line text-ink text-sm font-medium hover:bg-surface-subtle transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            Відновити JSON
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {shiftsCount > 0 && (
          <div className="mt-6 pt-4 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              Видалити всі збережені зміни з цього пристрою.
            </p>
            {confirmClearAll ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAllShifts();
                    setConfirmClearAll(false);
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-danger text-white text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
                >
                  Так, очистити все
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-line text-ink text-xs font-medium hover:bg-surface-subtle transition-colors whitespace-nowrap cursor-pointer"
                >
                  Скасувати
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-danger border border-danger/30 hover:bg-danger-soft text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Очистити дані
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
