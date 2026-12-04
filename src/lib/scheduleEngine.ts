import type {
  DisplayLesson,
  NormalizedLesson,
  RawAnnouncement,
  RawLesson,
  RawSchedulesPayload,
  TeacherInfo,
} from '../types/schedule';

export const REPO_BASE_URL = 'https://bzrkr.github.io/raspisanieoffline';

export const DAY_NAMES = [
  'Воскресенье',
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
] as const;

export const SHORT_DAY_NAMES = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] as const;

export const SHORT_MONTH_NAMES = [
  'янв',
  'фев',
  'мар',
  'апр',
  'май',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
] as const;

export const IPE_AUDITORIES = [
  '502-2 к.',
  '601-2 к.',
  '603-2 к.',
  '604-2 к.',
  '605-2 к.',
  '607-2 к.',
  '611-2 к.',
  '613-2 к.',
  '615-2 к.',
] as const;

export const ADDITIONAL_AUDITORIES = ['602-2 к.'] as const;

export interface TimeSlotDef {
  index: number;
  label: string;
  start: string;
  end: string;
  startMinutes: number;
  endMinutes: number;
}

export const TIME_SLOTS: TimeSlotDef[] = [
  {index: 0, label: '08:30—09:55', start: '08:30', end: '09:55', startMinutes: 510, endMinutes: 595},
  {index: 1, label: '10:05—11:30', start: '10:05', end: '11:30', startMinutes: 605, endMinutes: 690},
  {index: 2, label: '12:00—13:25', start: '12:00', end: '13:25', startMinutes: 720, endMinutes: 805},
  {index: 3, label: '13:35—15:00', start: '13:35', end: '15:00', startMinutes: 815, endMinutes: 900},
  {index: 4, label: '15:30—16:55', start: '15:30', end: '16:55', startMinutes: 930, endMinutes: 1015},
  {index: 5, label: '17:05—18:30', start: '17:05', end: '18:30', startMinutes: 1025, endMinutes: 1110},
  {index: 6, label: '19:00—20:25', start: '19:00', end: '20:25', startMinutes: 1140, endMinutes: 1225},
  {index: 7, label: '20:35—22:00', start: '20:35', end: '22:00', startMinutes: 1235, endMinutes: 1320},
];

export function convertToMinutes(timeStr: string | undefined | null): number {
  if (!timeStr) return -1;
  const parts = timeStr.trim().split(':');
  if (parts.length < 2) return -1;
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return -1;
  return hours * 60 + minutes;
}

export function isTimeInSlot(
  lessonStart: string,
  lessonEnd: string,
  slot: TimeSlotDef
): boolean {
  const startMin = convertToMinutes(lessonStart);
  const endMin = convertToMinutes(lessonEnd || lessonStart);
  if (startMin < 0 || endMin < 0) return false;
  return startMin < slot.endMinutes && endMin > slot.startMinutes;
}

/**
 * Exact 4-week academic cycle calculation from bzrkr/raspisanieoffline:
 * Week 1 is the Monday-starting week that contains September 1st of the academic year.
 */
export function calculateWeekNumber(selectedDate: Date): number {
  const getMonday = (date: Date) => {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    return d;
  };

  const year =
    selectedDate.getMonth() >= 8
      ? selectedDate.getFullYear()
      : selectedDate.getFullYear() - 1;
  const academicStart = new Date(year, 8, 1);

  const academicStartMonday = getMonday(academicStart);
  const selectedMonday = getMonday(selectedDate);

  const diffMs = selectedMonday.getTime() - academicStartMonday.getTime();
  const diffWeeks = Math.round(diffMs / (1000 * 60 * 60 * 24 * 7));
  return ((diffWeeks % 4) + 4) % 4 + 1;
}

export function parseDdmmyyyy(dateStr: string | null | undefined): Date | null {
  if (!dateStr) return null;
  const parts = dateStr.trim().split('.');
  if (parts.length !== 3) return null;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const year = parseInt(parts[2], 10);
  if (Number.isNaN(day) || Number.isNaN(month) || Number.isNaN(year)) return null;
  return new Date(year, month, day);
}

