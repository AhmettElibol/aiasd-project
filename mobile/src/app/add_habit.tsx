// serves: REQ-005
// POST /habits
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
import { useTranslation } from 'react-i18next';
import { getAuthToken } from '@/constants/auth';
import { useTheme } from '../context/ThemeContext';

const SERVER_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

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

export default function CreateHabitScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { t, i18n } = useTranslation();

  const lang = (['tr', 'en', 'de', 'ar', 'fr'].includes(i18n.language)
    ? i18n.language
    : 'en') as 'tr' | 'en' | 'de' | 'ar' | 'fr';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Fitness');
  const [frequency, setFrequency] = useState('Daily');
  const [duration, setDuration] = useState('30');

  const [titleError, setTitleError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTitleChange = (text: string) => {
    setTitle(text);
    if (titleError) setTitleError('');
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
        }),
      });

      if (res.ok || res.status === 201) {
        setTitle('');
        setDescription('');
        Alert.alert('🎉', `"${trimmedTitle}"`, [
          { text: 'OK', onPress: () => router.push('/habits') },
        ]);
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
          {t('addHabit.eyebrow')}
        </Text>
        <Text style={[styles.title, { color: colors.text }]}>
          {t('addHabit.title')}
        </Text>
        <Text style={[styles.description, { color: colors.textMuted }]}>
          {t('addHabit.description')}
        </Text>

        {/* Habit Title */}
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>
            {t('addHabit.habitTitle')}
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
            placeholder={t('addHabit.habitPlaceholder')}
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
            {t('addHabit.habitDesc')}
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
            placeholder={t('addHabit.descPlaceholder')}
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
            {t('addHabit.category')}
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
            {t('addHabit.frequency')}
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
            {t('addHabit.dailyTarget')}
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
              {t('addHabit.cancel')}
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
              <Text style={styles.buttonPrimaryText}>{t('addHabit.save')}</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Back Link */}
        <TouchableOpacity onPress={() => router.push('/home')}>
          <Text style={[styles.backLink, { color: colors.primary }]}>
            {t('addHabit.back')}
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
    marginBottom: 24,
    lineHeight: 20,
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