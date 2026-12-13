// serves: REQ-005
// POST /habits
// POST /ai/suggest-habits
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { getAuthToken } from '@/constants/auth';
import { useTheme } from '../context/ThemeContext';
import { scheduleHabitReminder } from '../utils/notifications';
import { useFocusSession } from '../context/FocusContext';

const SERVER_URL = process.env.EXPO_PUBLIC_API_URL || 'https://aiasd-project-hlx6.onrender.com';

const CATEGORIES = [
  { value: 'Study', tr: 'Ders / Çalışma', en: 'Study', de: 'Lernen', ar: 'دراسة', fr: 'Étude' },
  { value: 'Reading', tr: 'Okuma', en: 'Reading', de: 'Lesen', ar: 'قراءة', fr: 'Lecture' },
  { value: 'Fitness', tr: 'Spor / Fitness', en: 'Fitness', de: 'Fitness', ar: 'لياقة', fr: 'Fitness' },
  { value: 'Wellness', tr: 'Sağlık / Yaşam', en: 'Wellness', de: 'Wohlbefinden', ar: 'صحة', fr: 'Bien-être' },
  { value: 'Personal Growth', tr: 'Kişisel Gelişim', en: 'Personal Growth', de: 'Persönlich', ar: 'تطوير الذات', fr: 'Développement' },
  { value: 'Other', tr: 'Diğer', en: 'Other', de: 'Sonstiges', ar: 'أخرى', fr: 'Autre' },
];

const FREQUENCIES = [
  { value: 'Daily', tr: 'Her gün', en: 'Every day', de: 'Täglich', ar: 'يومياً', fr: 'Tous les jours' },
  { value: 'Weekdays', tr: 'Hafta içi', en: 'Weekdays', de: 'Werktags', ar: 'أيام الأسبوع', fr: 'Jours ouvrés' },
  { value: 'Weekly', tr: 'Haftada bir', en: 'Once a week', de: 'Wöchentlich', ar: 'أسبوعياً', fr: 'Une fois/sem.' },
];

interface SuggestedHabit {
  title: string;
  description: string;
  category: string;
  frequency: string;
  duration: number;
}

