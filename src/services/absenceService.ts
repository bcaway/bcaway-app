import { supabase } from './supabase';
import { TeacherAbsence, SyncMetadata } from '../types';
import { getAllTeachers, normalizeAbsencesWithTeachers } from './teacherService';

interface SupabaseTeacherAbsenceRow {
  id: string;
  date: string;
  synced_at: string;
  teacher: string;
  periods_impacted: string;
}

/**
 * Expands period strings into a Set of period tokens (e.g. '1-3, 5, igs' -> '1', '2', '3', '5', 'igs').
 */
export function expandPeriods(periodsImpacted?: string): Set<string> {
  const result = new Set<string>();
  if (!periodsImpacted) {
    ['igs', '1', '2', '3', '4', '5', '6', '7', '8', '9'].forEach(p => result.add(p));
    return result;
  }

  const lower = periodsImpacted.trim().toLowerCase();
  if (lower === 'all' || lower === 'all day') {
    ['igs', '1', '2', '3', '4', '5', '6', '7', '8', '9'].forEach(p => result.add(p));
    return result;
  }

  // Strip leading "periods:" or "period:"
  const cleaned = lower.replace(/^periods?:?\s*/i, '');
  const rawTokens = cleaned.split(',').map(s => s.trim()).filter(Boolean);

  for (const token of rawTokens) {
    if (token === 'all' || token === 'all day') {
      ['igs', '1', '2', '3', '4', '5', '6', '7', '8', '9'].forEach(p => result.add(p));
      return result;
    }
    if (token === 'igs') {
      result.add('igs');
      continue;
    }
    // Check range: e.g. "1-3" or "7 - 8"
    const rangeMatch = token.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = parseInt(rangeMatch[1], 10);
      const end = parseInt(rangeMatch[2], 10);
      if (!isNaN(start) && !isNaN(end)) {
        const min = Math.min(start, end);
        const max = Math.max(start, end);
        for (let i = min; i <= max; i++) {
          result.add(String(i));
        }
      }
      continue;
    }
    // Single numerical period or named token
    result.add(token);
    const cleanToken = token.replace(/_+$/, '');
    if (cleanToken) {
      result.add(cleanToken);
    }
  }

  return result;
}

/**
 * Compresses an iterable of period tokens into ranges (e.g. ['1', '2', '3', '4'] -> "1-4").
 */
export function compressPeriodTokens(tokens: Iterable<string>): string {
  const numericPeriods: number[] = [];
  const nonNumericTokens: string[] = [];

  for (const token of tokens) {
    const trimmed = token.trim();
    if (!trimmed) continue;
    if (/^\d+$/.test(trimmed)) {
      numericPeriods.push(parseInt(trimmed, 10));
    } else {
      const cleanToken = trimmed.replace(/_+$/, '');
      const formatted = cleanToken.toUpperCase() === 'IGS' ? 'IGS' : cleanToken;
      if (!nonNumericTokens.includes(formatted)) {
        nonNumericTokens.push(formatted);
      }
    }
  }

  numericPeriods.sort((a, b) => a - b);
  const uniqueNums = Array.from(new Set(numericPeriods));

  const ranges: string[] = [];
  let i = 0;
  while (i < uniqueNums.length) {
    const start = uniqueNums[i];
    let end = start;
    while (i + 1 < uniqueNums.length && uniqueNums[i + 1] === end + 1) {
      end = uniqueNums[i + 1];
      i++;
    }
    if (start === end) {
      ranges.push(String(start));
    } else {
      ranges.push(`${start}-${end}`);
    }
    i++;
  }

  const allParts = [...nonNumericTokens, ...ranges];
  return allParts.join(', ');
}

/**
 * Formats periods impacted for display in the UI.
 * e.g. "All Day" for full days, or "Periods: 1-4"
 */
export function formatPeriodsImpacted(periodsImpacted?: string): string {
  if (!periodsImpacted) return 'All Day';
  const trimmed = periodsImpacted.trim();
  const lower = trimmed.toLowerCase();
  if (lower === 'all' || lower === 'all day') {
    return 'All Day';
  }
  const expanded = expandPeriods(periodsImpacted);
  if (expanded.size >= 10) {
    return 'All Day';
  }
  const compressed = compressPeriodTokens(expanded);
  if (!compressed) {
    return trimmed;
  }
  return `Periods: ${compressed}`;
}

