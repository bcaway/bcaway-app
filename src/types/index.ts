export interface SchedulePeriod {
  period: string;
  start: string; // HH:MM:SS
  end: string;   // HH:MM:SS
}

export interface DaySchedule {
  hasSchool: boolean;
  scheduleType: string | null;
  periods: SchedulePeriod[];
}

export interface TeacherAbsence {
  id: string;
  date: string;
  syncedAt: string;
  teacher: string;
  periodsImpacted: string;
}

export type AbsentTeacher = TeacherAbsence;

export interface PeriodWithStatus {
  period: SchedulePeriod;
  isCurrentPeriod: boolean;
  isPast: boolean;
  absentCount?: number;
}
export interface Teacher {
  id: string;
  name: string;
  aliases: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface SyncMetadata {
  id: number;
  docDate: string;
  todayDate: string;
  isUpdatedForToday: boolean;
  lastSyncedAt: string;
  absenceCount: number;
  rawHeaderText: string | null;
  syncStatus: string;
}

export type AbsenceBoardSourceType = 'in_class' | 'schoology' | 'email' | 'other';

export interface AbsenceBoardPost {
  id: string;
  teacherId: string | null;
  teacherName: string;
  targetDate: string; // YYYY-MM-DD
  periodsImpacted: string;
  sourceType: AbsenceBoardSourceType;
  notes?: string | null;
  submittedBy?: string;
  confirmationCount: number;
  reportCount: number;
  status: 'active' | 'official_confirmed' | 'expired' | 'hidden';
  createdAt: string;
  updatedAt: string;
  isConfirmedByMe?: boolean;
}
