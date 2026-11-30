import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';

export const BOARD_PERIOD_OPTIONS = ['IGS', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

export type PeriodSelectionMode = 'all' | 'custom' | null;

interface PeriodSelectorCardProps {
  mode: PeriodSelectionMode;
  selectedPeriods: string[];
  onSelectMode: (mode: 'all' | 'custom') => void;
  onTogglePeriod: (period: string) => void;
  heading?: string;
}

export function PeriodSelectorCard({
  mode,
  selectedPeriods,
  onSelectMode,
  onTogglePeriod,
  heading = 'PERIODS IMPACTED',
}: PeriodSelectorCardProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>
        {heading}
      </Text>

      <View style={[styles.cardGroup, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.row, styles.rowDivider, { borderBottomColor: colors.border }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onSelectMode('all');
          }}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.rowLabel,
              { color: colors.textPrimary },
              mode === 'all' && styles.rowLabelSelected,
            ]}
          >
            All Day
          </Text>
          <Ionicons
            name={mode === 'all' ? 'checkmark-circle' : 'ellipse-outline'}
            size={22}
            color={mode === 'all' ? colors.primary : colors.textMuted}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.row}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onSelectMode('custom');
          }}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.rowLabel,
              { color: colors.textPrimary },
              mode === 'custom' && styles.rowLabelSelected,
            ]}
          >
            Custom
          </Text>
          <Ionicons
            name={mode === 'custom' ? 'checkmark-circle' : 'ellipse-outline'}
            size={22}
            color={mode === 'custom' ? colors.primary : colors.textMuted}
          />
        </TouchableOpacity>
      </View>

      {mode === 'custom' && (
        <View style={styles.customChecklist}>
          <Text style={[styles.subHeading, { color: colors.textSecondary }]}>
            SELECT PERIODS ({selectedPeriods.length} SELECTED)
          </Text>
          <View style={[styles.cardGroup, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {BOARD_PERIOD_OPTIONS.map((period, index) => {
              const isChecked = selectedPeriods.includes(period);
              const isLast = index === BOARD_PERIOD_OPTIONS.length - 1;
              const label = period === 'IGS' ? 'IGS' : `Period ${period}`;

              return (
                <TouchableOpacity
                  key={period}
                  style={[
                    styles.row,
                    !isLast && [styles.rowDivider, { borderBottomColor: colors.border }],
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    onTogglePeriod(period);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.rowLabel,
                      { color: colors.textPrimary },
                      isChecked && styles.rowLabelSelected,
                    ]}
                  >
                    {label}
                  </Text>
                  <Ionicons
                    name={isChecked ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={isChecked ? colors.primary : colors.textMuted}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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
  subHeading: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: 14,
    marginBottom: 8,
    marginLeft: 2,
  },
  customChecklist: {
    marginTop: 2,
  },
  cardGroup: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  rowLabelSelected: {
    fontWeight: '700',
  },
});
