import React, {useMemo, useState} from 'react';
import {Pin, PinOff, Search, X} from 'lucide-react';
import type {DisplayLesson, OfflineDataset} from '../types/schedule';
import {
  DAY_NAMES,
  getLessonTypeMeta,
  IPE_AUDITORIES,
  searchOfflineLessons,
  SHORT_MONTH_NAMES,
} from '../lib/scheduleEngine';
import {LessonDetailSheet} from './LessonDetailSheet';

interface SearchViewProps {
  dataset: OfflineDataset;
  selectedDate: Date;
  pinnedAuditories: string[];
  onTogglePinAuditory: (auditory: string) => void;
}

type SearchMode = 'all' | 'auditory' | 'teacher' | 'group';

export const SearchView: React.FC<SearchViewProps> = ({
  dataset,
  selectedDate,
  pinnedAuditories,
  onTogglePinAuditory,
}) => {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<SearchMode>('all');
  const [onlySelectedDate, setOnlySelectedDate] = useState(true);
  const [activeLesson, setActiveLesson] = useState<DisplayLesson | null>(null);

  const results = useMemo(
    () =>
      searchOfflineLessons({
        lessons: dataset.lessons,
        query,
        mode,
        date: selectedDate,
        onlySelectedDate,
      }),
    [dataset.lessons, query, mode, selectedDate, onlySelectedDate]
  );

  const matchingAuditories = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return dataset.allAuditories.slice(0, 18);
    return dataset.allAuditories.filter((a) => a.toLowerCase().includes(q)).slice(0, 24);
  }, [dataset.allAuditories, query]);

  const dateLabel = `${selectedDate.getDate()} ${SHORT_MONTH_NAMES[selectedDate.getMonth()]} (${DAY_NAMES[selectedDate.getDay()]})`;

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Офлайн-поиск по всей базе
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Мгновенный поиск по {dataset.allAuditories.length} аудиториям, {dataset.teachers.length} преподавателям и {dataset.allGroups.length} группам без интернета.
          </p>
        </div>

        {/* Search input */}
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Номер кабинета, фамилия, группа или предмет..."
            className="w-full min-h-[48px] pl-11 pr-11 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-blue-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Очистить поиск"
              className="min-h-[44px] min-w-[44px] absolute right-0.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Mode tabs + date scope toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto no-scrollbar">
            {(
              [
                ['all', 'Везде'],
                ['auditory', 'Аудитории'],
                ['teacher', 'Преподаватели'],
                ['group', 'Группы'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMode(key)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === key
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="min-h-[40px] flex items-center gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlySelectedDate}
              onChange={(e) => setOnlySelectedDate(e.target.checked)}
              className="w-4 h-4 rounded accent-blue-700 cursor-pointer"
            />
            <span>Только на {dateLabel}</span>
          </label>
        </div>
      </div>

      {/* Quick room pin strip when searching auditories or empty query */}
      {(mode === 'auditory' || mode === 'all') && matchingAuditories.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {query ? 'Найденные аудитории (нажмите, чтобы закрепить в «Кабинетах»)' : 'Закрепить дополнительный кабинет'}
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
              Закреплено: {pinnedAuditories.length}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {matchingAuditories.map((aud) => {
              const isDefault = (IPE_AUDITORIES as readonly string[]).includes(aud);
              const isPinned = pinnedAuditories.includes(aud);
              return (
                <button
                  key={aud}
                  type="button"
                  onClick={() => {
                    if (!isDefault) onTogglePinAuditory(aud);
                    setQuery(aud);
                    setMode('auditory');
                  }}
                  className={`min-h-[40px] px-3 rounded-xl border text-xs font-mono-tabular font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isPinned
                      ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-300'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <span>{aud}</span>
                  {!isDefault &&
                    (isPinned ? (
                      <PinOff className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                    ) : (
                      <Pin className="w-3.5 h-3.5 text-slate-400" />
                    ))}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Search results */}
      {query.trim() ? (
        <section className="space-y-2.5">
          <div className="px-1 text-xs text-slate-500 dark:text-slate-400">
            Найдено записей:{' '}
            <strong className="font-mono-tabular text-slate-800 dark:text-slate-200">
              {results.length}
            </strong>
            {results.length >= 120 ? ' (показаны первые 120)' : ''}
          </div>

          {results.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                По запросу «{query}» ничего не найдено
              </p>
              {onlySelectedDate && (
                <button
                  type="button"
                  onClick={() => setOnlySelectedDate(false)}
                  className="mt-3 min-h-[40px] px-4 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors cursor-pointer"
                >
                  Искать по всем дням недели
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {results.map((lesson) => {
                const typeMeta = getLessonTypeMeta(
                  lesson.type,
                  lesson.isAnnouncement,
                  lesson.annSource
                );
                return (
                  <button
                    key={`${lesson.id}_${lesson.dayName || 'exam'}`}
                    type="button"
                    onClick={() => setActiveLesson(lesson)}
                    className={`text-left w-full rounded-2xl border p-4 transition-all hover:border-blue-300 dark:hover:border-blue-700 cursor-pointer ${typeMeta.surfaceTint}`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                        {lesson.startTime}—{lesson.endTime}
                      </span>
                      <span className="font-mono-tabular font-semibold text-blue-700 dark:text-blue-400">
                        {lesson.auditory}
                      </span>
                    </div>

                    <div className="mt-2 text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                      {lesson.subject}
                    </div>

                    <div className="mt-1.5 flex items-center gap-1.5 flex-wrap text-xs text-slate-500 dark:text-slate-400">
                      <span className={`font-semibold ${typeMeta.accentText}`}>
                        {typeMeta.label}
                      </span>
                      {lesson.dayName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{lesson.dayName}</span>
                        </>
                      )}
                      {lesson.weeks.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">нед. {lesson.weeks.join(',')}</span>
                        </>
                      )}
                    </div>

                    <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 space-y-0.5">
                      {lesson.teacher && <div className="truncate">{lesson.teacher}</div>}
                      {lesson.groups.length > 0 && (
                        <div className="font-mono-tabular text-slate-500 dark:text-slate-400 truncate">
                          Гр. {lesson.groups.join(', ')}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-sm text-slate-500 dark:text-slate-400">
          Введите номер аудитории (например, <span className="font-mono-tabular text-slate-800 dark:text-slate-200">615-2</span>), фамилию преподавателя или номер учебной группы. Все запросы обрабатываются локально в памяти устройства.
        </div>
      )}

      <LessonDetailSheet lesson={activeLesson} onClose={() => setActiveLesson(null)} />
    </div>
  );
};
