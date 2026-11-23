import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';

export interface EditableHabit {
  id: string;
  name: string;
  description?: string;
  category: string;
  frequency: string;
  duration: number;
  remindTime?: string;
}

interface EditHabitModalProps {
  visible: boolean;
  habit: EditableHabit | null;
  onClose: () => void;
  onSave: (updated: EditableHabit) => Promise<void>;
}

const CATEGORIES = ['Study', 'Reading', 'Fitness', 'Wellness', 'Personal Growth', 'Other'];
const FREQUENCIES = ['Daily', 'Weekdays', 'Weekly'];
const REMINDER_PRESETS = ['', '08:00', '12:30', '18:00', '21:00'];

export function EditHabitModal({ visible, habit, onClose, onSave }: EditHabitModalProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('General');
  const [frequency, setFrequency] = useState('Daily');
  const [duration, setDuration] = useState('20');
  const [remindTime, setRemindTime] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible && habit) {
      setTitle(habit.name);
      setDescription(habit.description || '');
      setCategory(habit.category || 'General');
      setFrequency(habit.frequency || 'Daily');
      setDuration(String(habit.duration || 20));
      setRemindTime(habit.remindTime || '');
    }
  }, [visible, habit]);

  const handleSavePress = async () => {
    if (!habit || title.trim().length < 2) return;
    setSaving(true);
    try {
      await onSave({
        id: habit.id,
        name: title.trim(),
        description: description.trim(),
        category,
        frequency,
        duration: Math.max(1, Math.min(1440, Number(duration) || 20)),
        remindTime: remindTime.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.containerBg, borderColor: colors.border },
          ]}
        >
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="create-outline" size={20} color={colors.primary} />
              <Text style={[styles.title, { color: colors.text }]}>
                {String(t('habits.editTitle', { defaultValue: 'Alışkanlığı Düzenle' }))}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: colors.badgeBg }]}
              onPress={onClose}
            >
              <Ionicons name="close" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 460 }}>
            <Text style={[styles.label, { color: colors.text }]}>
              {String(t('addHabit.habitTitle'))}
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.cardInnerBg,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              value={title}
              onChangeText={setTitle}
              maxLength={60}
            />

            <Text style={[styles.label, { color: colors.text }]}>
              {String(t('addHabit.habitDesc'))}
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.cardInnerBg,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              value={description}
              onChangeText={setDescription}
              maxLength={160}
            />

            <Text style={[styles.label, { color: colors.text }]}>
              {String(t('addHabit.category'))}
            </Text>
            <View style={styles.pillWrap}>
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: active ? colors.primary : colors.cardInnerBg,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => setCategory(cat)}
                  >
                    <Text style={[styles.pillText, { color: active ? '#ffffff' : colors.textMuted }]}>
                      {String(t(`categories.${cat}`, { defaultValue: cat }))}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.text }]}>
              {String(t('addHabit.frequency'))}
            </Text>
            <View style={styles.rowGap}>
              {FREQUENCIES.map((freq) => {
                const active = frequency === freq;
                return (
                  <TouchableOpacity
                    key={freq}
                    style={[
                      styles.freqPill,
                      {
                        backgroundColor: active ? colors.primary : colors.cardInnerBg,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => setFrequency(freq)}
                  >
                    <Text style={[styles.pillText, { color: active ? '#ffffff' : colors.textMuted }]}>
                      {String(t(`frequencies.${freq}`, { defaultValue: freq }))}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.text }]}>
              {String(t('addHabit.dailyTarget'))}
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.cardInnerBg,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              keyboardType="number-pad"
              value={duration}
              onChangeText={setDuration}
            />

            <Text style={[styles.label, { color: colors.text }]}>
              {String(t('habits.reminderLabel', { defaultValue: 'Günlük Hatırlatma' }))}
            </Text>
            <View style={styles.pillWrap}>
              {REMINDER_PRESETS.map((preset) => {
                const active = remindTime === preset;
                return (
                  <TouchableOpacity
                    key={preset || 'off'}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: active ? '#10b981' : colors.cardInnerBg,
                        borderColor: active ? '#10b981' : colors.border,
                      },
                    ]}
                    onPress={() => setRemindTime(preset)}
                  >
                    <Text style={[styles.pillText, { color: active ? '#ffffff' : colors.textMuted }]}>
                      {preset || String(t('habits.reminderOff', { defaultValue: 'Kapalı' }))}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: colors.primary }]}
            onPress={handleSavePress}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.saveBtnText}>
                {String(t('habits.saveChanges', { defaultValue: 'Değişiklikleri Kaydet' }))}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    borderWidth: 1,
    borderRadius: 20,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  rowGap: {
    flexDirection: 'row',
    gap: 8,
  },
  pill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  freqPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  saveBtn: {
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
