// serves: REQ-003, REQ-004
// GET /habits
// POST /habits/{id}/check-in
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { getAuthToken } from '@/constants/auth';
import { useTheme } from '../context/ThemeContext';

const SERVER_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

interface HabitItem {
  id: string;
  icon?: string;
  name: string;
  description?: string;
  streak: number;
  completed: boolean;
}

const EXPLORE_TITLE_TO_ID: Record<string, string> = {
  '30 min morning walk': 'exp-1',
  '30 dakika sabah y?r?y???': 'exp-1',
  '30 min. morgenspaziergang': 'exp-1',
  'marche matinale de 30 min': 'exp-1',
  'read 20 pages': 'exp-2',
  '20 sayfa kitap oku': 'exp-2',
  '20 seiten lesen': 'exp-2',
  'lire 20 pages': 'exp-2',
  'deep work focus session': 'exp-3',
  'derin odaklanma ?al??mas?': 'exp-3',
  'deep-work-fokussitzung': 'exp-3',
  'session de travail profond': 'exp-3',
  'drink 2l water': 'exp-4',
  '2 litre su i?': 'exp-4',
  '2 liter wasser trinken': 'exp-4',
  "boire 2 l d'eau": 'exp-4',
  '10 min mindfulness & breathing': 'exp-5',
  '10 dakika nefes ve fark?ndal?k': 'exp-5',
  '10 min. achtsamkeit & atmung': 'exp-5',
  '10 min de pleine conscience': 'exp-5',
};
const localizeHabitTitle = (rawTitle: string, t: any) => {
  const key = EXPLORE_TITLE_TO_ID[(rawTitle || '').trim().toLowerCase()];
  return key ? t(`explore.items.${key}`, rawTitle) : rawTitle;
};