export default function CreateHabitScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { t, i18n } = useTranslation();

  const rawLang = (i18n.language || 'tr').slice(0, 2).toLowerCase();
  const lang = (['tr', 'en', 'de', 'ar', 'fr'].includes(rawLang)
    ? rawLang
    : 'tr') as 'tr' | 'en' | 'de' | 'ar' | 'fr';

  // AI Habit Wizard State
  const [aiGoal, setAiGoal] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<SuggestedHabit[]>([]);
  const [addingIndex, setAddingIndex] = useState<number | null>(null);
  const [addedIndices, setAddedIndices] = useState<number[]>([]);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Fitness');
  const [frequency, setFrequency] = useState('Daily');
  const [duration, setDuration] = useState('30');
  const [remindTime, setRemindTime] = useState('');
  const { triggerTestAlarm } = useFocusSession();

  const [titleError, setTitleError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTitleChange = (text: string) => {
    setTitle(text);
    if (titleError) setTitleError('');
  };

  const handleGenerateSuggestions = async () => {
    const trimmedGoal = aiGoal.trim();
    if (trimmedGoal.length < 3) {
      Alert.alert(
        String(t('addHabit.wizardTitle', { defaultValue: 'AI Alışkanlık Sihirbazı' })),
        String(t('addHabit.goalPlaceholder'))
      );
      return;
    }

    setAiLoading(true);
    setAddedIndices([]);
    try {
      const token = getAuthToken();
      const res = await fetch(`${SERVER_URL}/ai/suggest-habits`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          goal: trimmedGoal,
          language: lang,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        Alert.alert('Hata', errData.detail || 'AI önerileri oluşturulamadı.');
        return;
      }

      const data = await res.json();
      setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
    } catch {
      Alert.alert('Hata', 'Sunucuya bağlanılamadı.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleApplySuggestionToForm = (item: SuggestedHabit) => {
    setTitle(item.title);
    setDescription(item.description);
    setCategory(item.category);
    setFrequency(item.frequency);
    setDuration(String(item.duration));
    if (titleError) setTitleError('');
  };

  const handleQuickAddSuggestion = async (item: SuggestedHabit, idx: number) => {
    const token = getAuthToken();
    if (!token) {
      Alert.alert('Oturum Gerekli', 'Alışkanlık eklemek için lütfen giriş yapın.');
      return;
    }

    setAddingIndex(idx);
    try {
      const res = await fetch(`${SERVER_URL}/habits`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: item.title.trim(),
          description: item.description.trim(),
          category: item.category,
          frequency: item.frequency,
          duration: Number(item.duration) || 20,
          remind_time: remindTime,
        }),
      });

      if (res.ok || res.status === 201) {
        setAddedIndices((prev) => [...prev, idx]);
        Alert.alert(
          String(t('addHabit.savedTitle', { defaultValue: 'Kaydedildi' })),
          `"${item.title}"`
        );
      } else {
        const errData = await res.json().catch(() => ({}));
        Alert.alert('Hata', errData.detail || 'Alışkanlık kaydedilemedi.');
      }
    } catch {
      Alert.alert('Hata', 'Sunucuya bağlanılamadı.');
    } finally {
      setAddingIndex(null);
    }
  };

  const handleSubmit = async () => {
    const trimmedTitle = title.trim();
    const durationNum = Number(duration);

    if (trimmedTitle.length < 2) {
      setTitleError('En az 2 karakter içeren bir alışkanlık adı girin.');
      return;
    }

    if (!Number.isInteger(durationNum) || durationNum < 1 || durationNum > 1440) {
      Alert.alert('Hata', 'Günlük hedef 1 ile 1440 dakika arasında olmalıdır.');
      return;
    }

    const token = getAuthToken();
    if (!token) {
      Alert.alert('Oturum Gerekli', 'Alışkanlık eklemek için lütfen giriş yapın.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${SERVER_URL}/habits`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: trimmedTitle,
          description: description.trim(),
          category,
          frequency,
          duration: durationNum,
          remind_time: remindTime,
        }),
      });

      if (res.ok || res.status === 201) {
        const created = await res.json().catch(() => ({}));
        if (remindTime && created?.id) {
          await scheduleHabitReminder(String(created.id), trimmedTitle, remindTime);
        }
        setTitle('');
        setDescription('');
        setRemindTime('');
        Alert.alert(
          String(t('addHabit.savedTitle', { defaultValue: 'Kaydedildi' })),
          `"${trimmedTitle}"`,
          [{ text: 'OK', onPress: () => router.push('/habits') }]
        );
      } else {
        const errData = await res.json().catch(() => ({}));
        Alert.alert('Hata', errData.detail || 'Alışkanlık kaydedilemedi.');
      }
    } catch {
      Alert.alert('Hata', 'Sunucuya bağlanılamadı.');
    } finally {
      setLoading(false);
    }
  };

  const getCategoryLabel = (val: string) => {
    const found = CATEGORIES.find((c) => c.value === val);
    return found ? found[lang] : val;
  };

  const getFrequencyLabel = (val: string) => {
    const found = FREQUENCIES.find((f) => f.value === val);
    return found ? found[lang] : val;
  };

  return (
    <ScrollView
      style={[styles.scrollWrapper, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.outerContainer}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: colors.containerBg, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.brand, { color: colors.primary }]}>HabitTribe</Text>
        <Text style={[styles.eyebrow, { color: colors.textMuted }]}>
          {String(t('addHabit.eyebrow'))}
        </Text>
        <Text style={[styles.title, { color: colors.text }]}>
          {String(t('addHabit.title'))}
        </Text>
        <Text style={[styles.description, { color: colors.textMuted }]}>
          {String(t('addHabit.description'))}
        </Text>

        {/* AI HABIT WIZARD CARD */}
        <View
          style={[
            styles.wizardCard,
            {
              backgroundColor: isDark ? 'rgba(99, 102, 241, 0.12)' : '#eef2ff',
              borderColor: isDark ? 'rgba(99, 102, 241, 0.35)' : '#c7d2fe',
            },
          ]}
        >
          <View style={styles.wizardHeader}>
            <View style={[styles.wizardIconBadge, { backgroundColor: colors.primary }]}>
              <Ionicons name="sparkles" size={16} color="#ffffff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.wizardTitle, { color: colors.text }]}>
                {String(t('addHabit.wizardTitle', { defaultValue: 'AI Alışkanlık Sihirbazı' }))}
              </Text>
              <Text style={[styles.wizardSubtitle, { color: colors.textMuted }]}>
                {String(
                  t('addHabit.wizardSubtitle', {
                    defaultValue: 'Hedefini yaz, AI senin için 3 kişisel alışkanlık planlasın',
                  })
                )}
              </Text>
            </View>
          </View>

          <TextInput
            style={[
              styles.wizardInput,
              {
                backgroundColor: colors.containerBg,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            placeholder={String(t('addHabit.goalPlaceholder'))}
            placeholderTextColor={colors.textMuted}
            value={aiGoal}
            onChangeText={setAiGoal}
            maxLength={160}
          />

          <TouchableOpacity
            style={[styles.wizardBtn, { backgroundColor: colors.primary }]}
            onPress={handleGenerateSuggestions}
            disabled={aiLoading}
            activeOpacity={0.85}
          >
            {aiLoading ? (
              <View style={styles.wizardBtnContent}>
                <ActivityIndicator size="small" color="#ffffff" />
                <Text style={styles.wizardBtnText}>
                  {String(t('addHabit.generatingBtn', { defaultValue: 'Planlanıyor...' }))}
                </Text>
              </View>
            ) : (
              <View style={styles.wizardBtnContent}>
                <Ionicons name="sparkles-outline" size={16} color="#ffffff" />
                <Text style={styles.wizardBtnText}>
                  {String(t('addHabit.generateBtn', { defaultValue: 'AI ile Planla' }))}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {suggestions.length > 0 && (
            <View style={styles.suggestionsWrap}>
              <Text style={[styles.suggestionsHeading, { color: colors.text }]}>
                {String(t('addHabit.suggestionsTitle', { defaultValue: 'Önerilen Alışkanlıklar' }))}
              </Text>

              {suggestions.map((item, idx) => {
                const isAdded = addedIndices.includes(idx);
                const isAdding = addingIndex === idx;
                return (
                  <View
                    key={`${item.title}-${idx}`}
                    style={[
                      styles.suggestionCard,
                      {
                        backgroundColor: colors.containerBg,
                        borderColor: isAdded ? '#10b981' : colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.suggestionTitle, { color: colors.text }]}>
                      {item.title}
                    </Text>
                    {item.description ? (
                      <Text style={[styles.suggestionDesc, { color: colors.textMuted }]}>
                        {item.description}
                      </Text>
                    ) : null}

                    <View style={styles.suggestionMetaRow}>
                      <View
                        style={[
                          styles.metaPill,
                          { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
                        ]}
                      >
                        <Ionicons name="pricetag-outline" size={11} color={colors.primary} />
                        <Text style={[styles.metaPillText, { color: colors.text }]}>
                          {getCategoryLabel(item.category)}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.metaPill,
                          { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
                        ]}
                      >
                        <Ionicons name="repeat-outline" size={12} color={colors.primary} />
                        <Text style={[styles.metaPillText, { color: colors.text }]}>
                          {getFrequencyLabel(item.frequency)}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.metaPill,
                          { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
                        ]}
                      >
                        <Ionicons name="time-outline" size={12} color="#10b981" />
                        <Text style={[styles.metaPillText, { color: colors.text }]}>
                          {item.duration} {String(t('addHabit.minSuffix', { defaultValue: 'dk' }))}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.suggestionActions}>
                      <TouchableOpacity
                        style={[
                          styles.fillFormBtn,
                          { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
                        ]}
                        onPress={() => handleApplySuggestionToForm(item)}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="create-outline" size={14} color={colors.text} />
                        <Text style={[styles.fillFormBtnText, { color: colors.text }]}>
                          {String(t('addHabit.fillFormBtn', { defaultValue: 'Forma Aktar' }))}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.quickAddBtn,
                          {
                            backgroundColor: isAdded
                              ? 'rgba(16, 185, 129, 0.18)'
                              : '#10b981',
                          },
                        ]}
                        onPress={() => handleQuickAddSuggestion(item, idx)}
                        disabled={isAdded || isAdding}
                        activeOpacity={0.8}
                      >
                        {isAdding ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <>
                            <Ionicons
                              name={isAdded ? 'checkmark-circle' : 'add-circle-outline'}
                              size={15}
                              color={isAdded ? '#10b981' : '#ffffff'}
                            />
                            <Text
                              style={[
                                styles.quickAddBtnText,
                                { color: isAdded ? '#10b981' : '#ffffff' },
                              ]}
                            >
                              {isAdded
                                ? String(t('addHabit.addedBtn', { defaultValue: 'Eklendi' }))
                                : String(t('addHabit.quickAddBtn', { defaultValue: 'Hemen Ekle' }))}
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* Habit Title */}
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>
            {String(t('addHabit.habitTitle'))}
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.cardInnerBg,
                borderColor: titleError ? '#ef4444' : colors.border,
                color: colors.text,
              },
            ]}
            placeholder={String(t('addHabit.habitPlaceholder'))}
            placeholderTextColor={colors.textMuted}
            value={title}
            onChangeText={handleTitleChange}
            maxLength={60}
          />
          {titleError ? <Text style={styles.errorMessage}>{titleError}</Text> : null}
        </View>

        {/* Description */}
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>
            {String(t('addHabit.habitDesc'))}
          </Text>
          <TextInput
            style={[
              styles.input,
              styles.textArea,
              {
                backgroundColor: colors.cardInnerBg,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            placeholder={String(t('addHabit.descPlaceholder'))}
            placeholderTextColor={colors.textMuted}
            value={description}
            onChangeText={setDescription}
            maxLength={200}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>

        {/* Category Selection */}
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>
            {String(t('addHabit.category'))}
          </Text>
          <View style={styles.chipGrid}>
            {CATEGORIES.map((cat) => {
              const selected = category === cat.value;
              return (
                <TouchableOpacity
                  key={cat.value}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? colors.primary : colors.cardBg,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setCategory(cat.value)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? '#ffffff' : colors.textMuted },
                    ]}
                  >
                    {cat[lang]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Frequency Selection */}
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>
            {String(t('addHabit.frequency'))}
          </Text>
          <View style={styles.frequencyRow}>
            {FREQUENCIES.map((freq) => {
              const selected = frequency === freq.value;
              return (
                <TouchableOpacity
                  key={freq.value}
                  style={[
                    styles.freqButton,
                    {
                      backgroundColor: selected
                        ? isDark
                          ? 'rgba(99, 102, 241, 0.2)'
                          : '#eef2ff'
                        : colors.cardInnerBg,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setFrequency(freq.value)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.freqText,
                      {
                        color: selected
                          ? isDark
                            ? '#818cf8'
                            : '#4f46e5'
                          : colors.textMuted,
                        fontWeight: selected ? '700' : '600',
                      },
                    ]}
                  >
                    {freq[lang]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Target Duration */}
        <View style={styles.formGroup}>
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
        </View>

        {/* Daily Reminder */}
        <View style={styles.formGroup}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <Ionicons name="notifications-outline" size={16} color={colors.primary} />
            <Text style={[styles.label, { color: colors.text, marginBottom: 0 }]}>
              {String(t('habits.reminderLabel', { defaultValue: 'Günlük Hatırlatma' }))}
            </Text>
          </View>
          <View style={styles.chipGrid}>
            {['', '08:00', '12:30', '18:00', '21:00'].map((slot) => {
              const selected = remindTime === slot;
              return (
                <TouchableOpacity
                  key={slot || 'none'}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? '#10b981' : colors.cardBg,
                      borderColor: selected ? '#10b981' : colors.border,
                    },
                  ]}
                  onPress={() => setRemindTime(slot)}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? '#ffffff' : colors.textMuted },
                    ]}
                  >
                    {slot || String(t('habits.reminderOff', { defaultValue: 'Kapalı' }))}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <TextInput
              style={[
                styles.input,
                {
                  flex: 1,
                  minHeight: 42,
                  backgroundColor: colors.cardInnerBg,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              placeholder={String(t('alarm.customTimePlaceholder', { defaultValue: 'Özel saat (Orn: 14:45)' }))}
              placeholderTextColor={colors.textMuted}
              value={remindTime}
              onChangeText={setRemindTime}
              maxLength={5}
            />
            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 14,
                borderRadius: 11,
                backgroundColor: 'rgba(99, 102, 241, 0.16)',
                borderWidth: 1,
                borderColor: colors.primary,
              }}
              onPress={triggerTestAlarm}
              activeOpacity={0.8}
            >
              <Ionicons name="volume-high-outline" size={16} color={colors.primary} />
              <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
                {String(t('alarm.testBtn', { defaultValue: 'Alarmı Test Et' }))}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Form Actions */}
        <View style={styles.formActions}>
          <TouchableOpacity
            style={[
              styles.button,
              {
                backgroundColor: colors.cardInnerBg,
                borderWidth: 1,
                borderColor: colors.border,
              },
            ]}
            onPress={() => router.push('/habits')}
          >
            <Text style={[styles.buttonSecondaryText, { color: colors.textMuted }]}>
              {String(t('addHabit.cancel'))}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.primary }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonPrimaryText}>{String(t('addHabit.save'))}</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Back Link */}
        <TouchableOpacity onPress={() => router.push('/home')}>
          <Text style={[styles.backLink, { color: colors.primary }]}>
            {String(t('addHabit.back'))}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollWrapper: {
    flex: 1,
  },
  outerContainer: {
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 560,
    padding: 28,
    borderRadius: 20,
    borderWidth: 1,
  },
  brand: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 24,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  description: {
    fontSize: 14,
    marginTop: 8,
    marginBottom: 20,
    lineHeight: 20,
  },
  wizardCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  wizardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  wizardIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wizardTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  wizardSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  wizardInput: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    fontSize: 13,
    marginBottom: 10,
  },
  wizardBtn: {
    minHeight: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wizardBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  wizardBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  suggestionsWrap: {
    marginTop: 14,
    gap: 10,
  },
  suggestionsHeading: {
    fontSize: 13,
    fontWeight: '700',
  },
  suggestionCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  suggestionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  suggestionDesc: {
    fontSize: 12,
    marginTop: 4,
    lineHeight: 17,
  },
  suggestionMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  metaPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  suggestionActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  fillFormBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1,
  },
  fillFormBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  quickAddBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 9,
  },
  quickAddBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  textArea: {
    minHeight: 90,
    paddingTop: 12,
  },
  errorMessage: {
    fontSize: 12,
    color: '#ef4444',
    marginTop: 6,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  frequencyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  freqButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  freqText: {
    fontSize: 12,
  },
  formActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
    marginBottom: 20,
  },
  button: {
    flex: 1,
    minHeight: 48,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPrimaryText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  buttonSecondaryText: {
    fontSize: 14,
    fontWeight: '700',
  },
  backLink: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
});