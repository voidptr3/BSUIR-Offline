export interface TeacherInfo {
  id?: number;
  urlId: string;
  fio: string;
  firstName?: string;
  lastName?: string;
  middleName?: string;
  academicDepartment?: string[];
  degree?: string;
  rank?: string | null;
}

export interface RawStudentGroup {
  name: string;
}

export interface RawLesson {
  subject?: string | null;
  subjectFullName?: string | null;
  lessonTypeAbbrev?: string | null;
  note?: string | null;
  startLessonDate?: string | null;
  endLessonDate?: string | null;
  dateLesson?: string | null;
  startLessonTime?: string;
  endLessonTime?: string;
  weekNumber?: number[] | null;
  auditories?: string[] | null;
  studentGroups?: RawStudentGroup[] | null;
  announcement?: boolean;
}

export interface RawTeacherSchedule {
  schedules?: Record<string, RawLesson[]>;
  previousSchedules?: Record<string, RawLesson[]>;
  exams?: RawLesson[];
}

export interface RawSchedulesPayload {
  generatedAt?: string;
  teachers: TeacherInfo[];
  teacherSchedules: Record<string, RawTeacherSchedule>;
}

export interface RawAnnouncement {
  _id: string;
  announcement?: boolean;
  auditories: string[];
  note: string | null;
  startLessonTime: string;
  endLessonTime: string;
  startLessonDate: string; // DD.MM.YYYY
  endLessonDate: string; // DD.MM.YYYY
  dateLesson?: string | null;
  lessonTypeAbbrev?: string | null;
  studentGroups?: RawStudentGroup[];
  teacher?: string | null;
  teacherFio?: string | null;
  isLocalOnly?: boolean;
}

export interface RawAnnouncementsPayload {
  announcements: RawAnnouncement[];
}

export interface NormalizedLesson {
  id: string;
  dayName: string | null; // null for exams/date-only entries
  auditories: string[];
  subject: string;
  subjectFullName: string | null;
  type: string | null;
  note: string | null;
  startDate: string | null; // DD.MM.YYYY
  endDate: string | null; // DD.MM.YYYY
  dateLesson: string | null; // DD.MM.YYYY
  startTime: string;
  endTime: string;
  weeks: number[];
  teacher: string;
  teacherUrlId: string | null;
  groups: string[];
  isAnnouncement: boolean;
  annSource: 'schedule' | 'manual' | null;
  annId?: string | null;
}

export interface DisplayLesson {
  id: string;
  auditory: string;
  subject: string;
  subjectFullName: string | null;
  type: string | null;
  note: string | null;
  startDate: string | null;
  endDate: string | null;
  dateLesson: string | null;
  startTime: string;
  endTime: string;
  weeks: number[];
  teacher: string;
  teacherUrlId: string | null;
  groups: string[];
  isAnnouncement: boolean;
  annSource: 'schedule' | 'manual' | null;
  annId?: string | null;
}

export interface OfflineMeta {
  generatedAt: string | null;
  syncedAt: string;
  sourceUrl: string;
  teacherCount: number;
  lessonCount: number;
  auditoryCount: number;
  announcementCount: number;
  payloadSizeBytes?: number;
}

export interface OfflineDataset {
  id: 'main';
  meta: OfflineMeta;
  teachers: TeacherInfo[];
  lessons: NormalizedLesson[];
  allAuditories: string[];
  allGroups: string[];
}

export interface SyncProgress {
  stage: 'idle' | 'downloading' | 'decrypting' | 'indexing' | 'done' | 'error';
  percent: number;
  detail: string;
  loadedBytes?: number;
  totalBytes?: number;
}

export type AppTab = 'schedule' | 'search' | 'announcements' | 'offline';
export type ViewMode = 'cards' | 'grid';
