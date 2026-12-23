import React from 'react';
import { Moon, RefreshCw, Sun } from 'lucide-react';
import type { ConversionTarget } from '../hooks/useExchangeRates';
import { formatConvertedLine } from '../services/exchangeRates';
import {
  formatCurrency,
  formatMinutesShort,
  formatMonthLabel,
} from '../utils/calculations';

interface SummaryMetricsProps {
  currentMonthKey: string;
  currentMonthEarnings: number;
  currentMonthNetMinutes: number;
  currentMonthShiftsCount: number;
  totalEarnings: number;
  totalNetMinutes: number;
  totalShiftsCount: number;
  currencyCode: string;
  currencySymbol: string;
  defaultRate: number;
  defaultBreakMinutes: number;
  showConversions: boolean;
  conversionTargets: ConversionTarget[];
  useManualRates: boolean;
  ratesUpdatedAt: number | null;
  ratesLoading: boolean;
  ratesError: string | null;
  onRefreshRates: () => void;
  resolvedTheme: 'light' | 'dark';
  onToggleTheme: () => void;
}

function renderConverted(
  amount: number,
  targets: ConversionTarget[],
  className = ''
) {
  const items = formatConvertedLine(amount, targets);
  if (items.length === 0) return null;

  return (
    <p className={`text-xs text-ink-muted tabular-nums ${className}`}>
      ≈{' '}
      {items.map((item, idx) => (
        <React.Fragment key={item.code}>
          {idx > 0 && (
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
          )}
          <span>{item.text}</span>
        </React.Fragment>
      ))}
    </p>
  );
}

function formatUpdatedDate(timestamp: number): string {
  const d = new Date(timestamp);
  return new Intl.DateTimeFormat('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export const SummaryMetrics: React.FC<SummaryMetricsProps> = ({
  currentMonthKey,
  currentMonthEarnings,
  currentMonthNetMinutes,
  currentMonthShiftsCount,
  totalEarnings,
  totalNetMinutes,
  totalShiftsCount,
  currencyCode,
  currencySymbol,
  defaultRate,
  defaultBreakMinutes,
  showConversions,
  conversionTargets,
  useManualRates,
  ratesUpdatedAt,
  ratesLoading,
  ratesError,
  onRefreshRates,
  resolvedTheme,
  onToggleTheme,
}) => {
  const averagePerShift =
    currentMonthShiftsCount > 0
      ? currentMonthEarnings / currentMonthShiftsCount
      : totalShiftsCount > 0
      ? totalEarnings / totalShiftsCount
      : 0;

  const avgScopeLabel =
    currentMonthShiftsCount > 0 ? 'цього місяця' : 'за весь час';

  const hasTargets = showConversions && conversionTargets.length > 0;
  const activeRatesSummary = conversionTargets
    .filter((t) => typeof t.rate === 'number' && t.rate > 0)
    .map(
      (t) =>
        `${(t.rate as number).toFixed((t.rate as number) < 1 ? 4 : 2)} ${t.symbol}`
    );

  return (
    <section
      aria-label="Підсумки заробітку"
      className="rounded-2xl bg-surface border border-line p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-4 pb-5 border-b border-line">
        <div className="min-w-0">
          <p className="text-xs font-medium text-ink-muted">
            Зароблено в цьому місяці · {formatMonthLabel(currentMonthKey)}
          </p>
          <p className="mt-1.5 text-3xl sm:text-4xl font-bold tracking-tight text-ink tabular-nums">
            {formatCurrency(currentMonthEarnings, currencySymbol)}
          </p>
          {hasTargets &&
            renderConverted(currentMonthEarnings, conversionTargets, 'mt-1 text-sm')}
          <p className="mt-2 text-xs text-ink-muted tabular-nums">
            Чистий час: {formatMinutesShort(currentMonthNetMinutes)}
            <span aria-hidden="true" className="mx-1.5">·</span>
            Змін: {currentMonthShiftsCount}
            <span aria-hidden="true" className="mx-1.5">·</span>
            Базова ставка: {defaultRate} {currencySymbol}/год
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="hidden lg:inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors shrink-0 cursor-pointer"
          aria-label={
            resolvedTheme === 'dark'
              ? 'Увімкнути світлу тему'
              : 'Увімкнути темну тему'
          }
          title={
            resolvedTheme === 'dark'
              ? 'Увімкнути світлу тему'
              : 'Увімкнути темну тему'
          }
        >
          {resolvedTheme === 'dark' ? (
            <Sun className="w-4.5 h-4.5" />
          ) : (
            <Moon className="w-4.5 h-4.5" />
          )}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4">
        <div>
          <p className="text-xs text-ink-muted">Загальний заробіток</p>
          <p className="mt-1 text-lg sm:text-xl font-semibold text-ink tabular-nums">
            {formatCurrency(totalEarnings, currencySymbol)}
          </p>
          {hasTargets &&
            renderConverted(totalEarnings, conversionTargets, 'mt-0.5')}
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            {formatMinutesShort(totalNetMinutes)} · {totalShiftsCount} змін
          </p>
        </div>

        <div>
          <p className="text-xs text-ink-muted">Середньо в цьому місяці</p>
          <p className="mt-1 text-lg sm:text-xl font-semibold text-ink tabular-nums">
            {formatCurrency(Math.round(averagePerShift * 100) / 100, currencySymbol)}
          </p>
          {hasTargets &&
            renderConverted(averagePerShift, conversionTargets, 'mt-0.5')}
          <p className="mt-1 text-xs text-ink-muted">
            за зміну · {avgScopeLabel}
          </p>
        </div>

        <div className="col-span-2 sm:col-span-1 pt-2 sm:pt-0 border-t sm:border-t-0 border-line">
          <p className="text-xs text-ink-muted">Перерва за замовч.</p>
          <p className="mt-1 text-lg sm:text-xl font-semibold text-ink tabular-nums">
            {defaultBreakMinutes} хв
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            віднімається від зміни
          </p>
        </div>
      </div>

      {hasTargets && (
        <div className="mt-4 pt-3 border-t border-line flex items-center justify-between gap-3">
          <p className="text-[11px] text-ink-muted tabular-nums leading-snug">
            {activeRatesSummary.length > 0 ? (
              <>
                1 {currencyCode.toUpperCase()} = {activeRatesSummary.join(' · ')}
                {useManualRates ? (
                  <span className="ml-1.5">(власний курс)</span>
                ) : ratesUpdatedAt ? (
                  <span className="ml-1.5">
                    · оновлено {formatUpdatedDate(ratesUpdatedAt)}
                  </span>
                ) : null}
              </>
            ) : ratesLoading ? (
              'Завантаження курсу валют...'
            ) : ratesError ? (
              'Не вдалося отримати курс валют. Перевірте інтернет або задайте вручну в налаштуваннях.'
            ) : (
              'Курси валют ще не завантажено.'
            )}
          </p>

          {!useManualRates && (
            <button
              type="button"
              onClick={onRefreshRates}
              disabled={ratesLoading}
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors shrink-0 cursor-pointer disabled:opacity-50"
              aria-label="Оновити курс валют"
              title="Оновити курс валют"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${ratesLoading ? 'animate-spin' : ''}`}
              />
            </button>
          )}
        </div>
      )}
    </section>
  );
};
