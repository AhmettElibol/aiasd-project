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
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { getAuthToken } from '@/constants/auth';
import { useTheme } from '../context/ThemeContext';
import { useFocusSession } from '../context/FocusContext';
import { EditHabitModal, EditableHabit } from '../components/EditHabitModal';
import { scheduleHabitReminder, cancelHabitReminder } from '../utils/notifications';

const SERVER_URL = process.env.EXPO_PUBLIC_API_URL || 'https://aiasd-project-hlx6.onrender.com';

interface HabitItem {
  id: string;
  category: string;
  frequency: string;
  name: string;
  description?: string;
  duration: number;
  remindTime?: string;
  streak: number;
  completed: boolean;
}

const CATEGORY_ICON_MAP: Record<string, { name: keyof typeof Ionicons.glyphMap; color: string }> = {
  Study: { name: 'book', color: '#6366f1' },
  Reading: { name: 'library', color: '#8b5cf6' },
  Fitness: { name: 'barbell', color: '#f97316' },
  Wellness: { name: 'leaf', color: '#10b981' },
  'Personal Growth': { name: 'trending-up', color: '#06b6d4' },
  Other: { name: 'sparkles', color: '#eab308' },
  General: { name: 'checkmark-circle', color: '#6366f1' },
};

const EXPLORE_TITLE_TO_ID: Record<string, string> = {
  '30 min morning walk': 'exp-1',
  '30 dakika sabah yürüyüşü': 'exp-1',
  '30 min. morgenspaziergang': 'exp-1',
  'marche matinale de 30 min': 'exp-1',
  'read 20 pages': 'exp-2',
  '20 sayfa kitap oku': 'exp-2',
  '20 seiten lesen': 'exp-2',
  'lire 20 pages': 'exp-2',
  'deep work focus session': 'exp-3',
  'derin odaklanma çalışması': 'exp-3',
  'deep-work-fokussitzung': 'exp-3',
  'session de travail profond': 'exp-3',
  'drink 2l water': 'exp-4',
  '2 litre su iç': 'exp-4',
  '2 liter wasser trinken': 'exp-4',
  "boire 2 l d'eau": 'exp-4',
  '10 min mindfulness & breathing': 'exp-5',
  '10 dakika nefes ve farkındalık': 'exp-5',
  '10 min. achtsamkeit & atmung': 'exp-5',
  '10 min de pleine conscience': 'exp-5',
};

const localizeHabitTitle = (rawTitle: string, t: any): string => {
  const key = EXPLORE_TITLE_TO_ID[(rawTitle || '').trim().toLowerCase()];
  return key ? String(t(`explore.items.${key}`, { defaultValue: rawTitle })) : rawTitle;
};