export default function HabitsScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();

  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchHabits = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const token = getAuthToken();
      if (!token) {
        setHabits([]);
        setErrorMsg('401');
        return;
      }

      const res = await fetch(`${SERVER_URL}/habits`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      const rawList = Array.isArray(data) ? data : data.habits || data.items || [];
      const mapped: HabitItem[] = rawList.map((h: any) => ({
        id: String(h.id),
        icon: h.icon || '🎯',
        name: h.title || h.name || 'Habit',
        description: h.description || `${h.frequency || 'Daily'} • ${h.duration || 15} min`,
        streak: Number(h.streak ?? h.current_streak ?? 0),
        completed: Boolean(h.completed ?? h.completed_today ?? false),
      }));
      setHabits(mapped);
    } catch (err: any) {
      setHabits([]);
      setErrorMsg(err?.message || 'Error');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchHabits();
    }, [fetchHabits])
  );

  const totalCount = habits.length;
  const completedCount = habits.filter((h) => h.completed).length;
  const activeStreaksCount = habits.filter((h) => h.streak > 0).length;

  const handleMarkComplete = async (habitId: string) => {
    const habit = habits.find((h) => h.id === habitId);
    if (!habit || habit.completed) return;

    const token = getAuthToken();
    if (!token) {
      Alert.alert(t('tabs.profile'), '401');
      return;
    }

    setHabits((prev) =>
      prev.map((h) =>
        h.id === habitId ? { ...h, completed: true, streak: h.streak + 1 } : h
      )
    );

    try {
      const res = await fetch(`${SERVER_URL}/habits/${habitId}/check-in`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        throw new Error('Check-in failed');
      }
    } catch (err: any) {
      setHabits((prev) =>
        prev.map((h) =>
          h.id === habitId
            ? { ...h, completed: false, streak: Math.max(0, h.streak - 1) }
            : h
        )
      );
      Alert.alert('Error', err?.message || 'Error');
    }
  };

  return (
    <ScrollView
      style={[styles.scrollWrapper, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.outerContainer}
    >
      <View style={styles.container}>
        {/* PAGE HEADER */}
        <View style={styles.pageHeader}>
          <View style={styles.headerLeft}>
            <Text style={[styles.eyebrow, { color: colors.textMuted }]}>
              {t('habits.eyebrow')}
            </Text>
            <Text style={[styles.title, { color: colors.text }]}>
              {t('habits.title')}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {t('habits.subtitle')}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/add_habit')}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryButtonPlus}>+</Text>
            <Text style={styles.primaryButtonText}>{t('habits.addNew')}</Text>
          </TouchableOpacity>
        </View>

        {/* STATS GRID */}
        <View style={styles.statsGrid}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.containerBg, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>
              {t('habits.totalHabits')}
            </Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{totalCount}</Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.containerBg, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>
              {t('habits.completedToday')}
            </Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{completedCount}</Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.containerBg, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>
              {t('habits.activeStreaks')}
            </Text>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {activeStreaksCount}
            </Text>
          </View>
        </View>

        {/* TODAY'S ROUTINE SECTION */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('habits.todaysRoutine')}
          </Text>
          <View
            style={[
              styles.habitCountBadge,
              {
                backgroundColor: isDark
                  ? 'rgba(99, 102, 241, 0.2)'
                  : '#e9eaff',
              },
            ]}
          >
            <Text
              style={[
                styles.habitCountText,
                { color: isDark ? '#a5b4fc' : '#4338ca' },
              ]}
            >
              {totalCount}
            </Text>
          </View>
        </View>

        {/* HABIT LIST */}
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : errorMsg ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.containerBg, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>{errorMsg}</Text>
            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: colors.primary }]}
              onPress={fetchHabits}
            >
              <Text style={styles.primaryButtonText}>{t('explore.retry')}</Text>
            </TouchableOpacity>
          </View>
        ) : habits.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.containerBg, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {t('home.noHabits')}
            </Text>
          </View>
        ) : (
          <View style={styles.habitList}>
            {habits.map((item) => (
              <View
                key={item.id}
                style={[
                  styles.habitCard,
                  { backgroundColor: colors.containerBg, borderColor: colors.border },
                ]}
              >
                <View style={styles.habitInfo}>
                  <View
                    style={[
                      styles.habitIconContainer,
                      {
                        backgroundColor: isDark
                          ? 'rgba(99, 102, 241, 0.16)'
                          : '#eef2ff',
                      },
                    ]}
                  >
                    <Text style={styles.habitIconEmoji}>{item.icon}</Text>
                  </View>

                  <View style={styles.habitTextContent}>
                    <Text style={[styles.habitName, { color: colors.text }]}>
                      {item.name}
                    </Text>
                    <Text style={[styles.habitDescription, { color: colors.textMuted }]}>
                      {item.description}
                    </Text>

                    <View style={styles.habitMeta}>
                      <Text style={styles.streakText}>
                        🔥 {item.streak} {t('home.days')}
                      </Text>
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: colors.badgeBg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            { color: colors.textMuted },
                          ]}
                        >
                          {item.completed
                            ? t('habits.completedToday')
                            : t('habits.todaysRoutine')}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  style={[
                    styles.completeButton,
                    {
                      backgroundColor: item.completed
                        ? isDark
                          ? 'rgba(16, 185, 129, 0.2)'
                          : '#dcfce7'
                        : isDark
                        ? 'rgba(99, 102, 241, 0.2)'
                        : '#eef2ff',
                    },
                  ]}
                  onPress={() => handleMarkComplete(item.id)}
                  disabled={item.completed}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.completeButtonText,
                      {
                        color: item.completed
                          ? isDark
                            ? '#34d399'
                            : '#166534'
                          : isDark
                          ? '#a5b4fc'
                          : '#4338ca',
                      },
                    ]}
                  >
                    {item.completed
                      ? t('habits.completedBtn')
                      : t('habits.markComplete')}
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* BOTTOM NAVIGATION */}
        <View style={[styles.bottomNavigation, { borderTopColor: colors.border }]}>
          <TouchableOpacity
            style={[
              styles.secondaryButton,
              { backgroundColor: colors.containerBg, borderColor: colors.border },
            ]}
            onPress={() => router.push('/home')}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.text }]}>
              {t('habits.dashboard')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.secondaryButton,
              { backgroundColor: colors.containerBg, borderColor: colors.border },
            ]}
            onPress={() => router.push('/add_habit')}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.text }]}>
              {t('habits.addHabit')}
            </Text>
          </TouchableOpacity>
        </View>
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
  container: {
    width: '100%',
    maxWidth: 600,
  },
  pageHeader: {
    marginBottom: 24,
  },
  headerLeft: {
    marginBottom: 16,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 6,
  },
  primaryButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    height: 44,
    borderRadius: 10,
    gap: 8,
  },
  primaryButtonPlus: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  habitCountBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  habitCountText: {
    fontSize: 12,
    fontWeight: '700',
  },
  centerBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 14,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  habitList: {
    gap: 12,
  },
  habitCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
  },
  habitInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    marginBottom: 16,
  },
  habitIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitIconEmoji: {
    fontSize: 22,
  },
  habitTextContent: {
    flex: 1,
  },
  habitName: {
    fontSize: 16,
    fontWeight: '700',
  },
  habitDescription: {
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  habitMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  streakText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ea580c',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  completeButton: {
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  bottomNavigation: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: 1,
  },
  secondaryButton: {
    borderWidth: 1,
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});