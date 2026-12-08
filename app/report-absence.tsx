import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  SafeAreaView,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { format, parse, isValid } from 'date-fns';
import { useData } from '../src/context/DataContext';
import { useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/context/ThemeContext';
import { Teacher } from '../src/types';
import {
  createAbsenceBoardPost,
  isFutureDateNY,
  normalizeSelectedPeriods,
} from '../src/services/absenceBoardService';
import {
  PeriodSelectorCard,
  PeriodSelectionMode,
} from '../src/components/board/PeriodSelectorCard';
import { CalendarPickerModal } from '../src/components/board/CalendarPickerModal';
import { SnowfallOverlay } from '../src/components/holiday/SnowfallOverlay';
import { ChristmasLightsBar } from '../src/components/holiday/ChristmasLightsBar';
import { HollySprig, SnowCapTrim } from '../src/components/holiday/HolidayDecor';

/**
 * Formats raw numeric/slash date entry into MM/DD/YYYY as the user types.
 */
function formatDateEntry(raw: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    const parsedIso = parse(raw.trim(), 'yyyy-MM-dd', new Date());
    if (isValid(parsedIso)) {
      return format(parsedIso, 'MM/dd/yyyy');
    }
  }

  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/**
 * Strictly parses MM/DD/YYYY into ISO YYYY-MM-DD, returning null if incomplete or invalid calendar date.
 */
function parseStrictInputDate(input: string): string | null {
  const trimmed = input.trim();
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) return null;

  const parsed = parse(trimmed, 'MM/dd/yyyy', new Date());
  if (!isValid(parsed)) return null;

  if (format(parsed, 'MM/dd/yyyy') !== trimmed) return null;

  return format(parsed, 'yyyy-MM-dd');
}

