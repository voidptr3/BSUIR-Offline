import React, {useEffect, useMemo, useState} from 'react';
import {
  Clock,
  LayoutGrid,
  List,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  DisplayLesson,
  OfflineDataset,
  RawAnnouncement,
  ViewMode,
} from '../types/schedule';
import {
  ADDITIONAL_AUDITORIES,
  buildDaySchedule,
  getActiveTimeSlotInfo,
  getLessonTypeMeta,
  IPE_AUDITORIES,
  isSameDay,
  TIME_SLOTS,
} from '../lib/scheduleEngine';
import {DateStrip} from './DateStrip';
import {LessonDetailSheet} from './LessonDetailSheet';

interface ScheduleViewProps {
  dataset: OfflineDataset;
  announcements: RawAnnouncement[];
  selectedDate: Date;
  onChangeDate: (date: Date) => void;
  show602: boolean;
  onToggle602: () => void;
  showAllAuditories: boolean;
  onToggleAllAuditories: () => void;
  showScheduleAnnouncements: boolean;
  onToggleScheduleAnnouncements: () => void;
  pinnedAuditories: string[];
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  onOpenNewAnnouncement: (auditory: string, start: string, end: string) => void;
  onEditAnnouncement: (annId: string) => void;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  dataset,
  announcements,
  selectedDate,
  onChangeDate,
  show602,
  onToggle602,
  showAllAuditories,
  onToggleAllAuditories,
  showScheduleAnnouncements,
  onToggleScheduleAnnouncements,
  pinnedAuditories,
  viewMode,
  onChangeViewMode,
  onOpenNewAnnouncement,
  onEditAnnouncement,
}) => {
  const [selectedRoomFilter, setSelectedRoomFilter] = useState<string>('ALL');
  const [activeLesson, setActiveLesson] = useState<DisplayLesson | null>(null);
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(id);
  }, []);

  const auditories = useMemo(() => {
    const base: string[] = [...IPE_AUDITORIES];
    if (show602) {
      for (const extra of ADDITIONAL_AUDITORIES) {
        if (!base.includes(extra)) base.splice(2, 0, extra);
      }
    }
    for (const pinned of pinnedAuditories) {
      if (!base.includes(pinned)) base.push(pinned);
    }
    return base;
  }, [show602, pinnedAuditories]);

  const effectiveAuditories = useMemo(() => {
    if (selectedRoomFilter !== 'ALL' && auditories.includes(selectedRoomFilter)) {
      return [selectedRoomFilter];
    }
    return auditories;
  }, [auditories, selectedRoomFilter]);

  const daySchedule = useMemo(
    () =>
      buildDaySchedule({
        lessons: dataset.lessons,
        announcements,
        teachers: dataset.teachers,
        auditories: effectiveAuditories,
        date: selectedDate,
        showScheduleAnnouncements,
      }),
    [
      dataset.lessons,
      dataset.teachers,
      announcements,
      effectiveAuditories,
      selectedDate,
      showScheduleAnnouncements,
    ]
  );

  const isViewingToday = isSameDay(selectedDate, now);
  const activeSlotInfo = useMemo(() => getActiveTimeSlotInfo(now), [now]);

  const scrollToCurrentSlot = () => {
    const el = document.getElementById(`timeslot-${activeSlotInfo.slotIndex}`);
    if (el) {
      el.scrollIntoView({behavior: 'smooth', block: 'center'});
    }
  };

  return (
    <div className="space-y-4">
      <DateStrip selectedDate={selectedDate} onChangeDate={onChangeDate} />

      {/* Workspace toolbar: Room filter + View toggle + Settings */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Quick room scroller */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 max-w-full">
            <button
              type="button"
              onClick={() => setSelectedRoomFilter('ALL')}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedRoomFilter === 'ALL'
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              Все ({auditories.length})
            </button>
            {auditories.map((aud) => (
              <button
                key={aud}
                type="button"
                onClick={() => setSelectedRoomFilter(selectedRoomFilter === aud ? 'ALL' : aud)}
                className={`min-h-[40px] px-3 rounded-xl text-xs font-mono-tabular font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedRoomFilter === aud
                    ? 'bg-blue-700 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {aud}
              </button>
            ))}
          </div>

          {/* Right toolbar controls */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="flex items-center p-1 bg-slate-200/70 dark:bg-slate-800/90 rounded-xl"
              role="group"
              aria-label="Режим отображения"
            >
              <button
                type="button"
                onClick={() => onChangeViewMode('cards')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Лента</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeViewMode('grid')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Таблица</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowFiltersPanel((prev) => !prev)}
              aria-expanded={showFiltersPanel}
              className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                showFiltersPanel
                  ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Фильтры</span>
            </button>
          </div>
        </div>

        {/* Collapsible filter switches (matches bzrkr/raspisanieoffline checkboxes) */}
        {showFiltersPanel && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
            <label className="min-h-[40px] flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showAllAuditories}
                onChange={onToggleAllAuditories}
                className="w-4 h-4 rounded accent-blue-700 cursor-pointer"
              />
              <span className="text-slate-700 dark:text-slate-200 font-medium">
                Показать пустые кабинеты
              </span>
            </label>

            <label className="min-h-[40px] flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={show602}
                onChange={onToggle602}
                className="w-4 h-4 rounded accent-blue-700 cursor-pointer"
              />
              <span className="text-slate-700 dark:text-slate-200 font-medium">
                Включить 602-2 к.
              </span>
            </label>

            <label className="min-h-[40px] flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showScheduleAnnouncements}
                onChange={onToggleScheduleAnnouncements}
                className="w-4 h-4 rounded accent-blue-700 cursor-pointer"
              />
              <span className="text-slate-700 dark:text-slate-200 font-medium">
                Объявления из расписания
              </span>
            </label>
          </div>
        )}

        {/* Quiet inline summary & live pair jump */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2 flex-wrap">
            <span>
              Занятий: <strong className="font-mono-tabular text-slate-800 dark:text-slate-200">{daySchedule.totalLessons}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Занято кабинетов:{' '}
              <strong className="font-mono-tabular text-slate-800 dark:text-slate-200">
                {daySchedule.busyAuditoryCount}/{effectiveAuditories.length}
              </strong>
            </span>
          </div>

          {isViewingToday && activeSlotInfo.state !== 'after' && (
            <button
              type="button"
              onClick={scrollToCurrentSlot}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>
                {activeSlotInfo.state === 'active'
                  ? `Сейчас: ${TIME_SLOTS[activeSlotInfo.slotIndex].label} (ост. ${activeSlotInfo.minutesRemaining} мин)`
                  : `Далее: ${TIME_SLOTS[activeSlotInfo.slotIndex].label} (через ${activeSlotInfo.minutesRemaining} мин)`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* SCHEDULE CONTENT */}
      {viewMode === 'cards' ? (
        <div className="space-y-4">
          {daySchedule.slots.map(({slot, byAuditory, totalLessons}) => {
            const isCurrent = isViewingToday && activeSlotInfo.slotIndex === slot.index;
            const roomsToRender = showAllAuditories
              ? effectiveAuditories
              : effectiveAuditories.filter((aud) => byAuditory[aud].length > 0);

            return (
              <section
                key={slot.label}
                id={`timeslot-${slot.index}`}
                className={`rounded-2xl border transition-colors ${
                  isCurrent
                    ? 'bg-blue-50/50 dark:bg-blue-950/20 border-blue-300 dark:border-blue-700/80'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                }`}
              >
                {/* Time slot header */}
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`font-mono-tabular text-sm sm:text-base font-bold ${
                        isCurrent
                          ? 'text-blue-700 dark:text-blue-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {slot.label}
                    </span>
                    {isCurrent && (
                      <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                        · {activeSlotInfo.state === 'active' ? 'Идёт сейчас' : 'Следующая пара'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                      {totalLessons > 0 ? `${totalLessons} пар.` : 'Свободно'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenNewAnnouncement(
                          effectiveAuditories[0] || IPE_AUDITORIES[0],
                          slot.start,
                          slot.end
                        )
                      }
                      aria-label={`Добавить объявление на ${slot.label}`}
                      title="Добавить локальное объявление"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Classroom items inside this slot */}
                {roomsToRender.length === 0 ? (
                  <div className="px-4 py-4 text-sm text-slate-400 dark:text-slate-500">
                    Занятий нет
                  </div>
                ) : (
                  <div className="p-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {roomsToRender.map((aud) => {
                      const items = byAuditory[aud];
                      if (items.length === 0) {
                        return (
                          <div
                            key={aud}
                            className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 px-3.5 py-3 flex items-center justify-between gap-2"
                          >
                            <div>
                              <div className="font-mono-tabular text-xs font-semibold text-slate-500 dark:text-slate-400">
                                {aud}
                              </div>
                              <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                Кабинет свободен
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onOpenNewAnnouncement(aud, slot.start, slot.end)}
                              aria-label={`Добавить объявление для ${aud}`}
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      }

                      return items.map((lesson) => {
                        const typeMeta = getLessonTypeMeta(
                          lesson.type,
                          lesson.isAnnouncement,
                          lesson.annSource
                        );
                        return (
                          <button
                            key={lesson.id}
                            type="button"
                            onClick={() => setActiveLesson(lesson)}
                            className={`text-left w-full rounded-xl border p-3.5 transition-all hover:border-blue-300 dark:hover:border-blue-700 active:scale-[0.99] cursor-pointer ${typeMeta.surfaceTint}`}
                          >
                            {/* Quiet 1-line kicker: Room + Lesson type + Weeks */}
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                                {aud}
                              </span>
                              <div className="flex items-center gap-1.5 min-w-0 truncate">
                                <span className={`font-semibold ${typeMeta.accentText}`}>
                                  {typeMeta.label}
                                </span>
                                {lesson.weeks.length > 0 && (
                                  <>
                                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                                    <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                                      нед. {lesson.weeks.join(',')}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>

                            {/* Subject title */}
                            <div className="mt-1.5 text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                              {lesson.subject || 'Занятие'}
                            </div>

                            {/* Teacher + Groups clean metadata */}
                            <div className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 space-y-0.5">
                              {lesson.teacher && <div className="truncate">{lesson.teacher}</div>}
                              {lesson.groups.length > 0 && (
                                <div className="font-mono-tabular text-slate-500 dark:text-slate-400 truncate">
                                  Гр. {lesson.groups.join(', ')}
                                </div>
                              )}
                              {lesson.note && (
                                <div className="text-amber-700 dark:text-amber-400 line-clamp-2 pt-0.5">
                                  {lesson.note}
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      });
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        /* DESKTOP / TABLET MATRIX GRID VIEW */
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/60">
                  <th className="sticky left-0 z-20 bg-slate-50 dark:bg-slate-950 px-3.5 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 w-[112px] border-r border-slate-200 dark:border-slate-800">
                    Время
                  </th>
                  {effectiveAuditories.map((aud) => (
                    <th
                      key={aud}
                      className="px-3 py-3 text-xs font-mono-tabular font-bold text-slate-800 dark:text-slate-200 min-w-[156px] border-r last:border-r-0 border-slate-200/70 dark:border-slate-800/70"
                    >
                      {aud}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {daySchedule.slots.map(({slot, byAuditory}) => {
                  const isCurrent = isViewingToday && activeSlotInfo.slotIndex === slot.index;
                  return (
                    <tr
                      key={slot.label}
                      id={`timeslot-${slot.index}`}
                      className={
                        isCurrent
                          ? 'bg-blue-50/50 dark:bg-blue-950/20'
                          : 'hover:bg-slate-50/40 dark:hover:bg-slate-800/20'
                      }
                    >
                      <td
                        className={`sticky left-0 z-10 px-3.5 py-3 align-top font-mono-tabular text-xs font-bold border-r border-slate-200 dark:border-slate-800 ${
                          isCurrent
                            ? 'bg-blue-50 dark:bg-slate-900 text-blue-700 dark:text-blue-400'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div>{slot.start}</div>
                        <div className="text-slate-400 dark:text-slate-500 font-normal">
                          {slot.end}
                        </div>
                      </td>

                      {effectiveAuditories.map((aud) => {
                        const items = byAuditory[aud];
                        return (
                          <td
                            key={aud}
                            className="p-2 align-top border-r last:border-r-0 border-slate-100 dark:border-slate-800/70"
                          >
                            {items.length === 0 ? (
                              <button
                                type="button"
                                onClick={() => onOpenNewAnnouncement(aud, slot.start, slot.end)}
                                title={`Добавить объявление в ${aud}`}
                                className="w-full min-h-[48px] rounded-lg flex items-center justify-center text-slate-300 dark:text-slate-700 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group"
                              >
                                <Plus className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </button>
                            ) : (
                              <div className="space-y-1.5">
                                {items.map((lesson) => {
                                  const typeMeta = getLessonTypeMeta(
                                    lesson.type,
                                    lesson.isAnnouncement,
                                    lesson.annSource
                                  );
                                  return (
                                    <button
                                      key={lesson.id}
                                      type="button"
                                      onClick={() => setActiveLesson(lesson)}
                                      className={`w-full text-left rounded-lg border p-2.5 text-xs transition-colors hover:border-blue-400 dark:hover:border-blue-600 cursor-pointer ${typeMeta.surfaceTint}`}
                                    >
                                      <div className="flex items-center justify-between gap-1">
                                        <span className={`font-semibold ${typeMeta.accentText}`}>
                                          {typeMeta.label}
                                        </span>
                                        {lesson.weeks.length > 0 && (
                                          <span className="font-mono-tabular text-[11px] text-slate-400 dark:text-slate-500">
                                            н.{lesson.weeks.join(',')}
                                          </span>
                                        )}
                                      </div>
                                      <div className="mt-1 font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                                        {lesson.subject}
                                      </div>
                                      {lesson.teacher && (
                                        <div className="mt-0.5 text-slate-600 dark:text-slate-400 truncate">
                                          {lesson.teacher}
                                        </div>
                                      )}
                                      {lesson.groups.length > 0 && (
                                        <div className="mt-0.5 font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                          {lesson.groups.join(', ')}
                                        </div>
                                      )}
                                      {lesson.note && (
                                        <div className="mt-1 text-[11px] text-amber-700 dark:text-amber-400 line-clamp-2">
                                          {lesson.note}
                                        </div>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <LessonDetailSheet
        lesson={activeLesson}
        onClose={() => setActiveLesson(null)}
        onEditAnnouncement={onEditAnnouncement}
      />
    </div>
  );
};
