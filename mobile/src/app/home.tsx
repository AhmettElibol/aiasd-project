import { BrandLogo } from '../components/BrandLogo';
// serves: REQ-001, REQ-002
// GET /auth/me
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
  name: string;
  categoryLabel: string;
  frequency: string;
  streak: number;
  done: boolean;
}

interface UserProfile {
  name: string;
  studentId: string;
  rank?: string | number;
}

interface TribeMember {
  studentId: string;
  completedText: string;
  isActive?: boolean;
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

export default function HomeScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();

  const [user, setUser] = useState<UserProfile>({ name: '', studentId: '' });
  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [tribeMembers, setTribeMembers] = useState<TribeMember[]>([]);
  const [loading, setLoading] = useState(true);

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

      const [meRes, habitsRes, tribeRes] = await Promise.all([
        fetch(`${SERVER_URL}/auth/me`, { headers }).catch(() => null),
        fetch(`${SERVER_URL}/habits`, { headers }).catch(() => null),
        fetch(`${SERVER_URL}/tribe`, { headers }).catch(() => null),
      ]);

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
        setUser({
          name: derivedName ? derivedName.charAt(0).toUpperCase() + derivedName.slice(1) : '',
          studentId: String(derivedId),
          rank: meData.rank || 1,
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
            studentId: String(m.student_id || m.student_no || m.id || ''),
            completedText: m.status || `${m.completed ?? 0}/${m.total ?? 0}`,
            isActive: Boolean(m.is_active ?? m.completed_all),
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

  const handleCompleteHabit = async (id: string) => {
    const token = getAuthToken();
    if (!token) {
      Alert.alert(t('tabs.profile'), '401');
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
      Alert.alert('🎉', t('home.completed'));
    } catch (err: any) {
      fetchDashboardData();
      Alert.alert('Error', err?.message || 'Error');
    }
  };

  const avatarLetter = user.name ? user.name.charAt(0).toUpperCase() : '?';

  return (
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
                {t('home.subtitle')}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.userProfile,
              { backgroundColor: colors.badgeBg, borderColor: colors.border },
            ]}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{avatarLetter}</Text>
            </View>
            <View>
              <Text style={[styles.userName, { color: colors.text }]}>
                {user.name || t('home.guest')}
              </Text>
              <Text style={[styles.userId, { color: colors.textMuted }]}>
                ID: {user.studentId || '-'}
              </Text>
            </View>
          </View>
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <>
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
                    {t('home.activeStreak')}
                  </Text>
                  <Text style={styles.metricIcon}>🔥</Text>
                </View>
                <Text style={[styles.metricValue, { color: colors.text }]}>
                  {maxStreak} {t('home.days')}
                </Text>
                <Text style={styles.metricSub}>{t('home.highestStreak')}</Text>
              </View>

              <View
                style={[
                  styles.metricCard,
                  { backgroundColor: colors.cardBg, borderColor: colors.border },
                ]}
              >
                <View style={styles.metricHeader}>
                  <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                    {t('home.completedToday')}
                  </Text>
                  <Text style={styles.metricIcon}>🎯</Text>
                </View>
                <Text style={[styles.metricValue, { color: colors.text }]}>
                  {completedCount} / {totalCount}
                </Text>
                <Text style={styles.metricSub}>
                  {t('home.completionRate')} %{progressPercent}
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
                    {t('home.tribeRank')}
                  </Text>
                  <Text style={styles.metricIcon}>👑</Text>
                </View>
                <Text style={[styles.metricValue, { color: colors.text }]}>
                  #{user.rank || 1}
                </Text>
                <Text style={styles.metricSub}>
                  {user.studentId ? `ID: ${user.studentId}` : t('home.activeMember')}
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
                      {t('home.dailyProgress')}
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
                    {t('home.todaysHabits')}
                  </Text>
                  <TouchableOpacity
                    style={[styles.btnAdd, { backgroundColor: colors.primary }]}
                    onPress={() => router.push('/add_habit')}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.btnAddText}>{t('home.addNew')}</Text>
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
                          { backgroundColor: colors.cardBg, borderColor: colors.border },
                        ]}
                      >
                        <View style={styles.habitDetails}>
                          <View style={styles.habitTitleRow}>
                            <Text style={[styles.habitName, { color: colors.text }]}>
                              {localizeHabitTitle(item.name, t)}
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
                                {t(`categories.${item.categoryLabel}`, item.categoryLabel)}
                              </Text>
                            </View>
                          </View>
                          <Text style={[styles.habitMeta, { color: colors.textMuted }]}>
                            {t(`frequencies.${item.frequency}`, item.frequency)} • {item.streak} {t('home.days')}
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
                              {t('home.completed')}
                            </Text>
                          </TouchableOpacity>
                        ) : (
                          <TouchableOpacity
                            style={styles.btnCheck}
                            onPress={() => handleCompleteHabit(item.id)}
                            activeOpacity={0.8}
                          >
                            <Text style={styles.btnCheckText}>{t('home.complete')}</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    ))}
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
                      {t('home.tribeMembers')}
                    </Text>
                  </View>

                  {tribeMembers.length === 0 ? (
                    <Text style={[styles.habitMeta, { color: colors.textMuted }]}>
                      {t('profile.noMembers')}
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
  brandLogo: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoEmoji: {
    fontSize: 22,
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
  metricIcon: {
    fontSize: 14,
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
  btnCheck: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    paddingVertical: 8,
    paddingHorizontal: 14,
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