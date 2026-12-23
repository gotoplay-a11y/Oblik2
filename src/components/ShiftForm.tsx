import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Save, X } from 'lucide-react';
import type { AppSettings, ShiftEntry } from '../types/worklog';
import {
  computeShift,
  createId,
  formatCurrency,
  formatMinutesShort,
  getTodayIso,
} from '../utils/calculations';

interface ShiftFormProps {
  settings: AppSettings;
  editingShift: ShiftEntry | null;
  onSave: (entry: ShiftEntry, isEdit: boolean) => void;
  onCancelEdit: () => void;
}

export const ShiftForm: React.FC<ShiftFormProps> = ({
  settings,
  editingShift,
  onSave,
  onCancelEdit,
}) => {
  const [date, setDate] = useState<string>(getTodayIso);
  const [startTime, setStartTime] = useState<string>('08:00');
  const [endTime, setEndTime] = useState<string>('16:45');
  const [breakMinutes, setBreakMinutes] = useState<string>(
    String(settings.breakMinutes)
  );
  const [hourlyRate, setHourlyRate] = useState<string>(
    String(settings.hourlyRate)
  );
  const [note, setNote] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  // Sync defaults when not editing
  useEffect(() => {
    if (editingShift) {
      setDate(editingShift.date);
      setStartTime(editingShift.startTime);
      setEndTime(editingShift.endTime);
      setBreakMinutes(String(editingShift.breakMinutes));
      setHourlyRate(String(editingShift.hourlyRate));
      setNote(editingShift.note ?? '');
      setError(null);
    } else {
      setBreakMinutes(String(settings.breakMinutes));
      setHourlyRate(String(settings.hourlyRate));
    }
  }, [editingShift, settings.breakMinutes, settings.hourlyRate]);

  const parsedBreak = useMemo(() => {
    if (!settings.modules.shiftOverrides && !editingShift) {
      return settings.breakMinutes;
    }
    const val = Number.parseFloat(breakMinutes);
    return Number.isFinite(val) && val >= 0 ? Math.round(val) : 0;
  }, [breakMinutes, settings.breakMinutes, settings.modules.shiftOverrides, editingShift]);

  const parsedRate = useMemo(() => {
    if (!settings.modules.shiftOverrides && !editingShift) {
      return settings.hourlyRate;
    }
    const val = Number.parseFloat(hourlyRate);
    return Number.isFinite(val) && val >= 0 ? val : 0;
  }, [hourlyRate, settings.hourlyRate, settings.modules.shiftOverrides, editingShift]);

  const preview = useMemo(() => {
    return computeShift({
      id: 'preview',
      date,
      startTime,
      endTime,
      breakMinutes: parsedBreak,
      hourlyRate: parsedRate,
      createdAt: 0,
      updatedAt: 0,
    });
  }, [date, startTime, endTime, parsedBreak, parsedRate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Оберіть коректну дату зміни.');
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
      setError('Вкажіть час у форматі ГГ:ХХ.');
      return;
    }
    if (startTime === endTime) {
      setError('Час «Прийшов» і «Пішов» не може збігатися.');
      return;
    }

    const now = Date.now();
    const entry: ShiftEntry = {
      id: editingShift ? editingShift.id : createId(),
      date,
      startTime,
      endTime,
      breakMinutes: parsedBreak,
      hourlyRate: parsedRate,
      note: settings.modules.notes || editingShift?.note ? note.trim().slice(0, 300) : '',
      createdAt: editingShift ? editingShift.createdAt : now,
      updatedAt: now,
    };

    onSave(entry, Boolean(editingShift));

    if (!editingShift) {
      setNote('');
    }
  };

  const applyTemplate = (tplStart: string, tplEnd: string) => {
    setStartTime(tplStart);
    setEndTime(tplEnd);
    setError(null);
  };

  return (
    <section
      aria-label={editingShift ? 'Редагувати зміну' : 'Додати зміну'}
      className="rounded-2xl bg-surface border border-line p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-base font-semibold text-ink">
          {editingShift ? 'Редагування зміни' : 'Новий запис зміни'}
        </h2>
        {editingShift && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Скасувати
          </button>
        )}
      </div>

      {settings.modules.templates && settings.templates.length > 0 && (
        <div className="mb-4">
          <div className="flex flex-wrap gap-1.5">
            {settings.templates.map((tpl) => {
              const isSelected =
                startTime === tpl.startTime && endTime === tpl.endTime;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl.startTime, tpl.endTime)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                    isSelected
                      ? 'bg-accent-soft text-accent'
                      : 'bg-surface-subtle text-ink-muted hover:text-ink'
                  }`}
                >
                  {tpl.label} · {tpl.startTime}–{tpl.endTime}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="shift-date"
            className="block text-xs font-medium text-ink-muted mb-1.5"
          >
            Дата
          </label>
          <input
            id="shift-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="w-full min-h-[46px] px-3.5 rounded-xl border border-line bg-canvas text-ink text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="shift-start"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Прийшов
            </label>
            <input
              id="shift-start"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-line bg-canvas text-ink text-base font-semibold font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
            />
          </div>

          <div>
            <label
              htmlFor="shift-end"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Пішов
            </label>
            <input
              id="shift-end"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-line bg-canvas text-ink text-base font-semibold font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
            />
          </div>
        </div>

        {(settings.modules.shiftOverrides || editingShift) && (
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label
                htmlFor="shift-break"
                className="block text-xs font-medium text-ink-muted mb-1.5"
              >
                Перерва (хв)
              </label>
              <input
                id="shift-break"
                type="number"
                min="0"
                max="720"
                step="1"
                inputMode="numeric"
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-line bg-canvas text-ink text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
              />
            </div>

            <div>
              <label
                htmlFor="shift-rate"
                className="block text-xs font-medium text-ink-muted mb-1.5"
              >
                Ставка ({settings.currencySymbol}/год)
              </label>
              <input
                id="shift-rate"
                type="number"
                min="0"
                step="0.5"
                inputMode="decimal"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-line bg-canvas text-ink text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
              />
            </div>
          </div>
        )}

        {(settings.modules.notes || Boolean(editingShift?.note)) && (
          <div>
            <label
              htmlFor="shift-note"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Нотатка (необовʼязково)
            </label>
            <input
              id="shift-note"
              type="text"
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Наприклад, обʼєкт, додаткова задача"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-line bg-canvas text-ink text-sm placeholder:text-ink-muted/60 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
            />
          </div>
        )}

        {/* Live calculation preview */}
        <div className="pt-3 border-t border-line flex items-baseline justify-between gap-3">
          <div className="text-xs text-ink-muted leading-relaxed tabular-nums">
            <span>
              {formatMinutesShort(preview.grossMinutes)} −{' '}
              {preview.effectiveBreakMinutes} хв перерви ={' '}
              <strong className="text-ink font-semibold">
                {formatMinutesShort(preview.netMinutes)}
              </strong>
            </span>
            {preview.isOvernight && (
              <span className="block text-accent mt-0.5">
                Нічна зміна (перехід через північ)
              </span>
            )}
            {preview.grossMinutes > 0 && preview.netMinutes === 0 && (
              <span className="block text-danger mt-0.5">
                Тривалість менша або дорівнює перерві
              </span>
            )}
          </div>
          <div className="text-right shrink-0">
            <span className="block text-lg font-bold text-ink tabular-nums">
              {formatCurrency(preview.earnings, settings.currencySymbol)}
            </span>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-danger">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-accent text-accent-ink text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer active:scale-[0.98]"
        >
          {editingShift ? (
            <>
              <Save className="w-4 h-4" />
              Зберегти зміни
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              Додати зміну
            </>
          )}
        </button>
      </form>
    </section>
  );
};
