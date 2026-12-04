import React, {useEffect, useState} from 'react';
import {Trash2, X} from 'lucide-react';
import type {RawAnnouncement, TeacherInfo} from '../types/schedule';
import {
  dateToIso,
  ddmmyyyyToIso,
  generateAnnouncementId,
  IPE_AUDITORIES,
  isoToDdmmyyyy,
} from '../lib/scheduleEngine';

interface AnnouncementModalProps {
  isOpen: boolean;
  editingAnnouncement: RawAnnouncement | null;
  defaultAuditory: string;
  defaultDate: Date;
  defaultStart: string;
  defaultEnd: string;
  allAuditories: string[];
  teachers: TeacherInfo[];
  allGroups: string[];
  onSave: (announcement: RawAnnouncement, isEdit: boolean) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export const AnnouncementModal: React.FC<AnnouncementModalProps> = ({
  isOpen,
  editingAnnouncement,
  defaultAuditory,
  defaultDate,
  defaultStart,
  defaultEnd,
  allAuditories,
  teachers,
  allGroups,
  onSave,
  onDelete,
  onClose,
}) => {
  const [auditory, setAuditory] = useState(defaultAuditory);
  const [dateIso, setDateIso] = useState(dateToIso(defaultDate));
  const [startTime, setStartTime] = useState(defaultStart);
  const [endTime, setEndTime] = useState(defaultEnd);
  const [group, setGroup] = useState('');
  const [teacher, setTeacher] = useState('');
  const [note, setNote] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setConfirmDelete(false);
    if (editingAnnouncement) {
      setAuditory(editingAnnouncement.auditories?.[0] || defaultAuditory);
      setDateIso(
        ddmmyyyyToIso(editingAnnouncement.startLessonDate || editingAnnouncement.dateLesson) ||
          dateToIso(defaultDate)
      );
      setStartTime(editingAnnouncement.startLessonTime || '08:30');
      setEndTime(editingAnnouncement.endLessonTime || '09:55');
      setGroup(
        (editingAnnouncement.studentGroups || [])
          .map((g) => g.name)
          .filter(Boolean)
          .join(', ')
      );
      setTeacher(editingAnnouncement.teacher || editingAnnouncement.teacherFio || '');
      setNote(editingAnnouncement.note || '');
    } else {
      setAuditory(defaultAuditory || IPE_AUDITORIES[0]);
      setDateIso(dateToIso(defaultDate));
      setStartTime(defaultStart || '08:30');
      setEndTime(defaultEnd || '09:55');
      setGroup('');
      setTeacher('');
      setNote('');
    }
  }, [isOpen, editingAnnouncement, defaultAuditory, defaultDate, defaultStart, defaultEnd]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!auditory.trim() || !dateIso || !startTime) return;

    const ddmmyyyy = isoToDdmmyyyy(dateIso);
    const groupsArr = group
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({name}));

    const item: RawAnnouncement = {
      _id: editingAnnouncement?._id || generateAnnouncementId(),
      announcement: true,
      auditories: [auditory.trim()],
      note: note.trim() || null,
      startLessonTime: startTime,
      endLessonTime: endTime || startTime,
      startLessonDate: ddmmyyyy,
      endLessonDate: ddmmyyyy,
      dateLesson: null,
      lessonTypeAbbrev: null,
      studentGroups: groupsArr,
      teacher: teacher.trim() || null,
      isLocalOnly: true,
    };

    onSave(item, Boolean(editingAnnouncement));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {editingAnnouncement ? 'Редактировать объявление' : 'Новое объявление'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Аудитория
              </span>
              <input
                type="text"
                required
                list="ann-auditories-datalist"
                value={auditory}
                onChange={(e) => setAuditory(e.target.value)}
                placeholder="615-2 к."
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono-tabular focus:outline-none focus:border-blue-600"
              />
              <datalist id="ann-auditories-datalist">
                {Array.from(new Set([...IPE_AUDITORIES, ...allAuditories])).map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Дата
              </span>
              <input
                type="date"
                required
                value={dateIso}
                onChange={(e) => setDateIso(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono-tabular focus:outline-none focus:border-blue-600"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Начало
              </span>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono-tabular focus:outline-none focus:border-blue-600"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Окончание
              </span>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono-tabular focus:outline-none focus:border-blue-600"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Заметка / текст объявления
            </span>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Например: перенос занятия, собрание, распределение..."
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Группа (необязательно)
              </span>
              <input
                type="text"
                list="ann-groups-datalist"
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                placeholder="453501"
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono-tabular focus:outline-none focus:border-blue-600"
              />
              <datalist id="ann-groups-datalist">
                {allGroups.slice(0, 250).map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Преподаватель (необязательно)
              </span>
              <input
                type="text"
                list="ann-teachers-datalist"
                value={teacher}
                onChange={(e) => setTeacher(e.target.value)}
                placeholder="Фамилия И. О."
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
              />
              <datalist id="ann-teachers-datalist">
                {teachers.map((t) => (
                  <option key={t.urlId} value={t.fio} />
                ))}
              </datalist>
            </label>
          </div>

          <div className="pt-2 flex items-center justify-between gap-3">
            {editingAnnouncement ? (
              confirmDelete ? (
                <button
                  type="button"
                  onClick={() => onDelete(editingAnnouncement._id)}
                  className="min-h-[44px] px-3.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition-colors cursor-pointer"
                >
                  Точно удалить?
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[44px] px-3 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Удалить</span>
                </button>
              )
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold transition-colors cursor-pointer"
              >
                {editingAnnouncement ? 'Сохранить' : 'Добавить'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
