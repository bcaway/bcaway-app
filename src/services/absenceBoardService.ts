import { supabase } from './supabase';
import { AbsenceBoardPost, AbsenceBoardSourceType } from '../types';
import { format } from 'date-fns';

interface BoardPostRow {
  id: string;
  teacher_id: string | null;
  teacher_name: string;
  target_date: string;
  periods_impacted: string;
  source_type: AbsenceBoardSourceType;
  notes: string | null;
  submitted_by: string;
  confirmation_count: number;
  report_count: number;
  status: 'active' | 'official_confirmed' | 'expired' | 'hidden';
  created_at: string;
  updated_at: string;
}

/**
 * Returns today's date formatted as YYYY-MM-DD
 */
export function getTodayDateString(): string {
  try {
    return format(new Date(), 'yyyy-MM-dd');
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

/**
 * Fetches active or officially confirmed Absence Board posts for today and future dates.
 * Optionally correlates with the current user's confirmations.
 */
export async function getAbsenceBoardPosts(userId?: string): Promise<AbsenceBoardPost[]> {
  try {
    const today = getTodayDateString();

    const { data, error } = await supabase
      .from('absence_board_posts')
      .select('id, teacher_id, teacher_name, target_date, periods_impacted, source_type, notes, submitted_by, confirmation_count, report_count, status, created_at, updated_at')
      .in('status', ['active', 'official_confirmed'])
      .gte('target_date', today)
      .order('target_date', { ascending: true })
      .order('confirmation_count', { ascending: false });

    if (error) {
      console.error('[AbsenceBoardService] Error fetching board posts:', error);
      throw error;
    }

    if (!data || data.length === 0) {
      return [];
    }

    // If logged in, fetch user's confirmations to mark isConfirmedByMe
    let userConfirmedPostIds = new Set<string>();
    if (userId) {
      const { data: userConfirms, error: confError } = await supabase
        .from('absence_board_confirmations')
        .select('post_id')
        .eq('user_id', userId);

      if (!confError && userConfirms) {
        userConfirmedPostIds = new Set(userConfirms.map(c => c.post_id));
      }
    }

    return (data as BoardPostRow[]).map(row => ({
      id: row.id,
      teacherId: row.teacher_id,
      teacherName: row.teacher_name,
      targetDate: row.target_date,
      periodsImpacted: row.periods_impacted,
      sourceType: row.source_type,
      notes: row.notes,
      submittedBy: row.submitted_by,
      confirmationCount: row.confirmation_count,
      reportCount: row.report_count,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      isConfirmedByMe: userConfirmedPostIds.has(row.id),
    }));
  } catch (err) {
    console.error('[AbsenceBoardService] Failed to load absence board posts:', err);
    return [];
  }
}

/**
 * Creates a new crowdsourced absence board post.
 */
export async function createAbsenceBoardPost(
  payload: {
    teacherId?: string | null;
    teacherName: string;
    targetDate: string;
    periodsImpacted: string;
    sourceType: AbsenceBoardSourceType;
    notes?: string;
  },
  userId: string
): Promise<{ success: boolean; post?: AbsenceBoardPost; error?: string }> {
  try {
    if (!userId) {
      return { success: false, error: 'You must be signed in with @bergen.org to report an absence.' };
    }

    if (!payload.teacherName.trim()) {
      return { success: false, error: 'Teacher name is required.' };
    }

    if (!payload.targetDate) {
      return { success: false, error: 'Target date is required.' };
    }

    const insertData = {
      teacher_id: payload.teacherId || null,
      teacher_name: payload.teacherName.trim(),
      target_date: payload.targetDate,
      periods_impacted: payload.periodsImpacted.trim() || 'all',
      source_type: payload.sourceType,
      notes: payload.notes?.trim() || null,
      submitted_by: userId,
      confirmation_count: 1, // Submitter implicitly confirms their own report
      status: 'active',
    };

    const { data, error } = await supabase
      .from('absence_board_posts')
      .insert(insertData)
      .select('id, teacher_id, teacher_name, target_date, periods_impacted, source_type, notes, submitted_by, confirmation_count, report_count, status, created_at, updated_at')
      .single();

    if (error) {
      console.error('[AbsenceBoardService] Error creating board post:', error);
      return { success: false, error: error.message };
    }

    // Also record the submitter's confirmation in absence_board_confirmations
    await supabase.from('absence_board_confirmations').insert({
      post_id: data.id,
      user_id: userId,
    });

    const newPost: AbsenceBoardPost = {
      id: data.id,
      teacherId: data.teacher_id,
      teacherName: data.teacher_name,
      targetDate: data.target_date,
      periodsImpacted: data.periods_impacted,
      sourceType: data.source_type,
      notes: data.notes,
      submittedBy: data.submitted_by,
      confirmationCount: data.confirmation_count,
      reportCount: data.report_count,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      isConfirmedByMe: true,
    };

    return { success: true, post: newPost };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: msg };
  }
}

/**
 * Toggles a user's confirmation on a post.
 */
export async function toggleConfirmation(
  postId: string,
  userId: string,
  currentlyConfirmed: boolean
): Promise<boolean> {
  try {
    if (!userId || !postId) return false;

    if (currentlyConfirmed) {
      const { error } = await supabase
        .from('absence_board_confirmations')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', userId);

      if (error) {
        console.error('[AbsenceBoardService] Error removing confirmation:', error);
        return false;
      }
      return true;
    } else {
      const { error } = await supabase
        .from('absence_board_confirmations')
        .insert({
          post_id: postId,
          user_id: userId,
        });

      if (error) {
        console.error('[AbsenceBoardService] Error adding confirmation:', error);
        return false;
      }
      return true;
    }
  } catch (err) {
    console.error('[AbsenceBoardService] Exception toggling confirmation:', err);
    return false;
  }
}

/**
 * Reports a post for moderation.
 */
export async function reportBoardPost(
  postId: string,
  userId: string,
  reason: string
): Promise<boolean> {
  try {
    if (!userId || !postId) return false;

    const { error } = await supabase
      .from('absence_board_reports')
      .insert({
        post_id: postId,
        user_id: userId,
        reason: reason.trim() || 'Inaccurate or inappropriate report',
      });

    if (error) {
      console.error('[AbsenceBoardService] Error filing post report:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[AbsenceBoardService] Exception reporting post:', err);
    return false;
  }
}

/**
 * Deletes a post created by the user (or admin).
 */
export async function deleteBoardPost(postId: string, userId: string): Promise<boolean> {
  try {
    if (!userId || !postId) return false;

    const { error } = await supabase
      .from('absence_board_posts')
      .delete()
      .eq('id', postId);

    if (error) {
      console.error('[AbsenceBoardService] Error deleting post:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[AbsenceBoardService] Exception deleting post:', err);
    return false;
  }
}
