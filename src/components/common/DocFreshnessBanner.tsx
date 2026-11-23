import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { SyncMetadata } from '../../types';

interface DocFreshnessBannerProps {
  syncMetadata: SyncMetadata | null;
  onPressRefresh?: () => void;
}

export function DocFreshnessBanner({ syncMetadata, onPressRefresh }: DocFreshnessBannerProps) {
  const { colors, isDark } = useTheme();

  // If syncMetadata indicates it IS updated for today, don't show the warning banner
  if (!syncMetadata || syncMetadata.isUpdatedForToday) {
    return null;
  }

  const amberColor = isDark ? '#fbbf24' : '#d97706';
  const amberBg = isDark ? 'rgba(245, 158, 11, 0.14)' : 'rgba(245, 158, 11, 0.10)';
  const amberBorder = isDark ? 'rgba(245, 158, 11, 0.32)' : 'rgba(245, 158, 11, 0.24)';

  const formattedDocDate = syncMetadata.docDate || 'previous school day';

  return (
    <View style={[styles.banner, { backgroundColor: amberBg, borderColor: amberBorder }]}>
      <View style={styles.iconContainer}>
        <Ionicons name="time-outline" size={20} color={amberColor} />
      </View>
      <View style={styles.textContainer}>
        <Text style={[styles.title, { color: amberColor }]}>
          Today's Absences Pending
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Teacher absences for today haven't been updated yet. The official cancellation list is still showing records for {formattedDocDate}.
        </Text>
      </View>
      {onPressRefresh && (
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={onPressRefresh}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.7}
        >
          <Ionicons name="refresh" size={16} color={amberColor} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  iconContainer: {
    marginRight: 10,
    marginTop: 1,
  },
  textContainer: {
    flex: 1,
    paddingRight: 6,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginBottom: 3,
  },
  subtitle: {
    fontSize: 12.5,
    fontWeight: '400',
    lineHeight: 17,
  },
  refreshButton: {
    padding: 4,
    marginTop: 1,
  },
});
