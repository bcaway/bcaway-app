import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { format, addDays } from 'date-fns';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { AbsenceBoardSourceType, Teacher } from '../../types';
import { createAbsenceBoardPost } from '../../services/absenceBoardService';

interface SubmitAbsenceModalProps {
  visible: boolean;
  onClose: () => void;
  onPostCreated?: () => void;
}

export function SubmitAbsenceModal({
  visible,
  onClose,
  onPostCreated,
}: SubmitAbsenceModalProps) {
  const { colors, isDark } = useTheme();
  const { user } = useAuth();
  const { teachers, refreshBoardPosts } = useData();

  // Form State
  const [teacherSearch, setTeacherSearch] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);

  // Default to tomorrow
  const tomorrowStr = format(addDays(new Date(), 1), 'yyyy-MM-dd');
  const [targetDate, setTargetDate] = useState(tomorrowStr);

  const [periodSelection, setPeriodSelection] = useState<string>('All Day');
  const [customPeriod, setCustomPeriod] = useState<string>('');

  const [sourceType, setSourceType] = useState<AbsenceBoardSourceType>('in_class');
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filtered teachers for autocomplete
  const teacherSuggestions = useMemo(() => {
    if (!teacherSearch.trim() || selectedTeacher) return [];
    const q = teacherSearch.toLowerCase().trim();
    return teachers
      .filter(t => t.name.toLowerCase().includes(q) || (t.aliases && t.aliases.some(a => a.toLowerCase().includes(q))))
      .slice(0, 5);
  }, [teacherSearch, teachers, selectedTeacher]);

  const resetForm = () => {
    setTeacherSearch('');
    setSelectedTeacher(null);
    setTargetDate(tomorrowStr);
    setPeriodSelection('All Day');
    setCustomPeriod('');
    setSourceType('in_class');
    setNotes('');
    setErrorMessage(null);
    setIsSubmitting(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSelectTeacher = (teacher: Teacher) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedTeacher(teacher);
    setTeacherSearch(teacher.name);
  };

  const handleClearTeacher = () => {
    setSelectedTeacher(null);
    setTeacherSearch('');
  };

  // Quick date chips
  const quickDates = [
    { label: 'Tomorrow', date: format(addDays(new Date(), 1), 'yyyy-MM-dd') },
    { label: format(addDays(new Date(), 2), 'EEE (M/d)'), date: format(addDays(new Date(), 2), 'yyyy-MM-dd') },
    { label: format(addDays(new Date(), 3), 'EEE (M/d)'), date: format(addDays(new Date(), 3), 'yyyy-MM-dd') },
  ];

  // Quick period chips
  const quickPeriods = ['All Day', 'Periods 1-3', 'Periods 4-6', 'Periods 7-9', 'IGS', 'Custom'];

  const handleSubmit = async () => {
    setErrorMessage(null);

    const teacherName = selectedTeacher ? selectedTeacher.name : teacherSearch.trim();
    if (!teacherName) {
      setErrorMessage('Please select or enter the teacher name.');
      return;
    }

    if (!targetDate) {
      setErrorMessage('Please specify the date of the absence.');
      return;
    }

    const periodsImpacted = periodSelection === 'Custom' ? customPeriod.trim() : periodSelection;
    if (!periodsImpacted) {
      setErrorMessage('Please enter the periods impacted.');
      return;
    }

    if (!user?.id) {
      setErrorMessage('You must be signed in to post an absence.');
      return;
    }

    setIsSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const result = await createAbsenceBoardPost(
        {
          teacherId: selectedTeacher?.id || null,
          teacherName,
          targetDate,
          periodsImpacted,
          sourceType,
          notes: notes.trim() || undefined,
        },
        user.id
      );

      if (!result.success) {
        setErrorMessage(result.error || 'Failed to submit post.');
        setIsSubmitting(false);
        return;
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await refreshBoardPosts();
      onPostCreated?.();
      handleClose();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unexpected error submitting post.');
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.borderLight }]}>
            <View>
              <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Report Future Absence</Text>
              <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                Share an announced absence with BCA peers
              </Text>
            </View>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
            {errorMessage && (
              <View style={[styles.errorContainer, { backgroundColor: colors.absentBg, borderColor: colors.absentBorder }]}>
                <Ionicons name="alert-circle" size={16} color={colors.absent} style={{ marginRight: 6 }} />
                <Text style={[styles.errorText, { color: colors.absentText }]}>{errorMessage}</Text>
              </View>
            )}

            {/* 1. Teacher Name */}
            <View style={styles.fieldSection}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>TEACHER</Text>
              <View style={[styles.inputWrapper, { backgroundColor: colors.searchBg, borderColor: colors.border }]}>
                <Ionicons name="person-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.textPrimary }]}
                  placeholder="Search teacher name..."
                  placeholderTextColor={colors.textMuted}
                  value={teacherSearch}
                  onChangeText={text => {
                    setTeacherSearch(text);
                    if (selectedTeacher && text !== selectedTeacher.name) {
                      setSelectedTeacher(null);
                    }
                  }}
                  autoCorrect={false}
                />
                {selectedTeacher ? (
                  <TouchableOpacity onPress={handleClearTeacher} style={styles.clearIcon}>
                    <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* Suggestions dropdown */}
              {teacherSuggestions.length > 0 && (
                <View style={[styles.suggestionsBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  {teacherSuggestions.map(t => (
                    <TouchableOpacity
                      key={t.id}
                      style={[styles.suggestionItem, { borderBottomColor: colors.borderLight }]}
                      onPress={() => handleSelectTeacher(t)}
                    >
                      <Text style={[styles.suggestionText, { color: colors.textPrimary }]}>{t.name}</Text>
                      <Ionicons name="add" size={16} color={colors.primary} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* 2. Target Date */}
            <View style={styles.fieldSection}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>DATE OF ABSENCE</Text>
              <View style={styles.chipsRow}>
                {quickDates.map(item => {
                  const isSelected = targetDate === item.date;
                  return (
                    <TouchableOpacity
                      key={item.date}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: isSelected ? colors.primary : colors.surfaceSubtle,
                          borderColor: isSelected ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setTargetDate(item.date);
                      }}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: isSelected ? '#FFFFFF' : colors.textPrimary },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <View style={[styles.inputWrapper, { backgroundColor: colors.searchBg, borderColor: colors.border, marginTop: 8 }]}>
                <Ionicons name="calendar-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.textPrimary }]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textMuted}
                  value={targetDate}
                  onChangeText={setTargetDate}
                />
              </View>
            </View>

            {/* 3. Periods Impacted */}
            <View style={styles.fieldSection}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>PERIODS IMPACTED</Text>
              <View style={styles.chipsRow}>
                {quickPeriods.map(p => {
                  const isSelected = periodSelection === p;
                  return (
                    <TouchableOpacity
                      key={p}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: isSelected ? colors.primary : colors.surfaceSubtle,
                          borderColor: isSelected ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setPeriodSelection(p);
                      }}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: isSelected ? '#FFFFFF' : colors.textPrimary },
                        ]}
                      >
                        {p}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {periodSelection === 'Custom' && (
                <View style={[styles.inputWrapper, { backgroundColor: colors.searchBg, borderColor: colors.border, marginTop: 8 }]}>
                  <TextInput
                    style={[styles.input, { color: colors.textPrimary }]}
                    placeholder="e.g. Periods 1-2, 7"
                    placeholderTextColor={colors.textMuted}
                    value={customPeriod}
                    onChangeText={setCustomPeriod}
                  />
                </View>
              )}
            </View>

            {/* 4. Announcement Source */}
            <View style={styles.fieldSection}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>HOW DID YOU HEAR ABOUT THIS?</Text>
              <View style={styles.chipsRow}>
                {[
                  { type: 'in_class' as const, label: 'In-Class Announcement' },
                  { type: 'schoology' as const, label: 'Schoology' },
                  { type: 'email' as const, label: 'Email' },
                  { type: 'other' as const, label: 'Other' },
                ].map(item => {
                  const isSelected = sourceType === item.type;
                  return (
                    <TouchableOpacity
                      key={item.type}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: isSelected ? colors.primary : colors.surfaceSubtle,
                          borderColor: isSelected ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setSourceType(item.type);
                      }}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: isSelected ? '#FFFFFF' : colors.textPrimary },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* 5. Optional Note */}
            <View style={styles.fieldSection}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>OPTIONAL NOTE (MAX 280 CHARS)</Text>
              <View style={[styles.inputWrapper, { backgroundColor: colors.searchBg, borderColor: colors.border, height: 72 }]}>
                <TextInput
                  style={[styles.input, { color: colors.textPrimary, height: '100%', textAlignVertical: 'top', paddingTop: 8 }]}
                  placeholder="e.g. Field trip with 10th graders, or sub in room 124"
                  placeholderTextColor={colors.textMuted}
                  value={notes}
                  onChangeText={setNotes}
                  maxLength={280}
                  multiline
                />
              </View>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[
                styles.submitButton,
                { backgroundColor: colors.primary, opacity: isSubmitting ? 0.7 : 1 },
              ]}
              onPress={handleSubmit}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.submitButtonText}>Submit to Absence Board</Text>
              )}
            </TouchableOpacity>

            <View style={{ height: 32 }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12.5,
    marginTop: 2,
  },
  closeButton: {
    padding: 6,
  },
  formContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 14,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: '500',
    flex: 1,
  },
  fieldSection: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginLeft: 2,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  clearIcon: {
    padding: 4,
  },
  suggestionsBox: {
    marginTop: 4,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  suggestionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  submitButton: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
