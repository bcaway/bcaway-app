import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { format, parseISO, isTomorrow } from 'date-fns';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useData } from '../../src/context/DataContext';
import { useTheme } from '../../src/context/ThemeContext';
import { getGreeting, getCurrentTimeStr, timeToSeconds, getPassingTimeStatus } from '../../src/utils/time';
import { formatPeriodsImpacted, getAbsentTeachersForPeriod } from '../../src/services/absenceService';
import { getTodayDateStringNY } from '../../src/services/absenceBoardService';
import { TodaySchedule } from '../../src/components/schedule/TodaySchedule';
import { PeriodWithStatus } from '../../src/types';
import { BCAwayLogo } from '../../src/components/common/BCAwayLogo';
import { LoadingScreen } from '../../src/components/common/LoadingScreen';
import { SnowfallOverlay } from '../../src/components/holiday/SnowfallOverlay';
import { ChristmasLightsBar } from '../../src/components/holiday/ChristmasLightsBar';
import {
  CandyCaneStripe,
  HollySprig,
  SnowCapTrim,
} from '../../src/components/holiday/HolidayDecor';

export default function TodayScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const {
    schedule,
    periods,
    currentPeriod,
    scheduleLoading,
    scheduleError,
    absentTeachers,
    absencesLoading,
    absencesError,
    starredTeacherIds,
    starredTeachers,
    starredAbsences,
    boardPosts,
    syncMetadata,
    isDocUpdatedForToday,
    refreshAll,
  } = useData();

  const [refreshing, setRefreshing] = useState(false);
  const [passingTimeStatus, setPassingTimeStatus] = useState<string | null>(() =>
    getPassingTimeStatus(periods, currentPeriod)
  );

  useEffect(() => {
    setPassingTimeStatus(getPassingTimeStatus(periods, currentPeriod));
    const timer = setInterval(() => {
      setPassingTimeStatus(getPassingTimeStatus(periods, currentPeriod));
    }, 15000);
    return () => clearInterval(timer);
  }, [periods, currentPeriod]);

  const onRefresh = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRefreshing(true);
    await refreshAll();
    setRefreshing(false);
  };

  const periodsWithStatus: PeriodWithStatus[] = useMemo(() => {
    const nowStr = getCurrentTimeStr();
    const nowSec = timeToSeconds(nowStr);

    return periods.map(period => {
      const endSec = timeToSeconds(period.end);
      const isCurrent = currentPeriod?.period === period.period;
      const isPast = nowSec > endSec;
      const absentCount = getAbsentTeachersForPeriod(absentTeachers, period.period).length;

      return {
        period,
        isCurrentPeriod: isCurrent,
        isPast,
        absentCount,
      };
    });
  }, [periods, currentPeriod, absentTeachers]);

  const greeting = getGreeting();
  const isLoading = scheduleLoading || absencesLoading;
  const firstAbsent = starredAbsences.length > 0 ? starredAbsences[0] : null;
  const otherAbsentTeachers = starredAbsences.slice(1);

  const upcomingStarredBoardPosts = useMemo(() => {
    if (boardPosts.length === 0 || starredTeachers.length === 0) return [];
    const starredNames = new Set(
      starredTeachers.flatMap(t => [
        t.name.trim().toLowerCase(),
        ...(Array.isArray(t.aliases) ? t.aliases.map(a => a.trim().toLowerCase()) : []),
      ])
    );
    const today = getTodayDateStringNY();
    return boardPosts.filter(
      p => p.targetDate > today && starredNames.has(p.teacherName.trim().toLowerCase())
    );
  }, [boardPosts, starredTeachers]);

  if (isLoading && !refreshing) {
    return <LoadingScreen />;
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <SnowfallOverlay density="medium" />
      <View style={{ paddingTop: insets.top }}>
        <ChristmasLightsBar />
      </View>
      <ScrollView
        style={[styles.container, { backgroundColor: 'transparent' }]}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: 10,
            paddingLeft: Math.max(insets.left, 20),
            paddingRight: Math.max(insets.right, 20),
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.wrapper}>
          {/* Centered Snowglobe Brand Header + Festive Greeting */}
          <View style={styles.header}>
            <BCAwayLogo width={84} />
            <Text style={[styles.greeting, { color: colors.textPrimary }]}>
              {greeting.replace('👋', '🎄')}
            </Text>
          </View>

          {/* Section: Teacher Absences */}
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleGroup}>
              <HollySprig size={18} />
              <Text style={[styles.sectionTitle, { color: colors.textSecondary, marginLeft: 6 }]}>
                Teacher Absences
              </Text>
            </View>
            <TouchableOpacity
              style={styles.allAbsencesButton}
              onPress={() => router.push('/(tabs)/absences')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              activeOpacity={0.7}
            >
              <Text style={[styles.allAbsencesText, { color: colors.primary }]}>All Absences</Text>
              <Ionicons name="arrow-forward" size={13} color={colors.primary} style={{ marginLeft: 4 }} />
            </TouchableOpacity>
          </View>

          {/* Teacher Absences Hero Card */}
          <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.borderStrong }]}>
            <CandyCaneStripe height={4} />
            <SnowCapTrim />
            <View style={styles.heroCardBody}>
            {absencesError ? (
              <View style={styles.heroEmpty}>
                <Text style={styles.heroEmoji}>⚠️</Text>
                <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>Absences Unavailable</Text>
                <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>Could not load today's absence data</Text>
              </View>
            ) : starredTeacherIds.length === 0 ? (
              <TouchableOpacity
                style={styles.starPromptContainer}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push('/starred-teachers' as any);
                }}
                activeOpacity={0.7}
              >
                <View style={[styles.starPromptIconCircle, { backgroundColor: colors.starBg }]}>
                  <Ionicons name="star" size={26} color={colors.star} />
                </View>
                <Text style={[styles.starPromptTitle, { color: colors.textPrimary }]}>Track Your Teachers</Text>
                <View style={[styles.starPromptButton, { backgroundColor: colors.primarySubtle }]}>
                  <Text style={[styles.starPromptButtonText, { color: colors.primary }]}>Choose Starred Teachers</Text>
                  <Ionicons name="arrow-forward" size={13} color={colors.primary} style={{ marginLeft: 4 }} />
                </View>
              </TouchableOpacity>
            ) : firstAbsent ? (
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push('/(tabs)/absences');
                }}
                activeOpacity={0.7}
              >
                <View style={styles.heroMain}>
                  <View style={styles.heroTextGroup}>
                    <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>{firstAbsent.teacher}</Text>
                    <Text style={[styles.heroSubtitle, { color: colors.textSecondary, textAlign: 'left' }]}>{formatPeriodsImpacted(firstAbsent.periodsImpacted)}</Text>
                  </View>
                </View>

                {otherAbsentTeachers.length > 0 && (
                  <View style={styles.heroSecondaryList}>
                    <View style={[styles.heroDivider, { backgroundColor: colors.divider }]} />
                    {otherAbsentTeachers.slice(0, 2).map(t => (
                      <View key={t.id} style={styles.heroSecondaryRow}>
                        <Text style={[styles.heroSecondaryName, { color: colors.textPrimary }]}>{t.teacher}</Text>
                        <Text style={[styles.heroSecondaryDuration, { color: colors.textSecondary }]}>{formatPeriodsImpacted(t.periodsImpacted)}</Text>
                      </View>
                    ))}
                    {otherAbsentTeachers.length > 2 && (
                      <View style={{ marginTop: 8 }}>
                        <Text style={[styles.heroMoreText, { color: colors.primary }]}>
                          +{otherAbsentTeachers.length - 2} more absent today
                        </Text>
                      </View>
                    )}
                  </View>
                )}
              </TouchableOpacity>
            ) : schedule && !schedule.hasSchool ? (
              <View style={styles.heroEmpty}>
                <Text style={styles.heroEmoji}>🎄</Text>
                <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>No School Today</Text>
                <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>Enjoy your cozy holiday off!</Text>
              </View>
            ) : syncMetadata && !syncMetadata.isUpdatedForToday ? (
              <TouchableOpacity
                style={styles.heroEmpty}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push('/(tabs)/absences');
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.heroEmoji}>📜</Text>
                <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>Absences Not Updated Yet</Text>
                <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
                  Teacher absences for today haven't been updated
                </Text>
              </TouchableOpacity>
            ) : absentTeachers.length === 0 ? (
              <View style={styles.heroEmpty}>
                <Text style={styles.heroEmoji}>⛄️</Text>
                <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>No Absences Today</Text>
                <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>No faculty absences reported today</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.heroEmpty}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push('/(tabs)/absences');
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.heroEmoji}>🎁</Text>
                <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>Your Teachers are Present</Text>
                <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
                  {`None of your starred teachers are absent today (${absentTeachers.length} other ${absentTeachers.length === 1 ? 'teacher' : 'teachers'} absent)`}
                </Text>
              </TouchableOpacity>
            )}
            </View>
          </View>

          {/* Upcoming Starred Absence Preview (from Absence Board) */}
          {upcomingStarredBoardPosts.length > 0 && (
            <TouchableOpacity
              style={[
                styles.boardTeaserCard,
                {
                  backgroundColor: colors.festiveGreenSubtle,
                  borderColor: colors.presentBorder,
                },
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/(tabs)/board' as any);
              }}
              activeOpacity={0.75}
            >
              <View style={[styles.boardTeaserIconCircle, { backgroundColor: colors.card }]}>
                <Ionicons name="gift" size={18} color={colors.primary} />
              </View>
              <View style={styles.boardTeaserTextGroup}>
                <View style={styles.boardTeaserHeaderRow}>
                  <Text style={[styles.boardTeaserBadge, { color: colors.present }]}>
                    ❄️ UPCOMING ON BOARD
                  </Text>
                  <Text style={[styles.boardTeaserDate, { color: colors.textSecondary }]}>
                    {(() => {
                      try {
                        const parsed = parseISO(upcomingStarredBoardPosts[0].targetDate);
                        return isTomorrow(parsed) ? 'Tomorrow' : format(parsed, 'EEE, M/d');
                      } catch {
                        return upcomingStarredBoardPosts[0].targetDate;
                      }
                    })()}
                  </Text>
                </View>
                <Text style={[styles.boardTeaserTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                  {upcomingStarredBoardPosts[0].teacherName}
                </Text>
                <Text style={[styles.boardTeaserSubtitle, { color: colors.textSecondary }]} numberOfLines={1}>
                  {formatPeriodsImpacted(upcomingStarredBoardPosts[0].periodsImpacted)}
                  {upcomingStarredBoardPosts.length > 1
                    ? ` • +${upcomingStarredBoardPosts.length - 1} more`
                    : ''}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.present} />
            </TouchableOpacity>
          )}

          {/* Section: Today's Schedule */}
          <View style={[styles.sectionHeaderRow, { marginTop: 28 }]}>
            <View style={styles.sectionTitleGroup}>
              <Ionicons name="snow" size={16} color={colors.frostBlue} style={{ marginRight: 6 }} />
              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Today's Schedule</Text>
            </View>
            {currentPeriod ? (
              <Text style={[styles.currentPeriodIndicator, { color: colors.primary }]}>
                {currentPeriod.period.toUpperCase() === 'IGS'
                  ? 'In IGS'
                  : `In Period ${currentPeriod.period}`}
              </Text>
            ) : passingTimeStatus ? (
              <Text style={[styles.currentPeriodIndicator, { color: colors.primary }]}>
                {passingTimeStatus}
              </Text>
            ) : null}
          </View>

          <TodaySchedule
            periods={periodsWithStatus}
            isLoading={isLoading}
            error={scheduleError}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  wrapper: {
    width: '100%',
  },
  header: {
    alignItems: 'center',
    marginBottom: 26,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '800',
    marginTop: 10,
    letterSpacing: -0.6,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  allAbsencesButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  allAbsencesText: {
    fontSize: 13,
    fontWeight: '600',
  },
  currentPeriodIndicator: {
    fontSize: 12,
    fontWeight: '600',
  },
  heroCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroCardBody: {
    padding: 16,
  },
  starPromptContainer: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starPromptIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  starPromptTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 12,
  },
  starPromptButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  starPromptButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  heroMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroTextGroup: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    fontSize: 14,
    marginTop: 3,
    fontWeight: '500',
    textAlign: 'center',
  },
  heroDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 12,
  },
  heroSecondaryList: {
    marginTop: 2,
  },
  heroSecondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  heroSecondaryName: {
    fontSize: 14,
    fontWeight: '600',
  },
  heroSecondaryDuration: {
    fontSize: 13,
    fontWeight: '500',
  },
  heroMoreText: {
    fontSize: 13,
    fontWeight: '600',
  },
  heroEmpty: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  heroEmoji: {
    fontSize: 28,
    marginBottom: 8,
  },
  boardTeaserCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginTop: 14,
  },
  boardTeaserIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  boardTeaserTextGroup: {
    flex: 1,
    marginRight: 8,
  },
  boardTeaserHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  boardTeaserBadge: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  boardTeaserDate: {
    fontSize: 11,
    fontWeight: '600',
  },
  boardTeaserTitle: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  boardTeaserSubtitle: {
    fontSize: 12,
    lineHeight: 16,
  },
});
