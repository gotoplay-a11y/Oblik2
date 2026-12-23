import React, { useMemo } from 'react';
import { BarChart3, ChevronRight, Download } from 'lucide-react';
import type { ConversionTarget } from '../hooks/useExchangeRates';
import { formatConvertedLine } from '../services/exchangeRates';
import type { MonthSummary } from '../types/worklog';
import {
  formatCurrency,
  formatMinutesShort,
  formatMonthLabel,
} from '../utils/calculations';

interface MonthlyBreakdownProps {
  months: MonthSummary[];
  currentMonthKey: string;
  totalEarnings: number;
  totalNetMinutes: number;
  totalBreakMinutes: number;
  totalShiftsCount: number;
  currencySymbol: string;
  showConversions: boolean;
  conversionTargets: ConversionTarget[];
  onOpenMonth: (monthKey: string) => void;
  onExportAllCsv: () => void;
}

export const MonthlyBreakdown: React.FC<MonthlyBreakdownProps> = ({
  months,
  currentMonthKey,
  totalEarnings,
  totalNetMinutes,
  totalBreakMinutes,
  totalShiftsCount,
  currencySymbol,
  showConversions,
  conversionTargets,
  onOpenMonth,
  onExportAllCsv,
}) => {
  const maxEarnings = useMemo(() => {
    return months.reduce((max, m) => Math.max(max, m.earnings), 0);
  }, [months]);

  const convertedTotals = useMemo(() => {
    if (!showConversions || conversionTargets.length === 0) return [];
    return formatConvertedLine(totalEarnings, conversionTargets);
  }, [showConversions, conversionTargets, totalEarnings]);

  return (
    <div className="space-y-6">
      <section
        aria-label="Загальний підсумок"
        className="rounded-2xl bg-surface border border-line p-5 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-ink-muted">
              Загальний заробіток за весь період
            </p>
            <p className="mt-1.5 text-3xl sm:text-4xl font-bold tracking-tight text-ink tabular-nums">
              {formatCurrency(totalEarnings, currencySymbol)}
            </p>
            {convertedTotals.length > 0 && (
              <p className="mt-1 text-sm text-ink-muted tabular-nums">
                ≈{' '}
                {convertedTotals.map((item, idx) => (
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
            )}
            <p className="mt-2 text-xs text-ink-muted tabular-nums">
              Місяців: {months.length}
              <span aria-hidden="true" className="mx-1.5">·</span>
              Змін: {totalShiftsCount}
              <span aria-hidden="true" className="mx-1.5">·</span>
              Чисто: {formatMinutesShort(totalNetMinutes)}
              <span aria-hidden="true" className="mx-1.5">·</span>
              Перерви: {formatMinutesShort(totalBreakMinutes)}
            </p>
          </div>

          {totalShiftsCount > 0 && (
            <button
              type="button"
              onClick={onExportAllCsv}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-ink text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98]"
            >
              <Download className="w-4 h-4" />
              Експорт усіх у CSV
            </button>
          )}
        </div>
      </section>

      <section
        aria-label="Заробіток по місяцях"
        className="rounded-2xl bg-surface border border-line"
      >
        <div className="px-5 py-4 sm:px-6 border-b border-line">
          <h2 className="text-base font-semibold text-ink">
            Розбивка по місяцях
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Натисніть на місяць, щоб відкрити деталі по днях.
          </p>
        </div>

        {months.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <BarChart3 className="w-9 h-9 text-ink-muted/50 mx-auto mb-3 stroke-[1.5]" />
            <p className="text-sm font-semibold text-ink">
              Поки немає даних по місяцях
            </p>
            <p className="mt-1 text-xs text-ink-muted max-w-xs mx-auto leading-relaxed">
              Після додавання робочих змін тут зʼявиться статистика по кожному місяцю та порівняння сум.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {months.map((m) => {
              const widthPercent =
                maxEarnings > 0 ? Math.max(4, Math.round((m.earnings / maxEarnings) * 100)) : 0;
              const isCurrent = m.monthKey === currentMonthKey;

              return (
                <button
                  key={m.monthKey}
                  type="button"
                  onClick={() => onOpenMonth(m.monthKey)}
                  className="w-full text-left px-5 py-4 sm:px-6 hover:bg-surface-subtle/60 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {formatMonthLabel(m.monthKey)}
                        {isCurrent && (
                          <span className="ml-2 text-xs font-medium text-accent">
                            поточний
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                        {m.daysCount} дн.
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        {m.shiftsCount} змін
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        Чисто {formatMinutesShort(m.netMinutes)}
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        Перерви {formatMinutesShort(m.breakMinutes)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <span className="block text-base font-bold text-ink tabular-nums">
                          {formatCurrency(m.earnings, currencySymbol)}
                        </span>
                        <span className="block text-[11px] text-ink-muted tabular-nums">
                          ~{m.averageRate} {currencySymbol}/год
                        </span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
                    </div>
                  </div>

                  <div className="mt-3 h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-300"
                      style={{ width: `${widthPercent}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
