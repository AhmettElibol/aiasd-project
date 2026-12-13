import { BrandLogo } from '../components/BrandLogo';
// serves: REQ-001, REQ-002
// GET /auth/me
// GET /habits
// POST /habits/{id}/check-in
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { getAuthToken, getAuthUser, setAuthUser, resolveAvatarUri } from '@/constants/auth';
import { useTheme } from '../context/ThemeContext';
import { useFocusSession } from '../context/FocusContext';

const SERVER_URL = process.env.EXPO_PUBLIC_API_URL || 'https://aiasd-project-hlx6.onrender.com';

interface HabitItem {
  id: string;
  name: string;
  categoryLabel: string;
  frequency: string;
  duration: number;
  streak: number;
  done: boolean;
}

interface UserProfile {
  name: string;
  studentId: string;
  rank?: string | number;
  avatarUrl?: string | null;
}

interface TribeMember {
  email: string;
  studentId: string;
  completedText: string;
  isActive?: boolean;
  cheeredToday?: boolean;
  avatarUrl?: string | null;
}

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

export default function HomeScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();

  const cachedUser = getAuthUser();
  const [user, setUser] = useState<UserProfile>({
    name: cachedUser?.full_name || cachedUser?.username || '',
    studentId: cachedUser?.username || '',
    avatarUrl: cachedUser?.avatar_url || null,
  });
  const [avatarError, setAvatarError] = useState(false);
  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [tribeMembers, setTribeMembers] = useState<TribeMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [gamification, setGamification] = useState<any>(null);
  const { activeFocus, openFocusModal, toggleRunning, finishNow, cancelFocus } = useFocusSession();

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const token = getAuthToken();
      if (!token) {
        setHabits([]);
        setTribeMembers([]);
        return;
      }

      const headers = { Authorization: `Bearer ${token}` };

      const [meRes, habitsRes, tribeRes, gamRes] = await Promise.all([
        fetch(`${SERVER_URL}/auth/me`, { headers }).catch(() => null),
        fetch(`${SERVER_URL}/habits`, { headers }).catch(() => null),
        fetch(`${SERVER_URL}/tribe/members`, { headers }).catch(() => null),
        fetch(`${SERVER_URL}/gamification`, { headers }).catch(() => null),
      ]);

      if (gamRes && gamRes.ok) {
        setGamification(await gamRes.json());
      }

      if (meRes && meRes.ok) {
        const meData = await meRes.json();
        const emailStr = meData.email || '';
        const derivedName =
          meData.name ||
          meData.full_name ||
          (emailStr.includes('@') ? emailStr.split('@')[0] : '');
        const derivedId =
          meData.student_id ||
          meData.student_no ||
          (emailStr.includes('@') ? emailStr.split('@')[0] : '-');

        const rawAvatar = meData.avatar_url ?? meData.avatar ?? meData.profile_image ?? null;
        setAuthUser({
          id: meData.id,
          username: meData.username || derivedName || '',
          full_name: meData.full_name || meData.name || derivedName || '',
          email: emailStr,
          avatar_url: rawAvatar,
        });
        setAvatarError(false);
        setUser({
          name: derivedName ? derivedName.charAt(0).toUpperCase() + derivedName.slice(1) : '',
          studentId: String(derivedId),
          rank: meData.rank || 1,
          avatarUrl: rawAvatar,
        });
      }

      if (habitsRes && habitsRes.ok) {
        const hData = await habitsRes.json();
        const rawList = Array.isArray(hData) ? hData : hData.habits || hData.items || [];
        setHabits(
          rawList.map((h: any) => ({
            id: String(h.id),
            name: h.title || h.name || 'Habit',
            categoryLabel: h.category || 'General',
            frequency: h.frequency || 'Daily',
            duration: Number(h.duration || 15),
            streak: Number(h.streak ?? h.current_streak ?? 0),
            done: Boolean(h.completed ?? h.completed_today ?? h.done ?? false),
          }))
        );
      } else {
        setHabits([]);
      }

      if (tribeRes && tribeRes.ok) {
        const tData = await tribeRes.json();
        const rawMembers = Array.isArray(tData) ? tData : tData.members || [];
        setTribeMembers(
          rawMembers.map((m: any) => ({
            email: String(m.email || ''),
            studentId: String(m.username || m.student_id || m.student_no || m.email?.split('@')[0] || ''),
            completedText: m.status || `${m.completed ?? 0}/${m.total ?? 0}`,
            isActive: Boolean(m.is_active ?? m.completed_all),
            cheeredToday: Boolean(m.cheered_today),
            avatarUrl: m.avatar_url ?? m.avatar ?? null,
          }))
        );
      } else {
        setTribeMembers([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [fetchDashboardData])
  );

  const completedCount = habits.filter((h) => h.done).length;
  const totalCount = habits.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const maxStreak = habits.reduce((max, h) => (h.streak > max ? h.streak : max), 0);

  const handleCheerFromHome = async (memberEmail: string) => {
    const token = getAuthToken();
    if (!token || !memberEmail) return;
    setTribeMembers((prev) =>
      prev.map((m) => (m.email === memberEmail ? { ...m, cheeredToday: true } : m))
    );
    try {
      const res = await fetch(`${SERVER_URL}/tribe/cheer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ target_email: memberEmail }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (data.gamification) setGamification(data.gamification);
        Alert.alert(String(t('tribe.cheerSentTitle')), String(t('tribe.cheerSentMsg')));
      }
    } catch {
      // Yoksay
    }
  };

  const handleCompleteHabit = async (id: string, silent = false) => {
    const token = getAuthToken();
    if (!token) {
      Alert.alert(String(t('tabs.profile')), '401');
      return;
    }

    setHabits((prev) =>
      prev.map((h) =>
        h.id === id
          ? {
              ...h,
              done: true,
              streak: h.streak + 1,
            }
          : h
      )
    );

    try {
      const res = await fetch(`${SERVER_URL}/habits/${id}/check-in`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Check-in failed');
      const checkInData = await res.json().catch(() => ({}));
      if (checkInData.gamification) {
        setGamification(checkInData.gamification);
      }
      if (!silent) {
        const gained = checkInData.xp_gained || 25;
        Alert.alert(`+${gained} XP`, String(t('home.completed')));
      }
    } catch (err: any) {
      fetchDashboardData();
      Alert.alert('Error', err?.message || 'Error');
    }
  };

  const avatarLetter = user.name ? user.name.charAt(0).toUpperCase() : '?';

  return (
    <>
      <ScrollView
        style={[styles.scrollWrapper, { backgroundColor: colors.bg }]}
        contentContainerStyle={styles.outerContainer}
      >
        <View
          style={[
            styles.appContainer,
            { backgroundColor: colors.containerBg, borderColor: colors.border },
          ]}
        >
          {/* TOP HEADER */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={styles.brand}>
              <BrandLogo size={42} />
              <View>
                <Text style={[styles.brandTitle, { color: colors.text }]}>HabitTribe</Text>
                <Text style={[styles.brandSubtitle, { color: colors.textMuted }]}>
                  {String(t('home.subtitle'))}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.userProfile,
                { backgroundColor: colors.badgeBg, borderColor: colors.border },
              ]}
              onPress={() => router.push('/profile')}
              activeOpacity={0.8}
            >
              {resolveAvatarUri(user.avatarUrl) && !avatarError ? (
                <Image
                  source={{ uri: resolveAvatarUri(user.avatarUrl)! }}
                  style={styles.avatarImage}
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{avatarLetter}</Text>
                </View>
              )}
              <View>
                <Text style={[styles.userName, { color: colors.text }]}>
                  {user.name || String(t('home.guest'))}
                </Text>
                <Text style={[styles.userId, { color: colors.textMuted }]}>
                  ID: {user.studentId || '-'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <>
              {/* LEVEL & XP PROGRESS BANNER */}
              {gamification && (
                <TouchableOpacity
                  style={[
                    styles.levelCard,
                    { backgroundColor: colors.cardBg, borderColor: colors.border },
                  ]}
                  onPress={() => router.push('/profile')}
                  activeOpacity={0.85}
                >
                  <View style={styles.levelTopRow}>
                    <View style={styles.levelBadgeRow}>
                      <View style={[styles.levelPill, { backgroundColor: colors.primary }]}>
                        <Ionicons name="flash" size={13} color="#ffffff" />
                        <Text style={styles.levelPillText}>
                          {String(t('gamification.level'))} {gamification.level}
                        </Text>
                      </View>
                      <Text style={[styles.levelTitleText, { color: colors.text }]}>
                        {String(
                          t(`gamification.titles.${gamification.title_key}`, {
                            defaultValue: gamification.title_key,
                          })
                        )}
                      </Text>
                    </View>
                    <Text style={styles.xpValueText}>
                      {gamification.current_level_xp} / {gamification.next_level_xp} XP
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.levelBarBg,
                      { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' },
                    ]}
                  >
                    <View
                      style={[
                        styles.levelBarFill,
                        {
                          backgroundColor: colors.primary,
                          width: `${gamification.progress_percent || 0}%`,
                        },
                      ]}
                    />
                  </View>
                </TouchableOpacity>
              )}

              {/* METRICS GRID */}
              <View style={styles.metricsGrid}>
                <View
                  style={[
                    styles.metricCard,
                    { backgroundColor: colors.cardBg, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.metricHeader}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                      {String(t('home.activeStreak'))}
                    </Text>
                    <View style={[styles.metricIconBox, { backgroundColor: 'rgba(249, 115, 22, 0.14)' }]}>
                      <Ionicons name="flame" size={16} color="#f97316" />
                    </View>
                  </View>
                  <Text style={[styles.metricValue, { color: colors.text }]}>
                    {maxStreak} {String(t('home.days'))}
                  </Text>
                  <Text style={styles.metricSub}>{String(t('home.highestStreak'))}</Text>
                </View>

                <View
                  style={[
                    styles.metricCard,
                    { backgroundColor: colors.cardBg, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.metricHeader}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                      {String(t('home.completedToday'))}
                    </Text>
                    <View style={[styles.metricIconBox, { backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}>
                      <Ionicons name="checkmark-circle" size={16} color="#10b981" />
                    </View>
                  </View>
                  <Text style={[styles.metricValue, { color: colors.text }]}>
                    {completedCount} / {totalCount}
                  </Text>
                  <Text style={styles.metricSub}>
                    {String(t('home.completionRate'))} %{progressPercent}
                  </Text>
                </View>

                <View
                  style={[
                    styles.metricCard,
                    { backgroundColor: colors.cardBg, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.metricHeader}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                      {String(t('home.tribeRank'))}
                    </Text>
                    <View style={[styles.metricIconBox, { backgroundColor: 'rgba(234, 179, 8, 0.14)' }]}>
                      <Ionicons name="trophy" size={16} color="#eab308" />
                    </View>
                  </View>
                  <Text style={[styles.metricValue, { color: colors.text }]}>
                    #{user.rank || 1}
                  </Text>
                  <Text style={styles.metricSub}>
                    {user.studentId ? `ID: ${user.studentId}` : String(t('home.activeMember'))}
                  </Text>
                </View>
              </View>

              {/* DASHBOARD CONTENT */}
              <View style={styles.dashboardContent}>
                <View style={styles.leftColumn}>
                  {/* PROGRESS BANNER */}
                  <View
                    style={[
                      styles.progressBanner,
                      {
                        backgroundColor: isDark
                          ? 'rgba(99, 102, 241, 0.15)'
                          : '#eef2ff',
                        borderColor: isDark
                          ? 'rgba(99, 102, 241, 0.25)'
                          : '#c7d2fe',
                      },
                    ]}
                  >
                    <View style={styles.progressInfo}>
                      <Text style={[styles.progressTitle, { color: colors.text }]}>
                        {String(t('home.dailyProgress'))}
                      </Text>
                      <Text style={styles.progressPercentText}>%{progressPercent}</Text>
                    </View>
                    <View
                      style={[
                        styles.progressBarBg,
                        {
                          backgroundColor: isDark
                            ? 'rgba(255, 255, 255, 0.1)'
                            : '#cbd5e1',
                        },
                      ]}
                    >
                      <View
                        style={[styles.progressBarFill, { width: `${progressPercent}%` }]}
                      />
                    </View>
                  </View>

                  {/* SECTION HEADER */}
                  <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                      {String(t('home.todaysHabits'))}
                    </Text>
                    <TouchableOpacity
                      style={[styles.btnAdd, { backgroundColor: colors.primary }]}
                      onPress={() => router.push('/add_habit')}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.btnAddText}>{String(t('home.addNew'))}</Text>
                    </TouchableOpacity>
                  </View>

                  {/* HABIT LIST */}
                  {habits.length === 0 ? (
                    <View
                      style={[
                        styles.emptyCard,
                        { backgroundColor: colors.cardBg, borderColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.habitMeta, { color: colors.textMuted }]}>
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
                                <TouchableOpacity onPress={openFocusModal.bind(null, { id: item.id, name: displayTitle, duration: item.duration })}>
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
                                    fetchDashboardData();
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
                              { backgroundColor: colors.cardBg, borderColor: colors.border },
                            ]}
                          >
                            <View style={styles.habitDetails}>
                              <View style={styles.habitTitleRow}>
                                <Text style={[styles.habitName, { color: colors.text }]}>
                                  {displayTitle}
                                </Text>
                                <View
                                  style={[
                                    styles.badge,
                                    {
                                      backgroundColor: isDark
                                        ? 'rgba(99, 102, 241, 0.2)'
                                        : '#eef2ff',
                                      borderColor: isDark
                                        ? 'rgba(99, 102, 241, 0.35)'
                                        : '#c7d2fe',
                                    },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.badgeText,
                                      { color: isDark ? '#a5b4fc' : '#4338ca' },
                                    ]}
                                  >
                                    {String(
                                      t(`categories.${item.categoryLabel}`, {
                                        defaultValue: item.categoryLabel,
                                      })
                                    )}
                                  </Text>
                                </View>
                              </View>
                              <Text style={[styles.habitMeta, { color: colors.textMuted }]}>
                                {String(
                                  t(`frequencies.${item.frequency}`, {
                                    defaultValue: item.frequency,
                                  })
                                )}{' '}
                                • {item.streak} {String(t('home.days'))}
                              </Text>
                            </View>

                            {item.done ? (
                              <TouchableOpacity
                                style={[
                                  styles.btnCheck,
                                  {
                                    backgroundColor: colors.badgeBg,
                                    borderColor: 'transparent',
                                  },
                                ]}
                                disabled
                              >
                                <Text
                                  style={[styles.btnCheckDoneText, { color: colors.textMuted }]}
                                >
                                  {String(t('home.completed'))}
                                </Text>
                              </TouchableOpacity>
                            ) : (
                              <View style={styles.habitActionGroup}>
                                <TouchableOpacity
                                  style={[
                                    styles.btnFocus,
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
                                  <Ionicons
                                    name="timer-outline"
                                    size={15}
                                    color={colors.primary}
                                  />
                                  <Text style={[styles.btnFocusText, { color: colors.text }]}>
                                    {String(t('focusTimer.focusBtn', { defaultValue: 'Odaklan' }))}
                                  </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                  style={styles.btnCheck}
                                  onPress={() => handleCompleteHabit(item.id)}
                                  activeOpacity={0.8}
                                >
                                  <Text style={styles.btnCheckText}>
                                    {String(t('home.complete'))}
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            )}
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>

                {/* RIGHT COLUMN: TRIBE STATUS */}
                <View style={styles.rightColumn}>
                  <View
                    style={[
                      styles.tribeCard,
                      { backgroundColor: colors.cardBg, borderColor: colors.border },
                    ]}
                  >
                    <View style={[styles.sectionHeader, { marginBottom: 12 }]}>
                      <Text
                        style={[
                          styles.sectionTitle,
                          { fontSize: 15, color: colors.text },
                        ]}
                      >
                        {String(t('home.tribeMembers'))}
                      </Text>
                    </View>

                    {tribeMembers.length === 0 ? (
                      <Text style={[styles.habitMeta, { color: colors.textMuted }]}>
                        {String(t('profile.noMembers'))}
                      </Text>
                    ) : (
                      tribeMembers.map((member, idx) => (
                        <View
                          key={member.studentId || idx}
                          style={[
                            styles.tribeMember,
                            {
                              borderBottomColor: colors.border,
                              borderBottomWidth: idx === tribeMembers.length - 1 ? 0 : 1,
                            },
                          ]}
                        >
                          <View style={styles.memberInfo}>
                            {resolveAvatarUri(member.avatarUrl) ? (
                              <Image
                                source={{ uri: resolveAvatarUri(member.avatarUrl)! }}
                                style={styles.memberAvatarImage}
                              />
                            ) : (
                              <View
                                style={[
                                  styles.memberAvatar,
                                  { backgroundColor: isDark ? '#334155' : '#e2e8f0' },
                                ]}
                              >
                                <Text
                                  style={[styles.memberAvatarText, { color: colors.text }]}
                                >
                                  {member.studentId.slice(0, 2) || 'U'}
                                </Text>
                              </View>
                            )}
                            <View>
                              <Text style={[styles.memberName, { color: colors.text }]}>
                                {member.studentId}
                              </Text>
                              <Text
                                style={
                                  member.isActive
                                    ? styles.memberStatusActive
                                    : [styles.memberStatus, { color: colors.textMuted }]
                                }
                              >
                                {member.completedText}
                              </Text>
                            </View>
                          </View>

                          {member.email ? (
                            <TouchableOpacity
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 4,
                                paddingHorizontal: 9,
                                paddingVertical: 5,
                                borderRadius: 8,
                                backgroundColor: member.cheeredToday
                                  ? 'rgba(16, 185, 129, 0.15)'
                                  : 'rgba(99, 102, 241, 0.14)',
                              }}
                              onPress={() => handleCheerFromHome(member.email)}
                              disabled={member.cheeredToday}
                            >
                              <Ionicons
                                name={member.cheeredToday ? 'checkmark-circle' : 'thumbs-up-outline'}
                                size={13}
                                color={member.cheeredToday ? '#10b981' : colors.primary}
                              />
                              <Text
                                style={{
                                  fontSize: 11,
                                  fontWeight: '700',
                                  color: member.cheeredToday ? '#10b981' : colors.primary,
                                }}
                              >
                                {member.cheeredToday
                                  ? String(t('tribe.cheeredDone'))
                                  : String(t('tribe.cheerBtn'))}
                              </Text>
                            </TouchableOpacity>
                          ) : null}
                        </View>
                      ))
                    )}
                  </View>
                </View>
              </View>
            </>
          )}
        </View>
      </ScrollView>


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
  appContainer: {
    width: '100%',
    maxWidth: 960,
    borderWidth: 1,
    borderRadius: 16,
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 20,
    borderBottomWidth: 1,
    marginBottom: 24,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  brandSubtitle: {
    fontSize: 11,
  },
  userProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 30,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  memberAvatarImage: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  avatarText: {
    color: '#000000',
    fontWeight: 'bold',
    fontSize: 14,
  },
  userName: {
    fontSize: 13,
    fontWeight: '600',
  },
  userId: {
    fontSize: 11,
  },
  centerBox: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  levelCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  levelTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  levelBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  levelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  levelPillText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  levelTitleText: {
    fontSize: 14,
    fontWeight: '700',
  },
  xpValueText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#10b981',
  },
  levelBarBg: {
    height: 8,
    borderRadius: 10,
    overflow: 'hidden',
  },
  levelBarFill: {
    height: '100%',
    borderRadius: 10,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  metricCard: {
    flex: 1,
    minWidth: 160,
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricLabel: {
    fontSize: 12,
  },
  metricIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '800',
  },
  metricSub: {
    fontSize: 11,
    color: '#10b981',
    marginTop: 4,
  },
  dashboardContent: {
    flexDirection: 'column',
    gap: 20,
  },
  leftColumn: {
    flex: 1,
  },
  rightColumn: {
    width: '100%',
  },
  progressBanner: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 18,
    marginBottom: 20,
  },
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  progressTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressPercentText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#10b981',
  },
  progressBarBg: {
    height: 10,
    borderRadius: 20,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#10b981',
    borderRadius: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  btnAdd: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  btnAddText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  habitList: {
    gap: 12,
  },
  heroFocusCard: {
    borderWidth: 2,
    borderRadius: 18,
    padding: 20,
    marginBottom: 6,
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
    fontSize: 20,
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
    fontSize: 40,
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
    height: 42,
    borderRadius: 11,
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
    width: 42,
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  habitDetails: {
    flex: 1,
    marginRight: 10,
  },
  habitTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  habitName: {
    fontSize: 15,
    fontWeight: '600',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  habitMeta: {
    fontSize: 12,
    marginTop: 4,
  },
  habitActionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btnFocus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  btnFocusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  btnCheck: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  btnCheckText: {
    color: '#10b981',
    fontSize: 13,
    fontWeight: '600',
  },
  btnCheckDoneText: {
    fontSize: 13,
    fontWeight: '600',
  },
  tribeCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginTop: 10,
  },
  tribeMember: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  memberInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  memberAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  memberAvatarText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  memberName: {
    fontSize: 13,
    fontWeight: '600',
  },
  memberStatusActive: {
    fontSize: 11,
    color: '#10b981',
    fontWeight: '600',
  },
  memberStatus: {
    fontSize: 11,
  },
});