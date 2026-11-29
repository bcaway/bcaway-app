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

/**
 * Formats raw numeric/slash date entry into MM/DD/YYYY as the user types.
 */
function formatDateEntry(raw: string): string {
  // Allow pasted YYYY-MM-DD directly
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

  // Reject rollover dates like 02/30/2026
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
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        {/* Top Header */}
        <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
          <View style={styles.headerRow}>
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
            <View style={styles.headerTitles}>
              <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
                Report Future Absence
              </Text>
            </View>
          </View>
        </View>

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

          {/* 1. Teacher Selection */}
          <View style={styles.section}>
            <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>TEACHER</Text>

            {selectedTeacher ? (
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
            ) : (
              <View>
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

                <View style={[styles.cardGroup, { backgroundColor: colors.card, borderColor: colors.border, marginTop: 10 }]}>
                  {teachersLoading && teachers.length === 0 ? (
                    <View style={styles.emptyTeacherRow}>
                      <ActivityIndicator size="small" color={colors.primary} />
                    </View>
                  ) : matchingTeachers.length === 0 ? (
                    <View style={styles.emptyTeacherRow}>
                      <Text style={[styles.emptyTeacherText, { color: colors.textSecondary }]}>
                        No teachers matching "{teacherSearch}"
                      </Text>
                    </View>
                  ) : (
                    <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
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
                            <Text style={[styles.teacherName, { color: colors.textPrimary }]}>
                              {teacher.name}
                            </Text>
                            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  )}
                </View>
              </View>
            )}
          </View>

          {/* 2. Date Input (Shown after selecting a teacher, or inline; no suggestions) */}
          {selectedTeacher && (
            <>
              <View style={styles.section}>
                <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>DATE OF ABSENCE</Text>
                <View style={[styles.inputBox, { backgroundColor: colors.searchBg, borderColor: colors.border }]}>
                  <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} style={{ marginRight: 10 }} />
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
            </>
          )}

          {/* Submit Button (Grayed out until all fields completed) */}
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
      </KeyboardAvoidingView>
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
    paddingBottom: 14,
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
  cardGroup: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  teacherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  teacherName: {
    fontSize: 15,
    fontWeight: '600',
  },
  emptyTeacherRow: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTeacherText: {
    fontSize: 13,
  },
  selectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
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