/**
 * Checks whether a teacher's absence includes the specified period.
 * e.g. periodName = '1', 'IGS', 'PSAT_', etc.
 * All-day absences match every period of the day.
 */
export function isTeacherAbsentInPeriod(periodsImpacted: string, periodName: string): boolean {
  if (!periodName) return false;
  if (!periodsImpacted) return true;
  const lower = periodsImpacted.trim().toLowerCase();
  if (lower === 'all' || lower === 'all day') {
    return true;
  }
  const expanded = expandPeriods(periodsImpacted);
  if (expanded.size >= 10) {
    return true;
  }
  const p = periodName.trim().toLowerCase();
  return expanded.has(p) || expanded.has(p.replace(/_+$/, ''));
}

/**
 * Filters a list of absences to only those that impact the given period.
 */
export function getAbsentTeachersForPeriod(
  absences: TeacherAbsence[],
  periodName: string
): TeacherAbsence[] {
  return absences.filter(absence => isTeacherAbsentInPeriod(absence.periodsImpacted, periodName));
}

let cachedAbsences: { data: TeacherAbsence[]; timestamp: number } | null = null;
const CACHE_TTL_MS = 60 * 1000; // 1 minute

/**
 * Queries teacher absences directly from the Supabase `teacher_absences` table.
 * Rows in this table are guaranteed to be for today (maintained by backend sync).
 * Ordered by teacher ascending. Uses in-memory cache with 1-minute TTL.
 */
export async function getTeacherAbsences(forceRefresh: boolean = false): Promise<TeacherAbsence[]> {
  if (!forceRefresh && cachedAbsences && Date.now() - cachedAbsences.timestamp < CACHE_TTL_MS) {
    return cachedAbsences.data;
  }

  const { data, error } = await supabase
    .from('teacher_absences')
    .select('id, date, synced_at, teacher, periods_impacted')
    .order('teacher', { ascending: true });

  if (error) {
    console.error('Error fetching teacher absences from Supabase:', error);
    if (cachedAbsences) return cachedAbsences.data;
    throw error;
  }
  const rawAbsences = (!data || data.length === 0)
    ? []
    : (data as SupabaseTeacherAbsenceRow[]).map(row => ({
        id: row.id,
        date: row.date,
        syncedAt: row.synced_at,
        teacher: row.teacher,
        periodsImpacted: row.periods_impacted,
      }));

  try {
    const teachers = await getAllTeachers();
    const normalized = normalizeAbsencesWithTeachers(rawAbsences, teachers);
    cachedAbsences = { data: normalized, timestamp: Date.now() };
    return normalized;
  } catch (err) {
    console.warn('[AbsenceService] Could not normalize with teachers:', err);
    cachedAbsences = { data: rawAbsences, timestamp: Date.now() };
    return rawAbsences;
  }
}

/**
 * Queries the latest doc synchronization metadata.
 */
export async function getSyncMetadata(): Promise<SyncMetadata | null> {
  try {
    const { data, error } = await supabase
      .from('sync_metadata')
      .select('id, doc_date, today_date, is_updated_for_today, last_synced_at, absence_count, raw_header_text, sync_status')
      .eq('id', 1)
      .maybeSingle();

    if (error) {
      console.warn('[AbsenceService] Error fetching sync_metadata:', error);
      return null;
    }

    if (!data) return null;

    return {
      id: data.id,
      docDate: data.doc_date,
      todayDate: data.today_date,
      isUpdatedForToday: Boolean(data.is_updated_for_today),
      lastSyncedAt: data.last_synced_at,
      absenceCount: data.absence_count ?? 0,
      rawHeaderText: data.raw_header_text,
      syncStatus: data.sync_status || 'ok',
    };
  } catch (err) {
    console.warn('[AbsenceService] Exception fetching sync_metadata:', err);
    return null;
  }
}

/**
 * Clears the in-memory absence cache (e.g. on logout).
 */
export function clearAbsenceCache(): void {
  cachedAbsences = null;
}
