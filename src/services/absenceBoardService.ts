import { supabase } from './supabase';
import { AbsenceBoardPost, BoardReportType } from '../types';

interface BoardPostRow {
  id: string;
  teacher_id: string | null;
  teacher_name: string;
  target_date: string;
  periods_impacted: string;
  status: 'active' | 'official_confirmed' | 'expired' | 'hidden';
  created_at: string;
  updated_at: string;
}

/**
 * Returns today's date in America/New_York formatted as YYYY-MM-DD.
 */
export function getTodayDateStringNY(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/New_York',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

/**
 * Checks if a YYYY-MM-DD date string is strictly in the future (after today in New York).
 */
export function isFutureDateNY(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  return dateStr > getTodayDateStringNY();
}

/**
 * Normalizes a list of selected period tokens (e.g. ['IGS', '1', '3']) into canonical format.
 */
export function normalizeSelectedPeriods(selected: string[]): string {
  const lowered = new Set(selected.map(s => s.trim().toLowerCase()).filter(Boolean));
  if (lowered.size === 0) return '';
  if (lowered.size >= 10) return 'all';

  const ordered: string[] = [];
  if (lowered.has('igs')) ordered.push('igs');
  for (let i = 1; i <= 9; i++) {
    if (lowered.has(String(i))) ordered.push(String(i));
  }
  return ordered.join(', ');
}

/**
 * Checks whether the current user is banned from posting or reporting on the Absence Board.
 */
export async function checkUserBanned(userId?: string): Promise<boolean> {
  if (!userId) return false;
  try {
    const { data, error } = await supabase
      .from('banned_users')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      console.warn('[AbsenceBoardService] Ban check warning:', error.message);
      return false;
    }
    return Boolean(data);
  } catch {
    return false;
  }
}

/**
 * Fetches active Absence Board posts strictly for future dates (> today in New York).
 * Deliberately excludes submitted_by to maintain full submitter privacy for users.
 */
export async function getAbsenceBoardPosts(): Promise<AbsenceBoardPost[]> {
  try {
    const today = getTodayDateStringNY();

    const { data, error } = await supabase
      .from('absence_board_posts')
      .select('id, teacher_id, teacher_name, target_date, periods_impacted, status, created_at, updated_at')
      .eq('status', 'active')
      .gt('target_date', today)
      .order('target_date', { ascending: true })
      .order('teacher_name', { ascending: true });

    if (error) {
      console.error('[AbsenceBoardService] Error fetching board posts:', error);
      throw error;
    }

    if (!data || data.length === 0) {
      return [];
    }

    return (data as BoardPostRow[]).map(row => ({
      id: row.id,
      teacherId: row.teacher_id,
      teacherName: row.teacher_name,
      targetDate: row.target_date,
      periodsImpacted: row.periods_impacted,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  } catch (err) {
    console.error('[AbsenceBoardService] Failed to load absence board posts:', err);
    return [];
  }
}

/**
 * Creates a new future absence board post.
 * Enforces future-only dates and 1 entry per teacher per date.
 */
export async function createAbsenceBoardPost(
  payload: {
    teacherId: string;
    teacherName: string;
    targetDate: string;
    periodsImpacted: string;
  },
  userId: string
): Promise<{ success: boolean; post?: AbsenceBoardPost; error?: string }> {
  try {
    if (!userId) {
      return { success: false, error: 'You must be signed in to report an absence.' };
    }

    const cleanTeacher = payload.teacherName.trim();
    if (!cleanTeacher || !payload.teacherId) {
      return { success: false, error: 'Please select a teacher from the directory.' };
    }

    if (!isFutureDateNY(payload.targetDate)) {
      return { success: false, error: 'You cannot report an absence for today or a past date.' };
    }

    const cleanPeriods = payload.periodsImpacted.trim();
    if (!cleanPeriods) {
      return { success: false, error: 'Please select periods impacted.' };
    }

    // Check if user is banned
    const banned = await checkUserBanned(userId);
    if (banned) {
      return {
        success: false,
        error: 'Your account has been restricted from posting on the Absence Board.',
      };
    }

    // Pre-check if teacher already exists on that date
    const { data: existingRows } = await supabase
      .from('absence_board_posts')
      .select('id, teacher_name')
      .eq('target_date', payload.targetDate)
      .eq('status', 'active')
      .ilike('teacher_name', cleanTeacher);

    if (existingRows && existingRows.length > 0) {
      return {
        success: false,
        error: `${cleanTeacher} is already listed on the Absence Board for that date.`,
      };
    }

    const insertData = {
      teacher_id: payload.teacherId,
      teacher_name: cleanTeacher,
      target_date: payload.targetDate,
      periods_impacted: cleanPeriods,
      submitted_by: userId,
      status: 'active',
    };

    const { data, error } = await supabase
      .from('absence_board_posts')
      .insert(insertData)
      .select('id, teacher_id, teacher_name, target_date, periods_impacted, status, created_at, updated_at')
      .single();

    if (error) {
      console.error('[AbsenceBoardService] Error creating board post:', error);
      if (error.code === '23505') {
        return {
          success: false,
          error: `${cleanTeacher} is already listed on the Absence Board for that date.`,
        };
      }
      if (error.code === '42501') {
        return {
          success: false,
          error: 'You are not permitted to submit to the Absence Board.',
        };
      }
      return { success: false, error: error.message };
    }

    const newPost: AbsenceBoardPost = {
      id: data.id,
      teacherId: data.teacher_id,
      teacherName: data.teacher_name,
      targetDate: data.target_date,
      periodsImpacted: data.periods_impacted,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };

    return { success: true, post: newPost };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: msg };
  }
}

/**
 * Submits a report to the admin queue requesting to delete an absence
 * or change the impacted periods.
 */
export async function submitBoardReport(payload: {
  postId: string;
  userId: string;
  reportType: BoardReportType;
  suggestedPeriods?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    if (!payload.userId || !payload.postId) {
      return { success: false, error: 'Missing required report details.' };
    }

    if (payload.reportType === 'change_periods' && !payload.suggestedPeriods?.trim()) {
      return { success: false, error: 'Please select the updated periods.' };
    }

    const banned = await checkUserBanned(payload.userId);
    if (banned) {
      return {
        success: false,
        error: 'Your account has been restricted from submitting reports.',
      };
    }

    const { error } = await supabase.from('absence_board_reports').insert({
      post_id: payload.postId,
      user_id: payload.userId,
      report_type: payload.reportType,
      suggested_periods:
        payload.reportType === 'change_periods' ? payload.suggestedPeriods?.trim() : null,
      status: 'pending',
    });

    if (error) {
      console.error('[AbsenceBoardService] Error filing post report:', error);
      if (error.code === '23505') {
        return {
          success: false,
          error: 'You already have a pending report for this absence.',
        };
      }
      if (error.code === '42501') {
        return {
          success: false,
          error: 'You are not permitted to report absences on the Absence Board.',
        };
      }
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: msg };
  }
}