export function dateToIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isoToDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function isoToDdmmyyyy(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return '';
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export function ddmmyyyyToIso(ddmmy: string | null | undefined): string {
  if (!ddmmy) return '';
  const parts = ddmmy.trim().split('.');
  if (parts.length !== 3) return '';
  return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function generateAnnouncementId(): string {
  return `ann_${Date.now().toString(36)}_${Math.floor(Math.random() * 100000).toString(36)}`;
}

export function lessonSignature(item: {
  startTime?: string;
  endTime?: string;
  subject?: string;
  teacher?: string;
  dateLesson?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  groups?: string[];
  auditory?: string;
  note?: string | null;
}): string {
  const groups = (item.groups || []).slice().sort().join(',');
  return [
    item.auditory || '',
    item.startTime || '',
    item.endTime || '',
    item.subject || '',
    item.teacher || '',
    item.dateLesson || '',
    item.startDate || '',
    item.endDate || '',
    groups,
    item.note || '',
  ].join('||');
}

export function normalizePayload(payload: RawSchedulesPayload): {
  teachers: TeacherInfo[];
  lessons: NormalizedLesson[];
  allAuditories: string[];
  allGroups: string[];
} {
  const teachers = (payload.teachers || []).map((t) => ({
    id: t.id,
    urlId: t.urlId,
    fio: t.fio,
    firstName: t.firstName,
    lastName: t.lastName,
    middleName: t.middleName,
    academicDepartment: t.academicDepartment,
    degree: t.degree,
    rank: t.rank,
  }));

  const lessons: NormalizedLesson[] = [];
  const audSet = new Set<string>();
  const groupSet = new Set<string>();
  let seq = 0;

  const teacherSchedules = payload.teacherSchedules || {};

  for (const teacher of teachers) {
    const ts = teacherSchedules[teacher.urlId];
    if (!ts) continue;

    const pushRaw = (raw: RawLesson, dayName: string | null) => {
      const auditories = Array.isArray(raw.auditories)
        ? raw.auditories.map((a) => (a ?? '').trim()).filter(Boolean)
        : [];
      if (auditories.length === 0) return;

      for (const a of auditories) audSet.add(a);

      const groups = Array.isArray(raw.studentGroups)
        ? raw.studentGroups.map((g) => g?.name).filter((n): n is string => Boolean(n))
        : [];
      for (const g of groups) groupSet.add(g);

      const weeks = Array.isArray(raw.weekNumber)
        ? raw.weekNumber.map((w) => Number(w)).filter((w) => Number.isInteger(w))
        : [];

      const isAnnouncement =
        Boolean(raw.announcement) ||
        (raw.subject == null &&
          raw.subjectFullName == null &&
          Boolean(raw.note && String(raw.note).trim()));

      const subject = isAnnouncement
        ? 'ОБЪЯВЛЕНИЕ'
        : raw.subject && raw.subject.trim()
          ? raw.subject.trim()
          : '';

      lessons.push({
        id: `l_${seq++}`,
        dayName,
        auditories,
        subject,
        subjectFullName: raw.subjectFullName || null,
        type: raw.lessonTypeAbbrev || null,
        note: raw.note || null,
        startDate: raw.startLessonDate || null,
        endDate: raw.endLessonDate || null,
        dateLesson: raw.dateLesson || null,
        startTime: raw.startLessonTime || '',
        endTime: raw.endLessonTime || raw.startLessonTime || '',
        weeks,
        teacher: teacher.fio || '',
        teacherUrlId: teacher.urlId || null,
        groups,
        isAnnouncement,
        annSource: isAnnouncement ? 'schedule' : null,
      });
    };

    for (const scheduleKey of ['schedules', 'previousSchedules'] as const) {
      const byDay = ts[scheduleKey];
      if (!byDay) continue;
      for (const dayName of Object.keys(byDay)) {
        const list = byDay[dayName];
        if (!Array.isArray(list)) continue;
        for (const item of list) {
          pushRaw(item, dayName);
        }
      }
    }

    if (Array.isArray(ts.exams)) {
      for (const exam of ts.exams) {
        pushRaw(exam, null);
      }
    }
  }

  const allAuditories = Array.from(audSet).sort((a, b) => a.localeCompare(b, 'ru', {numeric: true}));
  const allGroups = Array.from(groupSet).sort((a, b) => a.localeCompare(b, 'ru', {numeric: true}));

  return {teachers, lessons, allAuditories, allGroups};
}

export interface SlotSchedule {
  slot: TimeSlotDef;
  byAuditory: Record<string, DisplayLesson[]>;
  totalLessons: number;
}

export function buildDaySchedule(params: {
  lessons: NormalizedLesson[];
  announcements: RawAnnouncement[];
  teachers: TeacherInfo[];
  auditories: string[];
  date: Date;
  showScheduleAnnouncements: boolean;
}): {
  weekNumber: number;
  dayName: string;
  slots: SlotSchedule[];
  totalLessons: number;
  busyAuditoryCount: number;
} {
  const {lessons, announcements, teachers, auditories, date, showScheduleAnnouncements} = params;
  const normalizedDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayName = DAY_NAMES[normalizedDate.getDay()];
  const weekNumber = calculateWeekNumber(normalizedDate);

  const audSet = new Set(auditories.map((a) => a.trim()));
  const teacherLookup = new Map<string, string>();
  for (const t of teachers) {
    if (t.fio) teacherLookup.set(t.fio.trim().toLowerCase(), t.urlId);
  }

  const slots: SlotSchedule[] = TIME_SLOTS.map((slot) => {
    const byAuditory: Record<string, DisplayLesson[]> = {};
    for (const aud of auditories) {
      byAuditory[aud] = [];
    }
    return {slot, byAuditory, totalLessons: 0};
  });

  const seenPerSlot = TIME_SLOTS.map(() => new Set<string>());

  const matchesDate = (
    startDateStr: string | null | undefined,
    endDateStr: string | null | undefined,
    lessonDateStr: string | null | undefined
  ) => {
    const startDate = parseDdmmyyyy(startDateStr);
    const endDate = parseDdmmyyyy(endDateStr);
    const lessonDate = parseDdmmyyyy(lessonDateStr);

    if (startDate && endDate) {
      if (startDate <= normalizedDate && normalizedDate <= endDate) return true;
    }
    if (lessonDate && isSameDay(normalizedDate, lessonDate)) return true;
    if (startDate && !endDate && isSameDay(normalizedDate, startDate)) return true;
    return false;
  };

  // 1. Lessons from schedules.json
  for (const lesson of lessons) {
    if (lesson.dayName !== null && lesson.dayName !== dayName) continue;
    if (!showScheduleAnnouncements && lesson.isAnnouncement) continue;

    const weekMatch = lesson.isAnnouncement || lesson.weeks.includes(weekNumber) || (lesson.dayName === null && lesson.weeks.length === 0);
    if (!weekMatch) continue;

    const matchingAuds = lesson.auditories.filter((a) => audSet.has(a));
    if (matchingAuds.length === 0) continue;

    if (!matchesDate(lesson.startDate, lesson.endDate, lesson.dateLesson)) continue;

    for (const slotDef of TIME_SLOTS) {
      if (!isTimeInSlot(lesson.startTime, lesson.endTime, slotDef)) continue;

      for (const aud of matchingAuds) {
        const displayItem: DisplayLesson = {
          id: `${lesson.id}_${aud}_${slotDef.index}`,
          auditory: aud,
          subject: lesson.subject,
          subjectFullName: lesson.subjectFullName,
          type: lesson.type,
          note: lesson.note,
          startDate: lesson.startDate,
          endDate: lesson.endDate,
          dateLesson: lesson.dateLesson,
          startTime: lesson.startTime,
          endTime: lesson.endTime,
          weeks: lesson.weeks,
          teacher: lesson.teacher,
          teacherUrlId: lesson.teacherUrlId,
          groups: lesson.groups,
          isAnnouncement: lesson.isAnnouncement,
          annSource: lesson.annSource,
        };
        const sig = lessonSignature(displayItem);
        if (!seenPerSlot[slotDef.index].has(sig)) {
          seenPerSlot[slotDef.index].add(sig);
          slots[slotDef.index].byAuditory[aud].push(displayItem);
        }
      }
    }
  }

  // 2. Manual & repo announcements (announcement.json + local additions)
  for (const ann of announcements) {
    const matchingAuds = (ann.auditories || [])
      .map((a) => (a ?? '').trim())
      .filter((a) => audSet.has(a));
    if (matchingAuds.length === 0) continue;

    if (!matchesDate(ann.startLessonDate, ann.endLessonDate, ann.dateLesson)) continue;

    const teacherName = (ann.teacher || ann.teacherFio || '').trim();
    const matchedUrlId = teacherName
      ? teacherLookup.get(teacherName.toLowerCase()) || null
      : null;
    const groups = (ann.studentGroups || []).map((g) => g?.name).filter(Boolean);

    for (const slotDef of TIME_SLOTS) {
      if (!isTimeInSlot(ann.startLessonTime, ann.endLessonTime || ann.startLessonTime, slotDef)) {
        continue;
      }

      for (const aud of matchingAuds) {
        const displayItem: DisplayLesson = {
          id: `${ann._id}_${aud}_${slotDef.index}`,
          auditory: aud,
          subject: 'ОБЪЯВЛЕНИЕ',
          subjectFullName: null,
          type: ann.lessonTypeAbbrev || null,
          note: ann.note || null,
          startDate: ann.startLessonDate || null,
          endDate: ann.endLessonDate || null,
          dateLesson: ann.dateLesson || null,
          startTime: ann.startLessonTime,
          endTime: ann.endLessonTime || ann.startLessonTime,
          weeks: [],
          teacher: teacherName || '',
          teacherUrlId: matchedUrlId,
          groups,
          isAnnouncement: true,
          annSource: 'manual',
          annId: ann._id,
        };
        const sig = lessonSignature(displayItem);
        if (!seenPerSlot[slotDef.index].has(sig)) {
          seenPerSlot[slotDef.index].add(sig);
          slots[slotDef.index].byAuditory[aud].push(displayItem);
        }
      }
    }
  }

  let totalLessons = 0;
  const busyRooms = new Set<string>();
  for (const slotEntry of slots) {
    let slotCount = 0;
    for (const aud of auditories) {
      const items = slotEntry.byAuditory[aud];
      if (items.length > 0) {
        slotCount += items.length;
        busyRooms.add(aud);
      }
    }
    slotEntry.totalLessons = slotCount;
    totalLessons += slotCount;
  }

  return {
    weekNumber,
    dayName,
    slots,
    totalLessons,
    busyAuditoryCount: busyRooms.size,
  };
}

export function getActiveTimeSlotInfo(now: Date): {
  slotIndex: number;
  state: 'active' | 'upcoming' | 'after';
  minutesRemaining: number;
} {
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  for (let i = 0; i < TIME_SLOTS.length; i++) {
    const slot = TIME_SLOTS[i];
    if (currentMinutes < slot.startMinutes) {
      return {
        slotIndex: i,
        state: 'upcoming',
        minutesRemaining: slot.startMinutes - currentMinutes,
      };
    }
    if (currentMinutes >= slot.startMinutes && currentMinutes <= slot.endMinutes) {
      return {
        slotIndex: i,
        state: 'active',
        minutesRemaining: slot.endMinutes - currentMinutes,
      };
    }
  }

  return {
    slotIndex: TIME_SLOTS.length - 1,
    state: 'after',
    minutesRemaining: 0,
  };
}

export interface SearchResultLesson extends DisplayLesson {
  dayName: string | null;
}

export function searchOfflineLessons(params: {
  lessons: NormalizedLesson[];
  query: string;
  mode: 'all' | 'auditory' | 'teacher' | 'group';
  date: Date;
  onlySelectedDate: boolean;
}): SearchResultLesson[] {
  const q = params.query.trim().toLowerCase();
  if (!q) return [];

  const normalizedDate = new Date(
    params.date.getFullYear(),
    params.date.getMonth(),
    params.date.getDate()
  );
  const dayName = DAY_NAMES[normalizedDate.getDay()];
  const weekNumber = calculateWeekNumber(normalizedDate);

  const results: SearchResultLesson[] = [];
  const seen = new Set<string>();

  for (const lesson of params.lessons) {
    let matchesQuery = false;
    if (params.mode === 'auditory') {
      matchesQuery = lesson.auditories.some((a) => a.toLowerCase().includes(q));
    } else if (params.mode === 'teacher') {
      matchesQuery = lesson.teacher.toLowerCase().includes(q);
    } else if (params.mode === 'group') {
      matchesQuery = lesson.groups.some((g) => g.toLowerCase().includes(q));
    } else {
      matchesQuery =
        lesson.auditories.some((a) => a.toLowerCase().includes(q)) ||
        lesson.teacher.toLowerCase().includes(q) ||
        lesson.subject.toLowerCase().includes(q) ||
        (lesson.subjectFullName?.toLowerCase().includes(q) ?? false) ||
        lesson.groups.some((g) => g.toLowerCase().includes(q));
    }

    if (!matchesQuery) continue;

    if (params.onlySelectedDate) {
      if (lesson.dayName !== null && lesson.dayName !== dayName) continue;
      const weekMatch =
        lesson.isAnnouncement ||
        lesson.weeks.includes(weekNumber) ||
        (lesson.dayName === null && lesson.weeks.length === 0);
      if (!weekMatch) continue;

      const startDate = parseDdmmyyyy(lesson.startDate);
      const endDate = parseDdmmyyyy(lesson.endDate);
      const lessonDate = parseDdmmyyyy(lesson.dateLesson);
      const dateOk =
        (startDate && endDate && startDate <= normalizedDate && normalizedDate <= endDate) ||
        (lessonDate && isSameDay(normalizedDate, lessonDate));
      if (!dateOk) continue;
    }

    const aud = lesson.auditories.join(', ');
    const item: SearchResultLesson = {
      id: lesson.id,
      auditory: aud,
      subject: lesson.subject,
      subjectFullName: lesson.subjectFullName,
      type: lesson.type,
      note: lesson.note,
      startDate: lesson.startDate,
      endDate: lesson.endDate,
      dateLesson: lesson.dateLesson,
      startTime: lesson.startTime,
      endTime: lesson.endTime,
      weeks: lesson.weeks,
      teacher: lesson.teacher,
      teacherUrlId: lesson.teacherUrlId,
      groups: lesson.groups,
      isAnnouncement: lesson.isAnnouncement,
      annSource: lesson.annSource,
      dayName: lesson.dayName,
    };

    const sig = lessonSignature(item) + '||' + (lesson.dayName || '');
    if (!seen.has(sig)) {
      seen.add(sig);
      results.push(item);
      if (results.length >= 120) break;
    }
  }

  return results.sort((a, b) => convertToMinutes(a.startTime) - convertToMinutes(b.startTime));
}

export function getLessonTypeMeta(type: string | null, isAnnouncement: boolean, annSource: 'schedule' | 'manual' | null): {
  label: string;
  accentText: string;
  dotColor: string;
  surfaceTint: string;
} {
  if (isAnnouncement) {
    if (annSource === 'manual') {
      return {
        label: 'Объявление',
        accentText: 'text-amber-700 dark:text-amber-300',
        dotColor: 'bg-amber-500',
        surfaceTint: 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-800/60',
      };
    }
    return {
      label: 'Объявление',
      accentText: 'text-orange-700 dark:text-orange-300',
      dotColor: 'bg-orange-500',
      surfaceTint: 'bg-orange-50/70 dark:bg-orange-950/30 border-orange-200/80 dark:border-orange-800/60',
    };
  }

  switch (type) {
    case 'ЛК':
    case 'УЛк':
      return {
        label: type,
        accentText: 'text-emerald-700 dark:text-emerald-400',
        dotColor: 'bg-emerald-500',
        surfaceTint: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800',
      };
    case 'ПЗ':
    case 'УПз':
      return {
        label: type,
        accentText: 'text-amber-700 dark:text-amber-400',
        dotColor: 'bg-amber-500',
        surfaceTint: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800',
      };
    case 'ЛР':
    case 'УЛР':
      return {
        label: type,
        accentText: 'text-rose-700 dark:text-rose-400',
        dotColor: 'bg-rose-500',
        surfaceTint: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800',
      };
    case 'Экзамен':
    case 'Канд. экзамен':
    case 'Зачет':
      return {
        label: type,
        accentText: 'text-purple-700 dark:text-purple-400',
        dotColor: 'bg-purple-500',
        surfaceTint: 'bg-purple-50/40 dark:bg-purple-950/20 border-purple-200/70 dark:border-purple-800/60',
      };
    case 'Консультация':
      return {
        label: type,
        accentText: 'text-sky-700 dark:text-sky-400',
        dotColor: 'bg-sky-500',
        surfaceTint: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800',
      };
    default:
      return {
        label: type || 'Занятие',
        accentText: 'text-slate-600 dark:text-slate-400',
        dotColor: 'bg-slate-400',
        surfaceTint: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800',
      };
  }
}
