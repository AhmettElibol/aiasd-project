import { BrandLogo } from '../components/BrandLogo';
// serves: REQ-003
// GET /auth/me
// GET /habits
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { getAuthToken, getAuthUser, setAuthUser, resolveAvatarUri } from '@/constants/auth';
import { useTheme } from '../context/ThemeContext';

const SERVER_URL = process.env.EXPO_PUBLIC_API_URL || 'https://aiasd-project-hlx6.onrender.com';

const DAY_LABELS: Record<'tr' | 'en' | 'de' | 'ar' | 'fr', string[]> = {
  tr: ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  de: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
  ar: ['إث', 'ثل', 'أر', 'خم', 'جم', 'سب', 'أح'],
  fr: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
};

interface DayBar {
  day: string;
  val: number;
  heightPct: number;
}

interface CategoryItem {
  label: string;
  percent: number;
}

export default function StatsScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { t, i18n } = useTranslation();

  const rawLang = (i18n.language || 'tr').slice(0, 2).toLowerCase();
  const lang = (['tr', 'en', 'de', 'ar', 'fr'].includes(rawLang)
    ? rawLang
    : 'tr') as 'tr' | 'en' | 'de' | 'ar' | 'fr';

  const cachedUser = getAuthUser();
  const [userName, setUserName] = useState(cachedUser?.full_name || cachedUser?.username || '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(cachedUser?.avatar_url || null);
  const [avatarError, setAvatarError] = useState(false);
  const [weeklyCompleted, setWeeklyCompleted] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  const [successRate, setSuccessRate] = useState(0);
  const [rawDailyVals, setRawDailyVals] = useState<number[]>([]);
  const [heatmapData, setHeatmapData] = useState<{ date: string; count: number; level: number }[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const token = getAuthToken();
      if (!token) {
        setRawDailyVals([]);
        setCategories([]);
        return;
      }

      const headers = { Authorization: `Bearer ${token}` };

      const [meRes, statsRes, habitsRes] = await Promise.all([
        fetch(`${SERVER_URL}/auth/me`, { headers }).catch(() => null),
        fetch(`${SERVER_URL}/stats`, { headers }).catch(() => null),
        fetch(`${SERVER_URL}/habits`, { headers }).catch(() => null),
      ]);

      if (meRes && meRes.ok) {
        const meData = await meRes.json();
        const emailStr = meData.email || '';
        const derived =
          meData.name ||
          meData.full_name ||
          (emailStr.includes('@') ? emailStr.split('@')[0] : '');
        const resolvedAvatar = resolveAvatarUri(
          meData.avatar_url ?? meData.avatar ?? meData.profile_image
        );

        const rawAvatar = meData.avatar_url ?? meData.avatar ?? meData.profile_image ?? null;
        setAuthUser({
          id: meData.id,
          username: meData.username || derived || '',
          full_name: meData.full_name || meData.name || derived || '',
          email: emailStr,
          avatar_url: rawAvatar,
        });
        setUserName(
          derived ? derived.charAt(0).toUpperCase() + derived.slice(1) : ''
        );
        setAvatarError(false);
        setAvatarUrl(rawAvatar);
      }

      if (statsRes && statsRes.ok) {
        const sData = await statsRes.json();
        setWeeklyCompleted(Number(sData.weekly_completed ?? 0));
        setLongestStreak(Number(sData.longest_streak ?? 0));
        setSuccessRate(Number(sData.success_rate ?? 0));

        if (Array.isArray(sData.daily)) {
          setRawDailyVals(sData.daily.map((d: any) => Number(d.val || 0)));
        }
        if (Array.isArray(sData.heatmap)) {
          setHeatmapData(sData.heatmap);
        }

        if (Array.isArray(sData.categories)) {
          setCategories(
            sData.categories.map((c: any) => ({
              label: c.label || c.category,
              percent: Number(c.percent || 0),
            }))
          );
        }
      } else if (habitsRes && habitsRes.ok) {
        const hData = await habitsRes.json();
        const list = Array.isArray(hData) ? hData : hData.habits || hData.items || [];

        const completedToday = list.filter(
          (h: any) => Boolean(h.completed ?? h.completed_today ?? h.done)
        ).length;
        const maxStrk = list.reduce(
          (m: number, h: any) => Math.max(m, Number(h.streak ?? h.current_streak ?? 0)),
          0
        );
        const rate = list.length > 0 ? Math.round((completedToday / list.length) * 100) : 0;

        setWeeklyCompleted(completedToday);
        setLongestStreak(maxStrk);
        setSuccessRate(rate);

        const todayIdx = (new Date().getDay() + 6) % 7;
        setRawDailyVals(
          Array.from({ length: 7 }, (_, idx) => (idx === todayIdx ? completedToday : 0))
        );

        const catMap: Record<string, { total: number; done: number }> = {};
        list.forEach((h: any) => {
          const cat = h.category || 'General';
          if (!catMap[cat]) catMap[cat] = { total: 0, done: 0 };
          catMap[cat].total += 1;
          if (h.completed ?? h.completed_today ?? h.done) catMap[cat].done += 1;
        });

        setCategories(
          Object.entries(catMap).map(([label, info]) => ({
            label,
            percent: Math.round((info.done / info.total) * 100),
          }))
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchStats();
    }, [fetchStats])
  );

  const maxBarVal = Math.max(...rawDailyVals, 1);
  const chartData: DayBar[] = rawDailyVals.map((val, idx) => ({
    day: DAY_LABELS[lang][idx] || DAY_LABELS.en[idx],
    val,
    heightPct: Math.round((val / maxBarVal) * 100),
  }));

  const avatarLetter = userName ? userName.charAt(0).toUpperCase() : '?';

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
                {t('stats.subtitle')}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.userProfileBadge,
              { backgroundColor: colors.badgeBg, borderColor: colors.border },
            ]}
            onPress={() => router.push('/profile')}
            activeOpacity={0.8}
          >
            {resolveAvatarUri(avatarUrl) && !avatarError ? (
              <Image
                source={{ uri: resolveAvatarUri(avatarUrl)! }}
                style={styles.avatarSmImage}
                onError={() => setAvatarError(true)}
              />
            ) : (
              <View style={styles.avatarSm}>
                <Text style={styles.avatarSmText}>{avatarLetter}</Text>
              </View>
            )}
            <Text style={[styles.userProfileName, { color: colors.text }]}>
              {userName || t('home.guest')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* OVERVIEW TITLE */}
        <View style={styles.overviewHeader}>
          <Text style={[styles.overviewTitle, { color: colors.text }]}>
            {t('stats.overviewTitle')}
          </Text>
          <Text style={[styles.overviewSubtitle, { color: colors.textMuted }]}>
            {t('stats.overviewSubtitle')}
          </Text>
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <>
            {/* SUMMARY METRICS GRID */}
            <View style={styles.metricsGrid}>
              <View
                style={[
                  styles.metricCard,
                  { backgroundColor: colors.cardBg, borderColor: colors.border },
                ]}
              >
                <View style={styles.metricHeader}>
                  <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                    {t('stats.completed')}
                  </Text>
                  <View style={[styles.metricIconBox, { backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}>
                    <Ionicons name="checkmark-circle" size={16} color="#10b981" />
                  </View>
                </View>
                <Text style={[styles.metricValue, { color: colors.text }]}>
                  {weeklyCompleted}
                </Text>
                <Text style={styles.metricSub}>{t('habits.todaysRoutine')}</Text>
              </View>

              <View
                style={[
                  styles.metricCard,
                  { backgroundColor: colors.cardBg, borderColor: colors.border },
                ]}
              >
                <View style={styles.metricHeader}>
                  <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                    {t('stats.longestStreak')}
                  </Text>
                  <View style={[styles.metricIconBox, { backgroundColor: 'rgba(249, 115, 22, 0.14)' }]}>
                    <Ionicons name="flame" size={16} color="#f97316" />
                  </View>
                </View>
                <Text style={[styles.metricValue, { color: colors.text }]}>
                  {longestStreak} {t('home.days')}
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
                    {t('stats.successRate')}
                  </Text>
                  <View style={[styles.metricIconBox, { backgroundColor: 'rgba(99, 102, 241, 0.14)' }]}>
                    <Ionicons name="stats-chart" size={16} color={colors.primary} />
                  </View>
                </View>
                <Text style={[styles.metricValue, { color: colors.text }]}>
                  %{successRate}
                </Text>
                <Text style={styles.metricSub}>{t('home.completionRate')}</Text>
              </View>
            </View>

            {/* WEEKLY ACTIVITY CHART */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: colors.cardBg, borderColor: colors.border },
              ]}
            >
              <View style={styles.sectionTitleRow}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  {t('stats.weeklyChart')}
                </Text>
                <Text style={[styles.sectionSubTitle, { color: colors.textMuted }]}>
                  {t('stats.completed')}
                </Text>
              </View>

              {chartData.length === 0 ? (
                <Text style={[styles.sectionSubTitle, { color: colors.textMuted }]}>
                  {t('home.noHabits')}
                </Text>
              ) : (
                <View
                  style={[styles.chartContainer, { borderBottomColor: colors.border }]}
                >
                  {chartData.map((item, index) => (
                    <View key={index} style={styles.chartBarGroup}>
                      <Text style={[styles.barValue, { color: colors.text }]}>
                        {item.val}
                      </Text>
                      <View
                        style={[
                          styles.barWrapper,
                          {
                            backgroundColor: isDark
                              ? 'rgba(255, 255, 255, 0.05)'
                              : '#e2e8f0',
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.barFill,
                            {
                              backgroundColor: colors.primary,
                              height: `${Math.max(item.heightPct, item.val > 0 ? 12 : 0)}%`,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.barLabel, { color: colors.textMuted }]}>
                        {item.day}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* 30-DAY ACTIVITY HEATMAP */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: colors.cardBg, borderColor: colors.border },
              ]}
            >
              <View style={styles.sectionTitleRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="calendar-outline" size={18} color="#10b981" />
                  <View>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                      {String(t('stats.heatmapTitle', { defaultValue: '30 Günlük Aktivite Isı Haritası' }))}
                    </Text>
                    <Text style={[styles.sectionSubTitle, { color: colors.textMuted }]}>
                      {String(t('stats.heatmapSubtitle', { defaultValue: 'Son 30 gündeki günlük tamamlama yoğunluğun' }))}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.heatmapGrid}>
                {(heatmapData.length > 0
                  ? heatmapData
                  : Array.from({ length: 30 }, (_, i) => ({
                      date: String(i + 1),
                      count: i === 29 ? weeklyCompleted : 0,
                      level: i === 29 && weeklyCompleted > 0 ? Math.min(4, weeklyCompleted) : 0,
                    }))
                ).map((cell, idx) => {
                  const bgMapDark = [
                    'rgba(255,255,255,0.06)',
                    'rgba(16, 185, 129, 0.28)',
                    'rgba(16, 185, 129, 0.52)',
                    'rgba(16, 185, 129, 0.78)',
                    '#10b981',
                  ];
                  const bgMapLight = ['#e2e8f0', '#a7f3d0', '#6ee7b7', '#34d399', '#059669'];
                  const palette = isDark ? bgMapDark : bgMapLight;
                  const cellColor = palette[Math.max(0, Math.min(4, cell.level || 0))];
                  const dayNum = cell.date.includes('-') ? cell.date.slice(-2) : cell.date;
                  return (
                    <View
                      key={`${cell.date}-${idx}`}
                      style={[styles.heatmapCell, { backgroundColor: cellColor }]}
                    >
                      <Text
                        style={[
                          styles.heatmapCellText,
                          {
                            color:
                              (cell.level || 0) >= 3
                                ? '#ffffff'
                                : isDark
                                ? 'rgba(255,255,255,0.55)'
                                : '#475569',
                          },
                        ]}
                      >
                        {dayNum}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <View style={styles.heatmapLegendRow}>
                <Text style={[styles.heatmapLegendLabel, { color: colors.textMuted }]}>
                  {String(t('stats.less', { defaultValue: 'Az' }))}
                </Text>
                {[0, 1, 2, 3, 4].map((lvl) => {
                  const bgMapDark = [
                    'rgba(255,255,255,0.06)',
                    'rgba(16, 185, 129, 0.28)',
                    'rgba(16, 185, 129, 0.52)',
                    'rgba(16, 185, 129, 0.78)',
                    '#10b981',
                  ];
                  const bgMapLight = ['#e2e8f0', '#a7f3d0', '#6ee7b7', '#34d399', '#059669'];
                  return (
                    <View
                      key={lvl}
                      style={[
                        styles.heatmapLegendDot,
                        { backgroundColor: (isDark ? bgMapDark : bgMapLight)[lvl] },
                      ]}
                    />
                  );
                })}
                <Text style={[styles.heatmapLegendLabel, { color: colors.textMuted }]}>
                  {String(t('stats.more', { defaultValue: 'Çok' }))}
                </Text>
              </View>
            </View>

            {/* CATEGORY BREAKDOWN */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: colors.cardBg, borderColor: colors.border },
              ]}
            >
              <View style={styles.sectionTitleRow}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  {t('stats.categoryBreakdown')}
                </Text>
              </View>

              {categories.length === 0 ? (
                <Text style={[styles.sectionSubTitle, { color: colors.textMuted }]}>
                  {t('home.noHabits')}
                </Text>
              ) : (
                <View style={styles.breakdownList}>
                  {categories.map((cat) => (
                    <View key={cat.label} style={styles.breakdownItem}>
                      <View style={styles.breakdownInfo}>
                        <Text style={[styles.breakdownText, { color: colors.text }]}>
                          {t(`categories.${cat.label}`, cat.label)}
                        </Text>
                        <Text style={styles.breakdownPercent}>%{cat.percent}</Text>
                      </View>
                      <View
                        style={[
                          styles.progressBarBg,
                          {
                            backgroundColor: isDark
                              ? 'rgba(255, 255, 255, 0.08)'
                              : '#e2e8f0',
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.progressBarFill,
                            { width: `${cat.percent}%` },
                          ]}
                        />
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </>
        )}

        {/* BOTTOM QUICK LINKS */}
        <View style={styles.bottomNav}>
          <TouchableOpacity
            style={[
              styles.btnSecondary,
              { backgroundColor: colors.badgeBg, borderColor: colors.border },
            ]}
            onPress={() => router.push('/habits')}
            activeOpacity={0.8}
          >
            <Text style={[styles.btnSecondaryText, { color: colors.text }]}>
              {t('stats.backToHabits')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.btnPrimary, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/home')}
            activeOpacity={0.8}
          >
            <Text style={styles.btnPrimaryText}>{t('stats.dashboard')}</Text>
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
    marginBottom: 20,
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
  userProfileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 30,
  },
  avatarSm: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarSmImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  avatarSmText: {
    color: '#000000',
    fontWeight: 'bold',
    fontSize: 14,
  },
  userProfileName: {
    fontSize: 13,
    fontWeight: '600',
  },
  overviewHeader: {
    marginBottom: 20,
  },
  overviewTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  overviewSubtitle: {
    fontSize: 13,
    marginTop: 4,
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
  sectionCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 20,
    marginBottom: 20,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionSubTitle: {
    fontSize: 12,
  },
  chartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 160,
    paddingTop: 20,
    borderBottomWidth: 1,
    paddingBottom: 10,
  },
  chartBarGroup: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
  },
  barValue: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  barWrapper: {
    width: 28,
    height: 100,
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 6,
  },
  barLabel: {
    fontSize: 12,
    marginTop: 8,
  },
  heatmapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  heatmapCell: {
    width: 30,
    height: 30,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heatmapCellText: {
    fontSize: 10,
    fontWeight: '700',
  },
  heatmapLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    marginTop: 12,
  },
  heatmapLegendDot: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
  heatmapLegendLabel: {
    fontSize: 11,
  },
  breakdownList: {
    gap: 14,
  },
  breakdownItem: {
    gap: 6,
  },
  breakdownInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  breakdownText: {
    fontSize: 13,
  },
  breakdownPercent: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#10b981',
  },
  progressBarBg: {
    height: 8,
    borderRadius: 10,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#10b981',
    borderRadius: 10,
  },
  bottomNav: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  btnPrimary: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnPrimaryText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  btnSecondary: {
    flex: 1,
    borderWidth: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnSecondaryText: {
    fontSize: 14,
    fontWeight: '600',
  },
});