import React, { useState, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TextInput,
  RefreshControl,
  TouchableOpacity,
  ActionSheetIOS,
  Alert,
  Modal,
  TouchableWithoutFeedback,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { format, parseISO } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { useData } from '../../src/context/DataContext';
import { useTheme } from '../../src/context/ThemeContext';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { BCAwayLoading } from '../../src/components/common/BCAwayLoading';
import { formatPeriodsImpacted } from '../../src/services/absenceService';
import { AbsenceBoardPost } from '../../src/types';
import { SnowfallOverlay } from '../../src/components/holiday/SnowfallOverlay';
import { ChristmasLightsBar } from '../../src/components/holiday/ChristmasLightsBar';
import { CandyCaneStripe, HollySprig, SnowCapTrim } from '../../src/components/holiday/HolidayDecor';

export default function BoardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const {
    boardPosts,
    boardLoading,
    boardError,
    starredTeachers,
    starredTeacherIds,
    isBannedFromBoard,
    refreshBoardPosts,
  } = useData();

  const starredTeacherIdSet = useMemo(() => new Set(starredTeacherIds), [starredTeacherIds]);
  const starredTeacherNameSet = useMemo(() => {
    return new Set(
      starredTeachers.flatMap(t => [
        t.name.trim().toLowerCase(),
        ...(Array.isArray(t.aliases) ? t.aliases.map(a => a.trim().toLowerCase()) : []),
      ])
    );
  }, [starredTeachers]);

  const isPostStarred = useCallback(
    (post: AbsenceBoardPost): boolean =>
      Boolean(
        (post.teacherId && starredTeacherIdSet.has(post.teacherId)) ||
          starredTeacherNameSet.has(post.teacherName.trim().toLowerCase())
      ),
    [starredTeacherIdSet, starredTeacherNameSet]
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [menuPost, setMenuPost] = useState<AbsenceBoardPost | null>(null);

  const onRefresh = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRefreshing(true);
    await refreshBoardPosts();
    setRefreshing(false);
  };

  const handleOpenCreate = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isBannedFromBoard) {
      const msg = 'Your account has been restricted from posting on the Absence Board.';
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert(msg);
      } else {
        Alert.alert('Restricted', msg);
      }
      return;
    }
    router.push('/report-absence' as any);
  };

  const handleOpenPostMenu = (post: AbsenceBoardPost) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const openReportSheet = () => {
      if (isBannedFromBoard) {
        const msg = 'Your account has been restricted from submitting reports on the Absence Board.';
        if (Platform.OS === 'web' && typeof window !== 'undefined') {
          window.alert(msg);
        } else {
          Alert.alert('Restricted', msg);
        }
        return;
      }
      router.push({
        pathname: '/report-board-post' as any,
        params: { postId: post.id },
      });
    };

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Report Absence', 'Cancel'],
          cancelButtonIndex: 1,
        },
        buttonIndex => {
          if (buttonIndex === 0) {
            openReportSheet();
          }
        }
      );
    } else if (Platform.OS === 'android') {
      Alert.alert(
        post.teacherName,
        formatPeriodsImpacted(post.periodsImpacted),
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Report Absence',
            onPress: openReportSheet,
          },
        ]
      );
    } else {
      setMenuPost(post);
    }
  };

  const filteredPosts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return boardPosts;
    return boardPosts.filter(
      post =>
        post.teacherName.toLowerCase().includes(q) ||
        post.periodsImpacted.toLowerCase().includes(q)
    );
  }, [boardPosts, searchQuery]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, AbsenceBoardPost[]>();
    for (const post of filteredPosts) {
      const list = map.get(post.targetDate);
      if (list) {
        list.push(post);
      } else {
        map.set(post.targetDate, [post]);
      }
    }

    return Array.from(map.keys())
      .sort()
      .map(dateKey => {
        let label = dateKey;
        try {
          label = format(parseISO(dateKey), 'EEEE, MMMM d');
        } catch {
          label = dateKey;
        }
        const datePosts = (map.get(dateKey) || []).slice().sort((a, b) => {
          const aStarred = isPostStarred(a);
          const bStarred = isPostStarred(b);
          if (aStarred !== bStarred) return aStarred ? -1 : 1;
          return a.teacherName.localeCompare(b.teacherName);
        });
        return {
          dateKey,
          label,
          posts: datePosts,
        };
      });
  }, [filteredPosts, isPostStarred]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <SnowfallOverlay density="light" />
      <ChristmasLightsBar compact />
      <View style={styles.header}>
        <View style={styles.wrapper}>
          <Text style={[styles.dateCaption, { color: colors.festiveGreen }]}>
            🎁 UPCOMING ABSENCES
          </Text>
          <View style={styles.titleRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>Board</Text>
              <HollySprig size={22} />
            </View>
            <TouchableOpacity
              style={[
                styles.addButton,
                {
                  backgroundColor: isBannedFromBoard ? colors.surfaceSubtle : colors.primary,
                },
              ]}
              onPress={handleOpenCreate}
              activeOpacity={0.75}
            >
              <Ionicons
                name="add"
                size={16}
                color={isBannedFromBoard ? colors.textMuted : '#FFFFFF'}
                style={{ marginRight: 3 }}
              />
              <Text
                style={[
                  styles.addButtonText,
                  { color: isBannedFromBoard ? colors.textMuted : '#FFFFFF' },
                ]}
              >
                Report
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {boardPosts.length > 0
              ? `${boardPosts.length} upcoming ${boardPosts.length === 1 ? 'absence' : 'absences'} reported`
              : 'No upcoming absences reported'}
          </Text>

          {/* Search Box */}
          <View style={[styles.searchBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
            <Ionicons
              name="search"
              size={18}
              color={colors.primary}
              style={styles.searchIcon}
            />
            <TextInput
              style={[styles.searchInput, { color: colors.textPrimary }]}
              placeholder="Search faculty or period..."
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              clearButtonMode="never"
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={styles.clearButton}
              >
                <Ionicons name="close-circle" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {searchQuery.trim().length > 0 && (
            <Text style={[styles.searchMeta, { color: colors.textSecondary }]}>
              Showing {filteredPosts.length} of {boardPosts.length}{' '}
              {boardPosts.length === 1 ? 'absence' : 'absences'}
            </Text>
          )}
        </View>
      </View>

      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={[
          styles.content,
          {
            paddingLeft: Math.max(insets.left, 20),
            paddingRight: Math.max(insets.right, 20),
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.wrapper}>
          {boardLoading && !refreshing && boardPosts.length === 0 ? (
            <View style={styles.loadingContainer}>
              <BCAwayLoading />
            </View>
          ) : boardError ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <EmptyState
                icon="⚠️"
                title="Could not load board"
                subtitle="Please check your connection and pull down to refresh."
              />
            </View>
          ) : groupedByDate.length > 0 ? (
            <View>
              {groupedByDate.map(group => (
                <View key={group.dateKey} style={styles.section}>
                  <Text style={[styles.sectionHeading, { color: colors.festiveGreen }]}>
                    ❄️ {group.label}
                  </Text>
                  <View style={[styles.ledger, { backgroundColor: colors.card, borderColor: colors.borderStrong }]}>
                    <CandyCaneStripe height={3} />
                    <SnowCapTrim />
                    {group.posts.map((post, index) => {
                      const formattedPeriods = formatPeriodsImpacted(post.periodsImpacted);
                      const isAllDay = formattedPeriods.toLowerCase() === 'all day';
                      const starred = isPostStarred(post);
                      const showDivider = index < group.posts.length - 1;

                      return (
                        <View key={post.id} style={[styles.itemContainer, { backgroundColor: colors.card }]}>
                          <View style={styles.row}>
                            <View style={styles.left}>
                              <View style={styles.nameRow}>
                                {starred && (
                                  <Ionicons
                                    name="star"
                                    size={14}
                                    color={colors.star}
                                    style={styles.starIcon}
                                  />
                                )}
                                <Text
                                  style={[styles.name, { color: colors.textPrimary }]}
                                  numberOfLines={1}
                                  ellipsizeMode="tail"
                                >
                                  {post.teacherName}
                                </Text>
                              </View>
                            </View>

                            <View style={styles.right}>
                              <Text
                                style={[
                                  styles.periodsText,
                                  { color: isAllDay ? colors.absent : colors.textSecondary },
                                ]}
                                numberOfLines={1}
                              >
                                {formattedPeriods}
                              </Text>
                              <TouchableOpacity
                                onPress={() => handleOpenPostMenu(post)}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                style={styles.moreButton}
                                activeOpacity={0.6}
                                accessibilityLabel={`Actions for ${post.teacherName}`}
                              >
                                <Ionicons
                                  name="ellipsis-horizontal"
                                  size={16}
                                  color={colors.textMuted}
                                />
                              </TouchableOpacity>
                            </View>
                          </View>
                          {showDivider && (
                            <View style={[styles.divider, { backgroundColor: colors.divider }]} />
                          )}
                        </View>
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <SnowCapTrim />
              <EmptyState
                icon={searchQuery ? '❄️' : '🎁'}
                title={searchQuery ? 'No matching faculty' : 'No upcoming absences'}
                subtitle={
                  searchQuery
                    ? `No reported absences match "${searchQuery}".`
                    : 'Future absences reported by students will appear here.'
                }
              />
            </View>
          )}
        </View>
      </ScrollView>

      {/* Web Action Menu Modal */}
      {Platform.OS === 'web' && (
        <Modal
          visible={Boolean(menuPost)}
          transparent
          animationType="fade"
          onRequestClose={() => setMenuPost(null)}
        >
          <TouchableWithoutFeedback onPress={() => setMenuPost(null)}>
            <View style={styles.webMenuOverlay}>
              <TouchableWithoutFeedback>
                <View style={[styles.webMenuCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Text style={[styles.webMenuTitle, { color: colors.textPrimary }]}>
                    {menuPost?.teacherName}
                  </Text>
                  <Text style={[styles.webMenuSub, { color: colors.textSecondary }]}>
                    {menuPost ? formatPeriodsImpacted(menuPost.periodsImpacted) : ''}
                  </Text>
                  <TouchableOpacity
                    style={[styles.webMenuAction, { borderTopColor: colors.divider }]}
                    onPress={() => {
                      const target = menuPost;
                      setMenuPost(null);
                      if (target) {
                        if (isBannedFromBoard) {
                          if (typeof window !== 'undefined') {
                            window.alert('Your account has been restricted from submitting reports.');
                          }
                          return;
                        }
                        router.push({
                          pathname: '/report-board-post' as any,
                          params: { postId: target.id },
                        });
                      }
                    }}
                  >
                    <Ionicons name="flag-outline" size={16} color={colors.absent} style={{ marginRight: 8 }} />
                    <Text style={[styles.webMenuActionText, { color: colors.absent }]}>Report Absence</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.webMenuAction, { borderTopColor: colors.divider }]}
                    onPress={() => setMenuPost(null)}
                  >
                    <Text style={[styles.webMenuCancelText, { color: colors.textSecondary }]}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  wrapper: {
    width: '100%',
  },
  dateCaption: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 18,
  },
  addButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 3,
    marginBottom: 14,
    letterSpacing: -0.2,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    height: '100%',
    padding: 0,
  },
  clearButton: {
    padding: 2,
  },
  searchMeta: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 8,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 100,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeading: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  ledger: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    width: '100%',
  },
  itemContainer: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Platform.OS === 'android' ? 14 : 12,
    paddingHorizontal: 16,
    minHeight: Platform.OS === 'android' ? 48 : 44,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  left: {
    flex: 1,
    paddingRight: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  starIcon: {
    marginRight: -1,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  right: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  periodsText: {
    fontSize: 13,
    fontWeight: '500',
  },
  moreButton: {
    padding: 2,
  },
  emptyCard: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 24,
    width: '100%',
  },
  loadingContainer: {
    paddingVertical: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webMenuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  webMenuCard: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  webMenuTitle: {
    fontSize: 16,
    fontWeight: '700',
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  webMenuSub: {
    fontSize: 13,
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 2,
  },
  webMenuAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  webMenuActionText: {
    fontSize: 15,
    fontWeight: '600',
  },
  webMenuCancelText: {
    fontSize: 15,
    fontWeight: '500',
  },
});
