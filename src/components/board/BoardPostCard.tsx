import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { format, isToday, isTomorrow, parseISO } from 'date-fns';
import { AbsenceBoardPost } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { formatPeriodsImpacted } from '../../services/absenceService';

interface BoardPostCardProps {
  post: AbsenceBoardPost;
  isStarred?: boolean;
  onToggleStar?: () => void;
  onToggleConfirm: () => void;
  onReport?: () => void;
  onDelete?: () => void;
  isMyPost?: boolean;
}

export function BoardPostCard({
  post,
  isStarred,
  onToggleStar,
  onToggleConfirm,
  onReport,
  onDelete,
  isMyPost,
}: BoardPostCardProps) {
  const { colors, isDark } = useTheme();

  const handleConfirmPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onToggleConfirm();
  };

  const handleMenuPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isMyPost) {
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && window.confirm('Delete this absence report?')) {
          onDelete?.();
        }
      } else {
        Alert.alert('Delete Report', 'Are you sure you want to delete this absence report?', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: () => onDelete?.() },
        ]);
      }
    } else {
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && window.confirm('Report this post as inaccurate or inappropriate?')) {
          onReport?.();
        }
      } else {
        Alert.alert(
          'Report Post',
          'Would you like to report this post as inaccurate or inappropriate?',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Report Post',
              style: 'destructive',
              onPress: () => onReport?.(),
            },
          ]
        );
      }
    }
  };

  // Date formatting
  const dateLabel = (() => {
    try {
      const parsed = parseISO(post.targetDate);
      if (isToday(parsed)) return 'Today';
      if (isTomorrow(parsed)) return 'Tomorrow';
      return format(parsed, 'EEE, MMM d');
    } catch {
      return post.targetDate;
    }
  })();

  // Source type badge icon & label
  const sourceInfo = (() => {
    switch (post.sourceType) {
      case 'in_class':
        return { icon: 'chatbubble-ellipses-outline' as const, label: 'In-Class' };
      case 'schoology':
        return { icon: 'school-outline' as const, label: 'Schoology' };
      case 'email':
        return { icon: 'mail-outline' as const, label: 'Email' };
      default:
        return { icon: 'megaphone-outline' as const, label: 'Announcement' };
    }
  })();

  // Verification status badge
  const isOfficial = post.status === 'official_confirmed';
  const isCommunityVerified = !isOfficial && post.confirmationCount >= 3;

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {/* Card Header: Teacher, Date Badge, Star Button */}
      <View style={styles.headerRow}>
        <View style={styles.teacherInfo}>
          <View style={styles.nameRow}>
            <Text style={[styles.teacherName, { color: colors.textPrimary }]} numberOfLines={1}>
              {post.teacherName}
            </Text>
            {onToggleStar && (
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onToggleStar();
                }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={styles.starButton}
              >
                <Ionicons
                  name={isStarred ? 'star' : 'star-outline'}
                  size={18}
                  color={isStarred ? colors.star : colors.textMuted}
                />
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.metaRow}>
            {/* Target Date Pill */}
            <View
              style={[
                styles.datePill,
                {
                  backgroundColor: dateLabel === 'Tomorrow' ? colors.primarySubtle : colors.surfaceSubtle,
                },
              ]}
            >
              <Ionicons
                name="calendar-outline"
                size={12}
                color={dateLabel === 'Tomorrow' ? colors.primary : colors.textSecondary}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  styles.datePillText,
                  { color: dateLabel === 'Tomorrow' ? colors.primary : colors.textSecondary },
                ]}
              >
                {dateLabel}
              </Text>
            </View>

            {/* Periods Impacted Pill */}
            <View style={[styles.periodPill, { backgroundColor: colors.surfaceSubtle }]}>
              <Text style={[styles.periodPillText, { color: colors.textSecondary }]}>
                {formatPeriodsImpacted(post.periodsImpacted)}
              </Text>
            </View>
          </View>
        </View>

        {/* Options / Menu Button */}
        <TouchableOpacity
          onPress={handleMenuPress}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={styles.menuButton}
        >
          <Ionicons name="ellipsis-horizontal" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Student Note / Context (if present) */}
      {post.notes ? (
        <View style={[styles.notesBubble, { backgroundColor: colors.surfaceSubtle }]}>
          <Text style={[styles.notesText, { color: colors.textPrimary }]}>{post.notes}</Text>
        </View>
      ) : null}

      {/* Card Footer: Credibility Badge, Source Badge, and Confirm Button */}
      <View style={[styles.footerRow, { borderTopColor: colors.borderLight }]}>
        <View style={styles.footerBadges}>
          {isOfficial ? (
            <View style={[styles.statusBadge, { backgroundColor: colors.presentBg }]}>
              <Ionicons name="checkmark-circle" size={13} color={colors.present} style={{ marginRight: 4 }} />
              <Text style={[styles.statusBadgeText, { color: colors.present }]}>Official Match</Text>
            </View>
          ) : isCommunityVerified ? (
            <View style={[styles.statusBadge, { backgroundColor: colors.primarySubtle }]}>
              <Ionicons name="shield-checkmark" size={13} color={colors.primary} style={{ marginRight: 4 }} />
              <Text style={[styles.statusBadgeText, { color: colors.primary }]}>Community Confirmed</Text>
            </View>
          ) : (
            <View style={[styles.statusBadge, { backgroundColor: colors.surfaceSubtle }]}>
              <Ionicons name="time-outline" size={13} color={colors.textSecondary} style={{ marginRight: 4 }} />
              <Text style={[styles.statusBadgeText, { color: colors.textSecondary }]}>Student Report</Text>
            </View>
          )}

          {/* Source Type Badge */}
          <View style={[styles.sourceBadge, { backgroundColor: colors.surfaceSubtle }]}>
            <Ionicons name={sourceInfo.icon} size={12} color={colors.textSecondary} style={{ marginRight: 4 }} />
            <Text style={[styles.sourceBadgeText, { color: colors.textSecondary }]}>
              {sourceInfo.label}
            </Text>
          </View>
        </View>

        {/* Confirm Toggle Button */}
        <TouchableOpacity
          onPress={handleConfirmPress}
          style={[
            styles.confirmButton,
            {
              backgroundColor: post.isConfirmedByMe ? colors.primary : colors.surfaceSubtle,
              borderColor: post.isConfirmedByMe ? colors.primary : colors.border,
            },
          ]}
          activeOpacity={0.7}
        >
          <Ionicons
            name={post.isConfirmedByMe ? 'checkmark' : 'thumbs-up-outline'}
            size={14}
            color={post.isConfirmedByMe ? '#FFFFFF' : colors.textPrimary}
            style={{ marginRight: 4 }}
          />
          <Text
            style={[
              styles.confirmButtonText,
              { color: post.isConfirmedByMe ? '#FFFFFF' : colors.textPrimary },
            ]}
          >
            {post.isConfirmedByMe ? 'Confirmed' : 'Confirm'} ({post.confirmationCount})
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingTop: 14,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  teacherInfo: {
    flex: 1,
    marginRight: 8,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  teacherName: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginRight: 8,
  },
  starButton: {
    padding: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  datePillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  periodPill: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  periodPillText: {
    fontSize: 12,
    fontWeight: '500',
  },
  menuButton: {
    padding: 4,
    marginTop: -2,
    marginRight: -4,
  },
  notesBubble: {
    marginHorizontal: 16,
    marginBottom: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  notesText: {
    fontSize: 13,
    lineHeight: 18,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  sourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  sourceBadgeText: {
    fontSize: 11,
    fontWeight: '500',
  },
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  confirmButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
