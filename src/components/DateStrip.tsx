import React, {useMemo} from 'react';
import {Calendar, ChevronLeft, ChevronRight} from 'lucide-react';
import {
  calculateWeekNumber,
  DAY_NAMES,
  dateToIso,
  isSameDay,
  isoToDate,
  SHORT_DAY_NAMES,
  SHORT_MONTH_NAMES,
} from '../lib/scheduleEngine';

interface DateStripProps {
  selectedDate: Date;
  onChangeDate: (next: Date) => void;
}

export const DateStrip: React.FC<DateStripProps> = ({selectedDate, onChangeDate}) => {
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const weekDays = useMemo(() => {
    // Show Monday..Sunday of the selectedDate's week
    const base = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate()
    );
    const day = base.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    base.setDate(base.getDate() + diffToMonday);

    return Array.from({length: 7}, (_, idx) => {
      const d = new Date(base);
      d.setDate(base.getDate() + idx);
      return d;
    });
  }, [selectedDate]);

  const shiftDays = (delta: number) => {
    const next = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate() + delta
    );
    onChangeDate(next);
  };

  const weekNumber = calculateWeekNumber(selectedDate);
  const dayName = DAY_NAMES[selectedDate.getDay()];
  const isTodaySelected = isSameDay(selectedDate, today);

  return (
    <section
      aria-label="Выбор даты"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4"
    >
      {/* Top row: human date label + week number + date picker controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {selectedDate.getDate()} {SHORT_MONTH_NAMES[selectedDate.getMonth()]}
            </h1>
            <span className="text-sm text-slate-500 dark:text-slate-400">
              {dayName} · <span className="font-mono-tabular font-medium text-blue-700 dark:text-blue-400">{weekNumber}-я неделя</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {!isTodaySelected && (
            <button
              type="button"
              onClick={() => onChangeDate(new Date(today))}
              className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors whitespace-nowrap cursor-pointer"
            >
              Сегодня
            </button>
          )}

          <button
            type="button"
            onClick={() => shiftDays(-1)}
            aria-label="Предыдущий день"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <label className="relative min-h-[44px] flex items-center gap-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer">
            <Calendar className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
            <input
              type="date"
              value={dateToIso(selectedDate)}
              onChange={(e) => {
                if (e.target.value) onChangeDate(isoToDate(e.target.value));
              }}
              aria-label="Выбрать дату в календаре"
              className="bg-transparent text-xs sm:text-sm font-mono-tabular font-medium focus:outline-none cursor-pointer w-[112px] sm:w-[122px]"
            />
          </label>

          <button
            type="button"
            onClick={() => shiftDays(1)}
            aria-label="Следующий день"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Horizontal 7-day thumb-friendly strip */}
      <div className="mt-4 grid grid-cols-7 gap-1.5">
        {weekDays.map((d) => {
          const selected = isSameDay(d, selectedDate);
          const isToday = isSameDay(d, today);
          const isSunday = d.getDay() === 0;
          return (
            <button
              key={dateToIso(d)}
              type="button"
              onClick={() => onChangeDate(d)}
              className={`min-h-[56px] flex flex-col items-center justify-center rounded-xl transition-all cursor-pointer select-none ${
                selected
                  ? 'bg-blue-700 text-white shadow-xs'
                  : isToday
                    ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800/70'
                    : isSunday
                      ? 'text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              <span
                className={`text-[11px] font-medium ${
                  selected ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {SHORT_DAY_NAMES[d.getDay()]}
              </span>
              <span className="mt-0.5 text-sm sm:text-base font-bold font-mono-tabular">
                {d.getDate()}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
