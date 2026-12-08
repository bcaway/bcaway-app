import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { format, parseISO } from 'date-fns';
import { useData } from '../src/context/DataContext';
import { useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/context/ThemeContext';
import { BoardReportType } from '../src/types';
import { formatPeriodsImpacted } from '../src/services/absenceService';
import { normalizeSelectedPeriods, submitBoardReport } from '../src/services/absenceBoardService';
import {
  PeriodSelectorCard,
  PeriodSelectionMode,
} from '../src/components/board/PeriodSelectorCard';
import { SnowfallOverlay } from '../src/components/holiday/SnowfallOverlay';
import { ChristmasLightsBar } from '../src/components/holiday/ChristmasLightsBar';
import { HollySprig, SnowCapTrim } from '../src/components/holiday/HolidayDecor';

export default function ReportBoardPostScreen() {
  const router = useRouter();
  const { postId } = useLocalSearchParams<{ postId: string }>();
  const resolvedPostId = Array.isArray(postId) ? postId[0] : postId || '';

  const { colors } = useTheme();
  const { user } = useAuth();
  const { boardPosts } = useData();

  const post = useMemo(
    () => boardPosts.find(p => p.id === resolvedPostId) || null,
    [boardPosts, resolvedPostId]
  );

  const [reportType, setReportType] = useState<BoardReportType | null>(null);
  const [periodMode, setPeriodMode] = useState<PeriodSelectionMode>(null);
  const [selectedPeriods, setSelectedPeriods] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const suggestedPeriods = useMemo(() => {
    if (periodMode === 'all') return 'all';
    if (periodMode === 'custom') return normalizeSelectedPeriods(selectedPeriods);
    return '';
  }, [periodMode, selectedPeriods]);

  const canSubmit = Boolean(
    post &&
      user?.id &&
      !isSubmitting &&
      (reportType === 'delete' ||
        (reportType === 'change_periods' && suggestedPeriods.length > 0))
  );

  const handleTogglePeriod = (period: string) => {
    setSelectedPeriods(prev =>
      prev.includes(period) ? prev.filter(p => p !== period) : [...prev, period]
    );
  };

  const handleSubmit = async () => {
    if (!canSubmit || !post || !user?.id || !reportType) return;

    setErrorMessage(null);
    setIsSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const res = await submitBoardReport({
      postId: post.id,
      userId: user.id,
      reportType,
      suggestedPeriods: reportType === 'change_periods' ? suggestedPeriods : undefined,
    });

    setIsSubmitting(false);

    if (!res.success) {
      setErrorMessage(res.error || 'Could not submit report.');
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.alert('Report submitted for admin review.');
      router.back();
    } else {
      Alert.alert(
        'Report Sent',
        'Your request has been sent to the BCAway admin team for review.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    }
  };

  const formattedDate = useMemo(() => {
    if (!post) return '';
    try {
      return format(parseISO(post.targetDate), 'EEEE, MMMM d, yyyy');
    } catch {
      return post.targetDate;
    }
  }, [post]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <SnowfallOverlay density="light" />
      <ChristmasLightsBar compact />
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
          <View style={[styles.headerTitles, { flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Report Absence</Text>
            <HollySprig size={20} />
          </View>
        </View>
      </View>

      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {!post ? (
          <View style={[styles.cardGroup, { backgroundColor: colors.card, borderColor: colors.border, padding: 20 }]}>
            <Text style={[styles.notFoundText, { color: colors.textSecondary }]}>
              This absence entry is no longer available.
            </Text>
          </View>
        ) : (
          <>
            {errorMessage && (
              <View style={[styles.errorCard, { backgroundColor: colors.absentBg, borderColor: colors.absentBorder }]}>
                <Ionicons name="alert-circle" size={18} color={colors.absent} style={{ marginRight: 8 }} />
                <Text style={[styles.errorText, { color: colors.absentText }]}>{errorMessage}</Text>
              </View>
            )}

            {/* Current Absence Details */}
            <View style={styles.section}>
              <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>REPORTED ENTRY</Text>
              <View style={[styles.cardGroup, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <SnowCapTrim />
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryTeacher, { color: colors.textPrimary }]}>{post.teacherName}</Text>
                  <Text style={[styles.summaryPeriods, { color: colors.textSecondary }]}>
                    {formatPeriodsImpacted(post.periodsImpacted)}
                  </Text>
                </View>
                <View style={[styles.summaryDateBar, { borderTopColor: colors.border }]}>
                  <Text style={[styles.summaryDate, { color: colors.textSecondary }]}>{formattedDate}</Text>
                </View>
              </View>
            </View>

            {/* Report Type Check Options */}
            <View style={styles.section}>
              <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>WHAT NEEDS UPDATING?</Text>
              <View style={[styles.cardGroup, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <TouchableOpacity
                  style={[styles.optionRow, styles.rowDivider, { borderBottomColor: colors.border }]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setReportType('delete');
                    setErrorMessage(null);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.optionTextWrap}>
                    <Text
                      style={[
                        styles.optionTitle,
                        { color: colors.textPrimary },
                        reportType === 'delete' && styles.optionTitleSelected,
                      ]}
                    >
                      Delete Absence
                    </Text>
                    <Text style={[styles.optionSubtitle, { color: colors.textSecondary }]}>
                      Teacher is not absent on this date
                    </Text>
                  </View>
                  <Ionicons
                    name={reportType === 'delete' ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={reportType === 'delete' ? colors.absent : colors.textMuted}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.optionRow}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setReportType('change_periods');
                    setErrorMessage(null);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.optionTextWrap}>
                    <Text
                      style={[
                        styles.optionTitle,
                        { color: colors.textPrimary },
                        reportType === 'change_periods' && styles.optionTitleSelected,
                      ]}
                    >
                      Change Periods
                    </Text>
                    <Text style={[styles.optionSubtitle, { color: colors.textSecondary }]}>
                      Update which periods are impacted
                    </Text>
                  </View>
                  <Ionicons
                    name={reportType === 'change_periods' ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={reportType === 'change_periods' ? colors.primary : colors.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Period Selector when Change Periods is checked */}
            {reportType === 'change_periods' && (
              <PeriodSelectorCard
                heading="UPDATED PERIODS IMPACTED"
                mode={periodMode}
                selectedPeriods={selectedPeriods}
                onSelectMode={mode => {
                  setPeriodMode(mode);
                  if (mode === 'all') setSelectedPeriods([]);
                  setErrorMessage(null);
                }}
                onTogglePeriod={handleTogglePeriod}
              />
            )}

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
                  Send Report
                </Text>
              )}
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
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
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  errorText: {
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
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  summaryTeacher: {
    fontSize: 16,
    fontWeight: '700',
  },
  summaryPeriods: {
    fontSize: 13,
    fontWeight: '600',
  },
  summaryDateBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  summaryDate: {
    fontSize: 13,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  optionTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  optionTitleSelected: {
    fontWeight: '700',
  },
  optionSubtitle: {
    fontSize: 12.5,
    marginTop: 2,
  },
  notFoundText: {
    fontSize: 14,
    textAlign: 'center',
  },
  submitButton: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