export default function HabitsScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();

  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const { activeFocus, openFocusModal, toggleRunning, finishNow, cancelFocus } = useFocusSession();
  const [editingHabit, setEditingHabit] = useState<EditableHabit | null>(null);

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
      const mapped: HabitItem[] = rawList.map((h: any) => {
        const dur = Number(h.duration || 15);
        const freqLabel = String(
          t(`frequencies.${h.frequency || 'Daily'}`, {
            defaultValue: h.frequency || 'Daily',
          })
        );
        const minLabel = String(t('focusTimer.min', { defaultValue: 'dk' }));
        return {
          id: String(h.id),
          category: h.category || 'General',
          name: h.title || h.name || 'Habit',
          description: h.description || `${freqLabel} • ${dur} ${minLabel}`,
          duration: dur,
          streak: Number(h.streak ?? h.current_streak ?? 0),
          completed: Boolean(h.completed ?? h.completed_today ?? false),
        };
      });
      setHabits(mapped);
    } catch (err: any) {
      setHabits([]);
      setErrorMsg(err?.message || 'Error');
    } finally {
      setLoading(false);
    }
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      fetchHabits();
    }, [fetchHabits])
  );

  const totalCount = habits.length;
  const completedCount = habits.filter((h) => h.completed).length;
  const activeStreaksCount = habits.filter((h) => h.streak > 0).length;

  const handleUpdateHabit = async (updated: EditableHabit) => {
    const token = getAuthToken();
    if (!token) return;
    const res = await fetch(`${SERVER_URL}/habits/${updated.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: updated.name,
        description: updated.description || '',
        category: updated.category,
        frequency: updated.frequency,
        duration: updated.duration,
        remind_time: updated.remindTime || '',
      }),
    });
    if (res.ok) {
      if (updated.remindTime) {
        await scheduleHabitReminder(updated.id, updated.name, updated.remindTime);
      } else {
        await cancelHabitReminder(updated.id);
      }
      await fetchHabits();
    }
  };

  const handleDeleteHabit = (item: HabitItem) => {
    Alert.alert(
      String(t('habits.deleteTitle', { defaultValue: 'Alışkanlığı Sil' })),
      String(t('habits.deleteConfirm', { defaultValue: 'Bu alışkanlığı silmek istediğine emin misin?' })),
      [
        { text: String(t('profile.cancel', { defaultValue: 'İptal' })), style: 'cancel' },
        {
          text: String(t('habits.deleteBtn', { defaultValue: 'Sil' })),
          style: 'destructive',
          onPress: async () => {
            const token = getAuthToken();
            if (!token) return;
            const res = await fetch(`${SERVER_URL}/habits/${item.id}`, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
              await cancelHabitReminder(item.id);
              setHabits((prev) => prev.filter((h) => h.id !== item.id));
            }
          },
        },
      ]
    );
  };

  const handleMarkComplete = async (habitId: string) => {
    const habit = habits.find((h) => h.id === habitId);
    if (!habit || habit.completed) return;

    const token = getAuthToken();
    if (!token) {
      Alert.alert(String(t('tabs.profile')), '401');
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
    <>
      <ScrollView
        style={[styles.scrollWrapper, { backgroundColor: colors.bg }]}
        contentContainerStyle={styles.outerContainer}
      >
        <View style={styles.container}>
          {/* PAGE HEADER */}
          <View style={styles.pageHeader}>
            <View style={styles.headerLeft}>
              <Text style={[styles.eyebrow, { color: colors.textMuted }]}>
                {String(t('habits.eyebrow'))}
              </Text>
              <Text style={[styles.title, { color: colors.text }]}>
                {String(t('habits.title'))}
              </Text>
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                {String(t('habits.subtitle'))}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: colors.primary }]}
              onPress={() => router.push('/add_habit')}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={18} color="#ffffff" />
              <Text style={styles.primaryButtonText}>{String(t('habits.addNew'))}</Text>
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
                {String(t('habits.totalHabits'))}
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
                {String(t('habits.completedToday'))}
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
                {String(t('habits.activeStreaks'))}
              </Text>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {activeStreaksCount}
              </Text>
            </View>
          </View>

          {/* TODAY'S ROUTINE SECTION */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {String(t('habits.todaysRoutine'))}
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
                <Text style={styles.primaryButtonText}>{String(t('explore.retry'))}</Text>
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
                {String(t('home.noHabits'))}
              </Text>
            </View>
          ) : (
            <View style={styles.habitList}>
              {[...habits]
                .sort((a, b) =>
                  activeFocus?.habitId === a.id
                    ? -1
                    : activeFocus?.habitId === b.id
                    ? 1
                    : 0
                )
                .map((item) => {
                const iconMeta =
                  CATEGORY_ICON_MAP[item.category] || CATEGORY_ICON_MAP.General;
                const displayTitle = localizeHabitTitle(item.name, t);
                const isFocused = activeFocus?.habitId === item.id;
                if (isFocused && activeFocus) {
                  const fMins = Math.floor(activeFocus.secondsLeft / 60);
                  const fSecs = activeFocus.secondsLeft % 60;
                  const fClock = `${String(fMins).padStart(2, '0')}:${String(fSecs).padStart(2, '0')}`;
                  const fPct =
                    activeFocus.totalSeconds > 0
                      ? Math.min(
                          100,
                          Math.round(
                            ((activeFocus.totalSeconds - activeFocus.secondsLeft) /
                              activeFocus.totalSeconds) *
                              100
                          )
                        )
                      : 0;
                  return (
                    <View
                      key={item.id}
                      style={[
                        styles.heroFocusCard,
                        {
                          backgroundColor: isDark
                            ? 'rgba(99, 102, 241, 0.16)'
                            : '#eef2ff',
                          borderColor: colors.primary,
                        },
                      ]}
                    >
                      <View style={styles.heroFocusTopRow}>
                        <View style={styles.heroLiveBadge}>
                          <Ionicons name="radio" size={14} color="#ffffff" />
                          <Text style={styles.heroLiveBadgeText}>
                            {String(t('focusTimer.activeFocusBadge', { defaultValue: 'ODAK MODU AKTİF' }))}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() =>
                            openFocusModal({
                              id: item.id,
                              name: displayTitle,
                              duration: item.duration,
                            })
                          }
                        >
                          <Ionicons name="expand-outline" size={20} color={colors.primary} />
                        </TouchableOpacity>
                      </View>

                      <Text style={[styles.heroFocusTitle, { color: colors.text }]}>
                        {displayTitle}
                      </Text>

                      <TouchableOpacity
                        style={[
                          styles.heroClockContainer,
                          { backgroundColor: colors.containerBg, borderColor: colors.border },
                        ]}
                        onPress={() =>
                          openFocusModal({
                            id: item.id,
                            name: displayTitle,
                            duration: item.duration,
                          })
                        }
                        activeOpacity={0.85}
                      >
                        <Text style={[styles.heroClockText, { color: colors.primary }]}>
                          {fClock}
                        </Text>
                        <View
                          style={[
                            styles.heroProgressBg,
                            { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' },
                          ]}
                        >
                          <View
                            style={[
                              styles.heroProgressFill,
                              { backgroundColor: '#10b981', width: `${fPct}%` },
                            ]}
                          />
                        </View>
                      </TouchableOpacity>

                      <View style={styles.heroFocusActions}>
                        <TouchableOpacity
                          style={[
                            styles.heroActionBtn,
                            { backgroundColor: activeFocus.isRunning ? '#f59e0b' : colors.primary },
                          ]}
                          onPress={toggleRunning}
                        >
                          <Ionicons
                            name={activeFocus.isRunning ? 'pause' : 'play'}
                            size={16}
                            color="#ffffff"
                          />
                          <Text style={styles.heroActionBtnText}>
                            {activeFocus.isRunning
                              ? String(t('focusTimer.pause', { defaultValue: 'Duraklat' }))
                              : String(t('focusTimer.start', { defaultValue: 'Devam Et' }))}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.heroActionBtn, { backgroundColor: '#10b981' }]}
                          onPress={async () => {
                            await finishNow();
                            fetchHabits();
                          }}
                        >
                          <Ionicons name="checkmark-done" size={16} color="#ffffff" />
                          <Text style={styles.heroActionBtnText}>
                            {String(t('focusTimer.finishNow', { defaultValue: 'Bitir' }))}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.heroCancelBtn,
                            { backgroundColor: colors.containerBg, borderColor: colors.border },
                          ]}
                          onPress={cancelFocus}
                        >
                          <Ionicons name="close" size={18} color={colors.textMuted} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                }

                return (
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
                          { backgroundColor: `${iconMeta.color}20` },
                        ]}
                      >
                        <Ionicons name={iconMeta.name} size={22} color={iconMeta.color} />
                      </View>

                      <View style={styles.habitTextContent}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                          <Text style={[styles.habitName, { color: colors.text, flex: 1 }]}>
                            {displayTitle}
                          </Text>
                          <View style={{ flexDirection: 'row', gap: 6 }}>
                            <TouchableOpacity
                              style={[styles.iconActionBtn, { backgroundColor: colors.cardInnerBg, borderColor: colors.border }]}
                              onPress={() =>
                                setEditingHabit({
                                  id: item.id,
                                  name: item.name,
                                  description: item.description,
                                  category: item.category,
                                  frequency: item.frequency,
                                  duration: item.duration,
                                  remindTime: item.remindTime,
                                })
                              }
                            >
                              <Ionicons name="create-outline" size={14} color={colors.textMuted} />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[styles.iconActionBtn, { backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.25)' }]}
                              onPress={() => handleDeleteHabit(item)}
                            >
                              <Ionicons name="trash-outline" size={14} color="#ef4444" />
                            </TouchableOpacity>
                          </View>
                        </View>
                        <Text style={[styles.habitDescription, { color: colors.textMuted }]}>
                          {item.description}
                        </Text>

                        <View style={styles.habitMeta}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Ionicons name="flame" size={14} color="#ea580c" />
                            <Text style={styles.streakText}>
                              {item.streak} {String(t('home.days'))}
                            </Text>
                          </View>
                          {item.remindTime ? (
                            <View style={[styles.statusBadge, { backgroundColor: 'rgba(99, 102, 241, 0.14)', flexDirection: 'row', alignItems: 'center', gap: 3 }]}>
                              <Ionicons name="notifications-outline" size={11} color={colors.primary} />
                              <Text style={[styles.statusText, { color: colors.primary }]}>{item.remindTime}</Text>
                            </View>
                          ) : null}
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
                                ? String(t('habits.completedToday'))
                                : String(t('habits.todaysRoutine'))}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>

                    {item.completed ? (
                      <TouchableOpacity
                        style={[
                          styles.completeButton,
                          {
                            backgroundColor: isDark
                              ? 'rgba(16, 185, 129, 0.2)'
                              : '#dcfce7',
                          },
                        ]}
                        disabled
                      >
                        <Ionicons
                          name="checkmark-circle"
                          size={16}
                          color={isDark ? '#34d399' : '#166534'}
                        />
                        <Text
                          style={[
                            styles.completeButtonText,
                            { color: isDark ? '#34d399' : '#166534' },
                          ]}
                        >
                          {String(t('habits.completedBtn'))}
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <View style={styles.actionButtonsRow}>
                        <TouchableOpacity
                          style={[
                            styles.focusButton,
                            {
                              backgroundColor: colors.cardInnerBg,
                              borderColor: colors.border,
                            },
                          ]}
                          onPress={() =>
                            openFocusModal({
                              id: item.id,
                              name: displayTitle,
                              duration: item.duration,
                            })
                          }
                          activeOpacity={0.8}
                        >
                          <Ionicons name="timer-outline" size={16} color={colors.primary} />
                          <Text style={[styles.focusButtonText, { color: colors.text }]}>
                            {String(t('focusTimer.focusBtn', { defaultValue: 'Odaklan' }))}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.completeButton,
                            {
                              flex: 1,
                              backgroundColor: isDark
                                ? 'rgba(99, 102, 241, 0.2)'
                                : '#eef2ff',
                            },
                          ]}
                          onPress={() => handleMarkComplete(item.id)}
                          activeOpacity={0.8}
                        >
                          <Text
                            style={[
                              styles.completeButtonText,
                              { color: isDark ? '#a5b4fc' : '#4338ca' },
                            ]}
                          >
                            {String(t('habits.markComplete'))}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })}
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
                {String(t('habits.dashboard'))}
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
                {String(t('habits.addHabit'))}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>



      <EditHabitModal
        visible={Boolean(editingHabit)}
        habit={editingHabit}
        onClose={() => setEditingHabit(null)}
        onSave={handleUpdateHabit}
      />
    </>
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
  heroFocusCard: {
    borderWidth: 2,
    borderRadius: 20,
    padding: 22,
    marginBottom: 8,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  heroFocusTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  heroLiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#6366f1',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  heroLiveBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  heroFocusTitle: {
    fontSize: 21,
    fontWeight: '800',
    marginBottom: 12,
  },
  heroClockContainer: {
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginBottom: 14,
  },
  heroClockText: {
    fontSize: 42,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    letterSpacing: 2,
    marginBottom: 10,
  },
  heroProgressBg: {
    width: '100%',
    height: 8,
    borderRadius: 8,
    overflow: 'hidden',
  },
  heroProgressFill: {
    height: '100%',
    borderRadius: 8,
  },
  heroFocusActions: {
    flexDirection: 'row',
    gap: 8,
  },
  heroActionBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  heroActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  heroCancelBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
  habitTextContent: {
    flex: 1,
  },
  iconActionBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  focusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  focusButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  completeButton: {
    flexDirection: 'row',
    gap: 6,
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