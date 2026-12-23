import React, { useMemo } from 'react';
import { CalendarDays, Download, Pencil, Trash2 } from 'lucide-react';
import type { ComputedShift, DaySummary } from '../types/worklog';
import {
  formatCurrency,
  formatDateLong,
  formatMinutesShort,
  formatMonthLabel,
  getWeekdayName,
} from '../utils/calculations';

interface DailyBreakdownProps {
  days: DaySummary[];
  allMonthKeys: string[];
  selectedMonth: string; // 'all' or YYYY-MM
  onSelectMonth: (monthKey: string) => void;
  currencySymbol: string;
  onEdit: (shift: ComputedShift) => void;
  onDelete: (id: string) => void;
  onExportCsv: (scope: 'all' | 'filtered') => void;
  totalShiftsCount: number;
}

export const DailyBreakdown: React.FC<DailyBreakdownProps> = ({
  days,
  allMonthKeys,
  selectedMonth,
  onSelectMonth,
  currencySymbol,
  onEdit,
  onDelete,
  onExportCsv,
  totalShiftsCount,
}) => {
  const filteredTotals = useMemo(() => {
    let netMinutes = 0;
    let earnings = 0;
    let shiftsCount = 0;
    for (const d of days) {
      netMinutes += d.netMinutes;
      earnings += d.earnings;
      shiftsCount += d.shifts.length;
    }
    return {
      netMinutes,
      earnings: Math.round(earnings * 100) / 100,
      shiftsCount,
    };
  }, [days]);

  return (
    <section
      aria-label="Заробіток по днях"
      className="rounded-2xl bg-surface border border-line"
    >
      <div className="p-5 sm:px-6 sm:py-5 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Заробіток по днях
          </h2>
          {totalShiftsCount > 0 && (
            <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
              {selectedMonth === 'all'
                ? 'Усі місяці'
                : formatMonthLabel(selectedMonth)}
              <span aria-hidden="true" className="mx-1.5">·</span>
              {filteredTotals.shiftsCount} змін
              <span aria-hidden="true" className="mx-1.5">·</span>
              {formatMinutesShort(filteredTotals.netMinutes)}
              <span aria-hidden="true" className="mx-1.5">·</span>
              {formatCurrency(filteredTotals.earnings, currencySymbol)}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {allMonthKeys.length > 0 && (
            <select
              aria-label="Фільтр за місяцем"
              value={selectedMonth}
              onChange={(e) => onSelectMonth(e.target.value)}
              className="min-h-[42px] px-3 pr-8 rounded-xl border border-line bg-canvas text-ink text-xs font-medium focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent cursor-pointer"
            >
              <option value="all">Усі місяці</option>
              {allMonthKeys.map((mk) => (
                <option key={mk} value={mk}>
                  {formatMonthLabel(mk)}
                </option>
              ))}
            </select>
          )}

          {totalShiftsCount > 0 && (
            <button
              type="button"
              onClick={() => onExportCsv(selectedMonth === 'all' ? 'all' : 'filtered')}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-line text-ink text-xs font-semibold hover:bg-surface-subtle transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Експортувати записи у CSV"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
          )}
        </div>
      </div>

      {days.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <CalendarDays className="w-9 h-9 text-ink-muted/50 mx-auto mb-3 stroke-[1.5]" />
          <p className="text-sm font-semibold text-ink">
            {totalShiftsCount === 0
              ? 'Ще немає жодної зміни'
              : 'У цьому місяці немає записів'}
          </p>
          <p className="mt-1 text-xs text-ink-muted max-w-xs mx-auto leading-relaxed">
            {totalShiftsCount === 0
              ? 'Вкажіть час «Прийшов» та «Пішов» у формі — розрахунок годин, перерви та заробітку виконається автоматично.'
              : 'Оберіть інший місяць або додайте нову зміну.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-line">
          {days.map((day) => (
            <div key={day.date} className="px-5 py-4 sm:px-6">
              <div className="flex items-baseline justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-sm font-semibold text-ink">
                    {formatDateLong(day.date)}
                  </span>
                  <span className="ml-2 text-xs text-ink-muted capitalize">
                    {getWeekdayName(day.date)}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-sm sm:text-base font-bold text-ink tabular-nums">
                    {formatCurrency(day.earnings, currencySymbol)}
                  </span>
                  {day.shifts.length > 1 && (
                    <span className="block text-[11px] text-ink-muted tabular-nums">
                      Разом: {formatMinutesShort(day.netMinutes)} · {day.shifts.length} змін.
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-2 space-y-2">
                {day.shifts.map((shift) => (
                  <div
                    key={shift.id}
                    className="flex items-center justify-between gap-3 pt-1.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-mono font-medium text-ink tabular-nums">
                        {shift.startTime} – {shift.endTime}
                        {shift.isOvernight && (
                          <span className="ml-1.5 font-sans text-xs text-accent">
                            нічна
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                        Всього {formatMinutesShort(shift.grossMinutes)}
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        Перерва {shift.effectiveBreakMinutes} хв
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        Чисто {formatMinutesShort(shift.netMinutes)}
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        {shift.hourlyRate} {currencySymbol}/год
                      </p>
                      {shift.note && (
                        <p className="mt-1 text-xs text-ink-muted/90 break-words">
                          {shift.note}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {day.shifts.length > 1 && (
                        <span className="mr-1.5 text-xs font-semibold text-ink tabular-nums whitespace-nowrap">
                          {formatCurrency(shift.earnings, currencySymbol)}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onEdit(shift)}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors cursor-pointer"
                        aria-label={`Редагувати зміну ${shift.date} ${shift.startTime}`}
                        title="Редагувати"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(shift.id)}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-ink-muted hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
                        aria-label={`Видалити зміну ${shift.date} ${shift.startTime}`}
                        title="Видалити"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
