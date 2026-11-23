import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { format, isToday, isTomorrow, parseISO } from 'date-fns';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { AbsenceBoardPost } from '../../types';
import { BoardPostCard } from './BoardPostCard';
import { SubmitAbsenceModal } from './SubmitAbsenceModal';
import { reportBoardPost, deleteBoardPost } from '../../services/absenceBoardService';

export function AbsenceBoardView() {
  const { colors, isDark } = useTheme();
  const { user } = useAuth();
  const {
    boardPosts,
    boardLoading,
    refreshBoardPosts,
    togglePostConfirmation,
    starredTeacherIds,
    toggleStarTeacher,
    teachers,
  } = useData();

  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [starredOnly, setStarredOnly] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const starredTeacherNames = useMemo(() => {
    const sSet = new Set(starredTeacherIds);
    return new Set(
      teachers
        .filter(t => sSet.has(t.id))
        .map(t => t.name.trim().toLowerCase())
    );
  }, [teachers, starredTeacherIds]);

  const onRefresh = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRefreshing(true);
    await refreshBoardPosts();
    setRefreshing(false);
  };

  // Filter posts
  const filteredPosts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return boardPosts.filter(post => {
      if (starredOnly && !starredTeacherNames.has(post.teacherName.trim().toLowerCase())) {
        return false;
      }
      if (q) {
        const matchesTeacher = post.teacherName.toLowerCase().includes(q);
        const matchesPeriod = post.periodsImpacted.toLowerCase().includes(q);
        const matchesNotes = post.notes ? post.notes.toLowerCase().includes(q) : false;
        if (!matchesTeacher && !matchesPeriod && !matchesNotes) {
          return false;
        }
      }
      return true;
    });
  }, [boardPosts, searchQuery, starredOnly, starredTeacherNames]);

  // Group by targetDate
  const groupedByDate = useMemo(() => {
    const groups: Array<{ dateKey: string; label: string; posts: AbsenceBoardPost[] }> = [];
    const map = new Map<string, AbsenceBoardPost[]>();

    for (const post of filteredPosts) {
      const existing = map.get(post.targetDate);
      if (existing) {
        existing.push(post);
      } else {
        map.set(post.targetDate, [post]);
      }
    }

    const sortedDates = Array.from(map.keys()).sort();

    for (const d of sortedDates) {
      let label = d;
      try {
        const parsed = parseISO(d);
        if (isToday(parsed)) {
          label = `Today (${format(parsed, 'EEE, MMM d')})`;
        } else if (isTomorrow(parsed)) {
          label = `Tomorrow (${format(parsed, 'EEE, MMM d')})`;
        } else {
          label = format(parsed, 'EEEE, MMMM d');
        }
      } catch {
        label = d;
      }

      groups.push({
        dateKey: d,
        label,
        posts: map.get(d) || [],
      });
    }

    return groups;
  }, [filteredPosts]);

  const handleReport = async (post: AbsenceBoardPost) => {
    if (!user?.id) return;
    const ok = await reportBoardPost(post.id, user.id, 'User reported inaccuracy');
    if (ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Report Received', 'Thank you. We have flagged this post for community review.');
      await refreshBoardPosts();
    }
  };

  const handleDelete = async (post: AbsenceBoardPost) => {
    if (!user?.id) return;
    const ok = await deleteBoardPost(post.id, user.id);
    if (ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await refreshBoardPosts();
    }
  };

  return (
    <View style={styles.container}>
      {/* Search & Filter Header */}
      <View style={styles.filterBar}>
        <View style={[styles.searchBox, { backgroundColor: colors.searchBg, borderColor: colors.border }]}>
          <Ionicons name="search" size={16} color={colors.textMuted} style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary }]}
            placeholder="Search upcoming absence..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearSearch}>
              <Ionicons name="close-circle" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Chips & Report Button */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[
              styles.filterChip,
              {
                backgroundColor: starredOnly ? colors.primarySubtle : colors.surfaceSubtle,
                borderColor: starredOnly ? colors.primary : colors.border,
              },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setStarredOnly(prev => !prev);
            }}
          >
            <Ionicons
              name={starredOnly ? 'star' : 'star-outline'}
              size={13}
              color={starredOnly ? colors.primary : colors.textSecondary}
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                styles.filterChipText,
                { color: starredOnly ? colors.primary : colors.textSecondary },
              ]}
            >
              Starred Faculty Only
            </Text>
          </TouchableOpacity>

          {/* New Post Button */}
          <TouchableOpacity
            style={[styles.reportButton, { backgroundColor: colors.primary }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setModalVisible(true);
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={16} color="#FFFFFF" style={{ marginRight: 2 }} />
            <Text style={styles.reportButtonText}>Report Absence</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main List */}
      <ScrollView
        style={styles.feedScroll}
        contentContainerStyle={styles.feedContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {boardLoading && !refreshing && boardPosts.length === 0 ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading absence board...</Text>
          </View>
        ) : filteredPosts.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={styles.emptyEmoji}>📋</Text>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              {searchQuery
                ? 'No matching absence reports'
                : starredOnly
                ? 'No starred faculty reports'
                : 'No future absences reported yet'}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {searchQuery
                ? `No reported absences match "${searchQuery}".`
                : starredOnly
                ? 'None of your starred teachers have upcoming crowdsourced absences logged.'
                : 'Heard a teacher announce they will be out soon? Tap Report Absence below to log it for peers!'}
            </Text>
            {!searchQuery && !starredOnly && (
              <TouchableOpacity
                style={[styles.emptyActionBtn, { backgroundColor: colors.primarySubtle }]}
                onPress={() => setModalVisible(true)}
              >
                <Ionicons name="add-circle-outline" size={18} color={colors.primary} style={{ marginRight: 6 }} />
                <Text style={[styles.emptyActionText, { color: colors.primary }]}>Post First Absence</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          groupedByDate.map(group => (
            <View key={group.dateKey} style={styles.dateGroup}>
              <View style={styles.dateGroupHeader}>
                <Ionicons name="calendar" size={13} color={colors.primary} style={{ marginRight: 6 }} />
                <Text style={[styles.dateGroupTitle, { color: colors.textSecondary }]}>{group.label}</Text>
              </View>

              {group.posts.map(post => {
                const matchedTeacher = teachers.find(
                  t => t.name.trim().toLowerCase() === post.teacherName.trim().toLowerCase()
                );
                const isStarred = matchedTeacher
                  ? starredTeacherIds.includes(matchedTeacher.id)
                  : starredTeacherNames.has(post.teacherName.trim().toLowerCase());

                return (
                  <BoardPostCard
                    key={post.id}
                    post={post}
                    isStarred={isStarred}
                    onToggleStar={
                      matchedTeacher ? () => toggleStarTeacher(matchedTeacher.id) : undefined
                    }
                    onToggleConfirm={() => togglePostConfirmation(post.id)}
                    onReport={() => handleReport(post)}
                    onDelete={() => handleDelete(post)}
                    isMyPost={user?.id === post.submittedBy}
                  />
                );
              })}
            </View>
          ))
        )}
      </ScrollView>

      {/* Submit Modal */}
      <SubmitAbsenceModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filterBar: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 38,
    marginBottom: 8,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 0,
  },
  clearSearch: {
    padding: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  reportButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  feedScroll: {
    flex: 1,
  },
  feedContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  centerContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  emptyEmoji: {
    fontSize: 36,
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 16,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginTop: 16,
  },
  emptyActionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  dateGroup: {
    marginBottom: 16,
  },
  dateGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    marginLeft: 2,
  },
  dateGroupTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
