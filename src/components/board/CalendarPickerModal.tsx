import React, { useState, useMemo, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  format,
  parse,
  isValid,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  addMonths,
  subMonths,
} from 'date-fns';
import { useTheme } from '../../context/ThemeContext';
import { getTodayDateStringNY } from '../../services/absenceBoardService';
import { CandyCaneStripe, SnowCapTrim } from '../holiday/HolidayDecor';

interface CalendarPickerModalProps {
  visible: boolean;
  selectedIsoDate: string | null;
  onSelectDate: (isoDate: string) => void;
  onClose: () => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarPickerModal({
  visible,
  selectedIsoDate,
  onSelectDate,
  onClose,
}: CalendarPickerModalProps) {
  const { colors } = useTheme();
  const todayNY = getTodayDateStringNY();

  const initialMonth = useMemo(() => {
    if (selectedIsoDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedIsoDate)) {
      const parsed = parse(selectedIsoDate, 'yyyy-MM-dd', new Date());
      if (isValid(parsed)) return startOfMonth(parsed);
    }
    const parsedToday = parse(todayNY, 'yyyy-MM-dd', new Date());
    return isValid(parsedToday) ? startOfMonth(parsedToday) : startOfMonth(new Date());
  }, [selectedIsoDate, todayNY]);

  const [displayMonth, setDisplayMonth] = useState<Date>(initialMonth);

  useEffect(() => {
    if (visible) {
      setDisplayMonth(initialMonth);
    }
  }, [visible, initialMonth]);

  const minMonth = useMemo(() => {
    const parsedToday = parse(todayNY, 'yyyy-MM-dd', new Date());
    return isValid(parsedToday) ? startOfMonth(parsedToday) : startOfMonth(new Date());
  }, [todayNY]);

  const canGoPrev = useMemo(
    () => format(displayMonth, 'yyyy-MM') > format(minMonth, 'yyyy-MM'),
    [displayMonth, minMonth]
  );

  const calendarCells = useMemo(() => {
    const monthStart = startOfMonth(displayMonth);
    const monthEnd = endOfMonth(displayMonth);
    const leadingBlanks = getDay(monthStart);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

    const cells: Array<{ key: string; dayNum?: number; iso?: string }> = [];
    for (let i = 0; i < leadingBlanks; i++) {
      cells.push({ key: `blank-${i}` });
    }
    for (const day of days) {
      cells.push({
        key: format(day, 'yyyy-MM-dd'),
        dayNum: day.getDate(),
        iso: format(day, 'yyyy-MM-dd'),
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ key: `tail-${cells.length}` });
    }
    return cells;
  }, [displayMonth]);

  const rows = useMemo(() => {
    const grouped: Array<typeof calendarCells> = [];
    for (let i = 0; i < calendarCells.length; i += 7) {
      grouped.push(calendarCells.slice(i, i + 7));
    }
    return grouped;
  }, [calendarCells]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.borderStrong }]}>
              <CandyCaneStripe height={4} />
              <SnowCapTrim />
              {/* Header */}
              <View style={[styles.header, { marginTop: 6 }]}>
                <TouchableOpacity
                  onPress={() => {
                    if (!canGoPrev) return;
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setDisplayMonth(prev => subMonths(prev, 1));
                  }}
                  disabled={!canGoPrev}
                  style={[styles.navButton, !canGoPrev && { opacity: 0.3 }]}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
                </TouchableOpacity>

                <Text style={[styles.monthTitle, { color: colors.textPrimary }]}>
                  ❄️ {format(displayMonth, 'MMMM yyyy')}
                </Text>

                <TouchableOpacity
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setDisplayMonth(prev => addMonths(prev, 1));
                  }}
                  style={styles.navButton}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="chevron-forward" size={20} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>

              {/* Weekday Labels */}
              <View style={styles.weekRow}>
                {WEEKDAYS.map(day => (
                  <View key={day} style={styles.dayCell}>
                    <Text style={[styles.weekdayText, { color: colors.textMuted }]}>{day}</Text>
                  </View>
                ))}
              </View>

              {/* Day Grid */}
              {rows.map((row, rIdx) => (
                <View key={`row-${rIdx}`} style={styles.weekRow}>
                  {row.map(cell => {
                    if (!cell.iso || cell.dayNum === undefined) {
                      return <View key={cell.key} style={styles.dayCell} />;
                    }

                    const isSelectable = cell.iso > todayNY;
                    const isSelected = cell.iso === selectedIsoDate;
                    const isToday = cell.iso === todayNY;

                    return (
                      <View key={cell.key} style={styles.dayCell}>
                        <TouchableOpacity
                          style={[
                            styles.dayCircle,
                            isSelected && { backgroundColor: colors.primary },
                            !isSelected && isToday && {
                              borderWidth: 1,
                              borderColor: colors.borderStrong,
                            },
                          ]}
                          onPress={() => {
                            if (!isSelectable || !cell.iso) return;
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            onSelectDate(cell.iso);
                            onClose();
                          }}
                          disabled={!isSelectable}
                          activeOpacity={0.7}
                        >
                          <Text
                            style={[
                              styles.dayText,
                              {
                                color: isSelected
                                  ? '#FFFFFF'
                                  : isSelectable
                                  ? colors.textPrimary
                                  : colors.textMuted,
                                opacity: isSelectable ? 1 : 0.4,
                              },
                              isSelected && styles.dayTextSelected,
                            ]}
                          >
                            {cell.dayNum}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              ))}

              {/* Footer Close */}
              <TouchableOpacity
                style={[styles.closeButton, { borderTopColor: colors.border }]}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Text style={[styles.closeButtonText, { color: colors.primary }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.16,
        shadowRadius: 20,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  navButton: {
    padding: 6,
    borderRadius: 8,
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  weekRow: {
    flexDirection: 'row',
    paddingHorizontal: 10,
    marginBottom: 4,
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
  },
  weekdayText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: 14,
    fontWeight: '500',
  },
  dayTextSelected: {
    fontWeight: '700',
  },
  closeButton: {
    marginTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 14,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