export default function ReportAbsenceScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user } = useAuth();
  const {
    teachers,
    teachersLoading,
    boardPosts,
    isBannedFromBoard,
    refreshBoardPosts,
  } = useData();

  const [teacherSearch, setTeacherSearch] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [dateInput, setDateInput] = useState('');
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [periodMode, setPeriodMode] = useState<PeriodSelectionMode>(null);
  const [selectedPeriods, setSelectedPeriods] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const matchingTeachers = useMemo(() => {
    const q = teacherSearch.toLowerCase().trim();
    if (!q) return teachers;
    return teachers.filter(
      t =>
        t.name.toLowerCase().includes(q) ||
        (Array.isArray(t.aliases) && t.aliases.some(a => a.toLowerCase().includes(q)))
    );
  }, [teachers, teacherSearch]);

  const parsedIsoDate = useMemo(() => parseStrictInputDate(dateInput), [dateInput]);

  const dateValidationMessage = useMemo(() => {
    if (dateInput.length === 0) return null;
    if (dateInput.length < 10) return null;
    if (!parsedIsoDate) return 'Enter a valid date in MM/DD/YYYY format.';
    if (!isFutureDateNY(parsedIsoDate)) {
      return 'You cannot report an absence for today or a past date.';
    }
    return null;
  }, [dateInput, parsedIsoDate]);

  const isDuplicateTeacherDate = useMemo(() => {
    if (!selectedTeacher || !parsedIsoDate) return false;
    const targetLower = selectedTeacher.name.trim().toLowerCase();
    return boardPosts.some(
      post =>
        post.targetDate === parsedIsoDate &&
        (post.teacherId === selectedTeacher.id ||
          post.teacherName.trim().toLowerCase() === targetLower)
    );
  }, [selectedTeacher, parsedIsoDate, boardPosts]);

  const resolvedPeriods = useMemo(() => {
    if (periodMode === 'all') return 'all';
    if (periodMode === 'custom') return normalizeSelectedPeriods(selectedPeriods);
    return '';
  }, [periodMode, selectedPeriods]);

  const canSubmit = Boolean(
    !isBannedFromBoard &&
      selectedTeacher &&
      parsedIsoDate &&
      isFutureDateNY(parsedIsoDate) &&
      !isDuplicateTeacherDate &&
      resolvedPeriods.length > 0 &&
      !isSubmitting
  );

  const handleSelectTeacher = (teacher: Teacher) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedTeacher(teacher);
    setTeacherSearch('');
    setSubmitError(null);
  };

  const handleTogglePeriod = (period: string) => {
    setSelectedPeriods(prev =>
      prev.includes(period) ? prev.filter(p => p !== period) : [...prev, period]
    );
  };

  const handleSelectCalendarDate = (isoDate: string) => {
    try {
      const parsed = parse(isoDate, 'yyyy-MM-dd', new Date());
      if (isValid(parsed)) {
        setDateInput(format(parsed, 'MM/dd/yyyy'));
        setSubmitError(null);
      }
    } catch {
      // ignore
    }
  };

  const handleSubmit = async () => {
    if (!canSubmit || !selectedTeacher || !parsedIsoDate || !user?.id) return;
    setSubmitError(null);
    setIsSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const result = await createAbsenceBoardPost(
        {
          teacherId: selectedTeacher.id,
          teacherName: selectedTeacher.name,
          targetDate: parsedIsoDate,
          periodsImpacted: resolvedPeriods,
        },
        user.id
      );

      if (!result.success) {
        setSubmitError(result.error || 'Could not report absence.');
        setIsSubmitting(false);
        return;
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await refreshBoardPosts();
      router.back();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unexpected error.');
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <SnowfallOverlay density="light" />
      <ChristmasLightsBar compact />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        {/* Top Header (Matches starred-teachers.tsx) */}
        <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
          <View style={[styles.headerRow, !selectedTeacher && { marginBottom: 14 }]}>
            {Platform.OS !== 'ios' && (
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => router.back()}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.7}
              >
                <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            )}
            <View style={[styles.headerTitles, { flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
              <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
                {selectedTeacher ? 'Report Future Absence' : 'Select Teacher'}
              </Text>
              <HollySprig size={20} />
            </View>
          </View>

          {/* Sticky Search Bar when picking a teacher */}
          {!selectedTeacher && (
            <View style={[styles.searchContainer, { backgroundColor: colors.searchBg }]}>
              <Ionicons name="search" size={16} color={colors.textSecondary} style={styles.searchIcon} />
              <TextInput
                style={[styles.searchInput, { color: colors.textPrimary }]}
                placeholder="Search teachers..."
                placeholderTextColor={colors.textMuted}
                value={teacherSearch}
                onChangeText={setTeacherSearch}
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
              />
              {teacherSearch.length > 0 && (
                <TouchableOpacity
                  onPress={() => setTeacherSearch('')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close-circle" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* Body: Full-height teacher directory when !selectedTeacher, or Form when selectedTeacher */}
        {!selectedTeacher ? (
          <ScrollView
            style={[styles.container, { backgroundColor: colors.background }]}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
          >
            {isBannedFromBoard && (
              <View style={[styles.alertCard, { backgroundColor: colors.absentBg, borderColor: colors.absentBorder }]}>
                <Ionicons name="ban" size={18} color={colors.absent} style={{ marginRight: 8 }} />
                <Text style={[styles.alertText, { color: colors.absentText }]}>
                  Your account has been restricted from posting on the Absence Board.
                </Text>
              </View>
            )}

            {teachersLoading && teachers.length === 0 ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                  Loading faculty directory...
                </Text>
              </View>
            ) : matchingTeachers.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="search-outline" size={36} color={colors.textMuted} />
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No teachers found</Text>
                <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                  {teacherSearch ? `No results matching "${teacherSearch}"` : 'No faculty records available'}
                </Text>
              </View>
            ) : (
              <View style={styles.section}>
                <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>
                  ALL FACULTY ({matchingTeachers.length})
                </Text>
                <View style={[styles.cardGroup, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <SnowCapTrim />
                  {matchingTeachers.map((teacher, index) => {
                    const isLast = index === matchingTeachers.length - 1;
                    return (
                      <TouchableOpacity
                        key={teacher.id}
                        style={[
                          styles.teacherRow,
                          !isLast && [styles.rowDivider, { borderBottomColor: colors.border }],
                        ]}
                        onPress={() => handleSelectTeacher(teacher)}
                        activeOpacity={0.7}
                      >
                        <View style={styles.teacherInfo}>
                          <Text style={[styles.teacherName, { color: colors.textPrimary }]}>
                            {teacher.name}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}
          </ScrollView>
        ) : (
          <ScrollView
            style={[styles.container, { backgroundColor: colors.background }]}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {isBannedFromBoard && (
              <View style={[styles.alertCard, { backgroundColor: colors.absentBg, borderColor: colors.absentBorder }]}>
                <Ionicons name="ban" size={18} color={colors.absent} style={{ marginRight: 8 }} />
                <Text style={[styles.alertText, { color: colors.absentText }]}>
                  Your account has been restricted from posting on the Absence Board.
                </Text>
              </View>
            )}

            {submitError && (
              <View style={[styles.alertCard, { backgroundColor: colors.absentBg, borderColor: colors.absentBorder }]}>
                <Ionicons name="alert-circle" size={18} color={colors.absent} style={{ marginRight: 8 }} />
                <Text style={[styles.alertText, { color: colors.absentText }]}>{submitError}</Text>
              </View>
            )}

            {/* 1. Selected Teacher */}
            <View style={styles.section}>
              <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>TEACHER</Text>
              <View style={[styles.cardGroup, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.selectedRow}>
                  <View style={styles.selectedTeacherInfo}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.primary} style={{ marginRight: 10 }} />
                    <Text style={[styles.selectedTeacherName, { color: colors.textPrimary }]}>
                      {selectedTeacher.name}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedTeacher(null);
                      setSubmitError(null);
                    }}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Text style={[styles.changeLink, { color: colors.primary }]}>Change</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* 2. Date of Absence (No suggestions; clickable calendar icon opens picker) */}
            <View style={styles.section}>
              <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>DATE OF ABSENCE</Text>
              <View style={[styles.inputBox, { backgroundColor: colors.searchBg, borderColor: colors.border }]}>
                <TouchableOpacity
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setCalendarVisible(true);
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={styles.calendarIconButton}
                  accessibilityLabel="Open calendar date picker"
                >
                  <Ionicons name="calendar-outline" size={20} color={colors.primary} />
                </TouchableOpacity>
                <TextInput
                  style={[styles.dateInput, { color: colors.textPrimary }]}
                  placeholder="MM/DD/YYYY"
                  placeholderTextColor={colors.textMuted}
                  value={dateInput}
                  onChangeText={text => {
                    setDateInput(formatDateEntry(text));
                    setSubmitError(null);
                  }}
                  keyboardType={Platform.OS === 'web' ? 'default' : 'number-pad'}
                  maxLength={10}
                />
                {dateInput.length > 0 && (
                  <TouchableOpacity onPress={() => setDateInput('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name="close-circle" size={16} color={colors.textMuted} />
                  </TouchableOpacity>
                )}
              </View>

              {dateValidationMessage && (
                <Text style={[styles.validationHint, { color: colors.absent }]}>
                  {dateValidationMessage}
                </Text>
              )}

              {isDuplicateTeacherDate && (
                <Text style={[styles.validationHint, { color: colors.absent }]}>
                  {selectedTeacher.name} already has an absence listed on this date.
                </Text>
              )}
            </View>

            {/* 3. Periods Impacted (Blank by default: All Day or Custom) */}
            <PeriodSelectorCard
              mode={periodMode}
              selectedPeriods={selectedPeriods}
              onSelectMode={mode => {
                setPeriodMode(mode);
                if (mode === 'all') setSelectedPeriods([]);
                setSubmitError(null);
              }}
              onTogglePeriod={handleTogglePeriod}
            />

            {/* Submit Button (Shown only after teacher is chosen; grayed out until valid) */}
            <TouchableOpacity
              style={[
                styles.submitButton,
                {
                  backgroundColor: canSubmit ? colors.primary : colors.surfaceSubtle,
                  borderColor: canSubmit ? colors.primary : colors.border,
                },
              ]}
              onPress={handleSubmit}
              disabled={!canSubmit}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text
                  style={[
                    styles.submitButtonText,
                    { color: canSubmit ? '#FFFFFF' : colors.textMuted },
                  ]}
                >
                  Submit Absence
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        )}
      </KeyboardAvoidingView>

      <CalendarPickerModal
        visible={calendarVisible}
        selectedIsoDate={parsedIsoDate}
        onSelectDate={handleSelectCalendarDate}
        onClose={() => setCalendarVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 24 : 12,
    paddingBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    padding: 6,
    marginRight: 8,
    marginLeft: -6,
    borderRadius: 8,
  },
  headerTitles: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 48,
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  alertText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  section: {
    marginBottom: 20,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginLeft: 2,
  },
  cardGroup: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  teacherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  teacherInfo: {
    flex: 1,
  },
  teacherName: {
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 13,
    marginTop: 10,
  },
  emptyState: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
  },
  selectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  selectedTeacherInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 10,
  },
  selectedTeacherName: {
    fontSize: 16,
    fontWeight: '700',
  },
  changeLink: {
    fontSize: 14,
    fontWeight: '600',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 44,
  },
  calendarIconButton: {
    marginRight: 10,
    padding: 2,
  },
  dateInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    paddingVertical: 0,
  },
  validationHint: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 6,
    marginLeft: 2,
  },
  submitButton: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
