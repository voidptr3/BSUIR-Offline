import React, {useMemo, useRef, useState} from 'react';
import {Download, Pencil, Plus, Upload} from 'lucide-react';
import type {RawAnnouncement} from '../types/schedule';
import {IPE_AUDITORIES, parseDdmmyyyy} from '../lib/scheduleEngine';

interface AnnouncementsViewProps {
  announcements: RawAnnouncement[];
  selectedDate: Date;
  onAddNew: () => void;
  onEdit: (ann: RawAnnouncement) => void;
  onImportFile: (file: File) => void;
  onExportFile: (encrypted: boolean) => void;
}

export const AnnouncementsView: React.FC<AnnouncementsViewProps> = ({
  announcements,
  selectedDate,
  onAddNew,
  onEdit,
  onImportFile,
  onExportFile,
}) => {
  const [filterScope, setFilterScope] = useState<'upcoming' | 'all' | 'local'>('upcoming');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sortedAndFiltered = useMemo(() => {
    const startOfSelected = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate()
    );

    const list = announcements.filter((a) => {
      if (filterScope === 'local') return Boolean(a.isLocalOnly);
      if (filterScope === 'upcoming') {
        const d = parseDdmmyyyy(a.endLessonDate || a.startLessonDate || a.dateLesson);
        return d ? d >= startOfSelected : true;
      }
      return true;
    });

    return list.slice().sort((a, b) => {
      const da = parseDdmmyyyy(a.startLessonDate || a.dateLesson)?.getTime() || 0;
      const db = parseDdmmyyyy(b.startLessonDate || b.dateLesson)?.getTime() || 0;
      if (da !== db) return filterScope === 'upcoming' ? da - db : db - da;
      return (a.startLessonTime || '').localeCompare(b.startLessonTime || '');
    });
  }, [announcements, filterScope, selectedDate]);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Объявления</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Объявления из репозитория и ваши локальные заметки по кабинетам ({IPE_AUDITORIES.length}+ аудиторий).
            </p>
          </div>

          <button
            type="button"
            onClick={onAddNew}
            className="min-h-[44px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Добавить</span>
          </button>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            {(
              [
                ['upcoming', 'Актуальные'],
                ['all', `Все (${announcements.length})`],
                ['local', 'Мои локальные'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilterScope(key)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  filterScope === key
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onImportFile(f);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Импорт JSON</span>
            </button>
            <button
              type="button"
              onClick={() => onExportFile(true)}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Экспорт announcement.json</span>
            </button>
          </div>
        </div>
      </div>

      {sortedAndFiltered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            В выбранной категории объявлений нет.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {sortedAndFiltered.map((ann) => (
            <article
              key={ann._id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono-tabular font-bold text-amber-700 dark:text-amber-400">
                    {(ann.auditories || []).join(', ') || 'Аудитория не указана'}
                  </span>
                  <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                    {ann.startLessonDate || ann.dateLesson || '—'}
                  </span>
                </div>

                <div className="mt-1.5 font-mono-tabular text-xs text-slate-600 dark:text-slate-400">
                  {ann.startLessonTime}—{ann.endLessonTime}
                  {ann.isLocalOnly && (
                    <span className="ml-2 text-blue-700 dark:text-blue-400 font-sans font-semibold">
                      · Локально
                    </span>
                  )}
                </div>

                <p className="mt-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 whitespace-pre-wrap">
                  {ann.note || 'Без текста заметки'}
                </p>

                {(ann.teacher || (ann.studentGroups && ann.studentGroups.length > 0)) && (
                  <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
                    {ann.teacher && <div>{ann.teacher}</div>}
                    {ann.studentGroups && ann.studentGroups.length > 0 && (
                      <div className="font-mono-tabular">
                        Гр. {ann.studentGroups.map((g) => g.name).join(', ')}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button
                  type="button"
                  onClick={() => onEdit(ann)}
                  className="min-h-[36px] px-3 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Редактировать</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
