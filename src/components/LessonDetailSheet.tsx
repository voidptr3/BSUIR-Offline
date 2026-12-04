import React from 'react';
import {Clock, ExternalLink, MapPin, Pencil, Users, User, Calendar, FileText, X} from 'lucide-react';
import type {DisplayLesson} from '../types/schedule';
import {getLessonTypeMeta} from '../lib/scheduleEngine';

interface LessonDetailSheetProps {
  lesson: DisplayLesson | null;
  onClose: () => void;
  onEditAnnouncement?: (annId: string) => void;
}

export const LessonDetailSheet: React.FC<LessonDetailSheetProps> = ({
  lesson,
  onClose,
  onEditAnnouncement,
}) => {
  if (!lesson) return null;

  const meta = getLessonTypeMeta(lesson.type, lesson.isAnnouncement, lesson.annSource);
  const teacherScheduleUrl = lesson.teacherUrlId
    ? `https://iis.bsuir.by/schedule/${encodeURIComponent(lesson.teacherUrlId)}`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[85vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className={meta.accentText}>{meta.label}</span>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
              <span className="font-mono-tabular text-slate-600 dark:text-slate-300">
                {lesson.auditory}
              </span>
            </div>
            <h2 className="mt-1.5 text-xl font-bold text-slate-900 dark:text-white leading-snug">
              {lesson.subject || 'Без названия'}
            </h2>
            {lesson.subjectFullName && lesson.subjectFullName !== lesson.subject && (
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {lesson.subjectFullName}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть подробности"
            className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
          <div className="py-3 flex items-center gap-3">
            <Clock className="w-4 h-4 text-slate-400 shrink-0" />
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Время проведения</div>
              <div className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                {lesson.startTime} — {lesson.endTime}
              </div>
            </div>
          </div>

          <div className="py-3 flex items-center gap-3">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Аудитория</div>
              <div className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                {lesson.auditory}
              </div>
            </div>
          </div>

          {lesson.teacher && (
            <div className="py-3 flex items-start gap-3">
              <User className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-xs text-slate-500 dark:text-slate-400">Преподаватель</div>
                <div className="font-medium text-slate-900 dark:text-slate-100">
                  {lesson.teacher}
                </div>
                {teacherScheduleUrl && (
                  <a
                    href={teacherScheduleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    <span>Открыть на ИИС БГУИР (нужен интернет)</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          )}

          {lesson.groups.length > 0 && (
            <div className="py-3 flex items-start gap-3">
              <Users className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Учебные группы</div>
                <div className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                  {lesson.groups.join(', ')}
                </div>
              </div>
            </div>
          )}

          {(lesson.weeks.length > 0 || lesson.startDate || lesson.dateLesson) && (
            <div className="py-3 flex items-start gap-3">
              <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Период и недели</div>
                <div className="text-slate-900 dark:text-slate-100 space-y-0.5">
                  {lesson.weeks.length > 0 && (
                    <div className="font-mono-tabular">Недели: {lesson.weeks.join(', ')}</div>
                  )}
                  {lesson.dateLesson ? (
                    <div className="font-mono-tabular text-slate-600 dark:text-slate-400">
                      Дата: {lesson.dateLesson}
                    </div>
                  ) : lesson.startDate && lesson.endDate ? (
                    <div className="font-mono-tabular text-slate-600 dark:text-slate-400">
                      {lesson.startDate} — {lesson.endDate}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          )}

          {lesson.note && (
            <div className="py-3 flex items-start gap-3">
              <FileText className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Примечание</div>
                <div className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                  {lesson.note}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center gap-3">
          {lesson.annSource === 'manual' && lesson.annId && onEditAnnouncement && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEditAnnouncement(lesson.annId!);
              }}
              className="flex-1 min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
              <span>Изменить</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
