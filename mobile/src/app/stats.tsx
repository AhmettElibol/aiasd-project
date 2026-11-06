// serves: REQ-003
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';

export default function StatsScreen() {
  const router = useRouter();

  const chartData = [
    { day: 'Pzt', val: 3, heightPct: '75%' },
    { day: 'Sal', val: 4, heightPct: '100%' },
    { day: 'Çar', val: 2, heightPct: '50%' },
    { day: 'Per', val: 3, heightPct: '75%' },
    { day: 'Cum', val: 4, heightPct: '100%' },
    { day: 'Cmt', val: 1, heightPct: '25%' },
    { day: 'Paz', val: 3, heightPct: '75%' },
  ];

  return (
    <ScrollView style={styles.scrollWrapper} contentContainerStyle={styles.outerContainer}>
      <View style={styles.appContainer}>
        {/* TOP HEADER */}
        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={styles.brandLogo}>
              <Text style={styles.logoEmoji}>🔥</Text>
            </View>
            <View>
              <Text style={styles.brandTitle}>HabitTribe</Text>
              <Text style={styles.brandSubtitle}>Progress & Analytics</Text>
            </View>
          </View>

          <View style={styles.userProfileBadge}>
            <View style={styles.avatarSm}>
              <Text style={styles.avatarSmText}>A</Text>
            </View>
            <Text style={styles.userProfileName}>Ahmet</Text>
          </View>
        </View>

        {/* OVERVIEW TITLE */}
        <View style={styles.overviewHeader}>
          <Text style={styles.overviewTitle}>Haftalık İlerleme Özeti (Weekly Progress)</Text>
          <Text style={styles.overviewSubtitle}>
            Son 7 gün içindeki alışkanlık performansı ve seri verileri.
          </Text>
        </View>

        {/* SUMMARY METRICS GRID */}
        <View style={styles.metricsGrid}>
          <View style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>Bu Haftalık Tamamlanan</Text>
              <Text style={styles.metricIcon}>✅</Text>
            </View>
            <Text style={styles.metricValue}>8 Alışkanlık</Text>
            <Text style={styles.metricSub}>Haftalık hedefin %88'i</Text>
          </View>

          <View style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>En Uzun Aktif Seri</Text>
              <Text style={styles.metricIcon}>🔥</Text>
            </View>
            <Text style={styles.metricValue}>5 Gün</Text>
            <Text style={styles.metricSub}>Kesintisiz devam ediyor</Text>
          </View>

          <View style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>Genel Başarı Oranı</Text>
              <Text style={styles.metricIcon}>📊</Text>
            </View>
            <Text style={styles.metricValue}>%85</Text>
            <Text style={styles.metricSub}>Geçen haftaya göre +%12</Text>
          </View>
        </View>

        {/* WEEKLY ACTIVITY CHART */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Son 7 Günlük Aktivite Grafiği</Text>
            <Text style={styles.sectionSubTitle}>Tamamlanan Görev Sayısı</Text>
          </View>

          <View style={styles.chartContainer}>
            {chartData.map((item, index) => (
              <View key={index} style={styles.chartBarGroup}>
                <Text style={styles.barValue}>{item.val}</Text>
                <View style={styles.barWrapper}>
                  <View style={[styles.barFill, { height: item.heightPct }]} />
                </View>
                <Text style={styles.barLabel}>{item.day}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* CATEGORY BREAKDOWN */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Kategoriye Göre Tutarlılık</Text>
          </View>

          <View style={styles.breakdownList}>
            {/* ITEM 1 */}
            <View style={styles.breakdownItem}>
              <View style={styles.breakdownInfo}>
                <Text style={styles.breakdownText}>Kodlama & Yazılım (30 Dk Algoritma)</Text>
                <Text style={styles.breakdownPercent}>%100</Text>
              </View>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: '100%' }]} />
              </View>
            </View>

            {/* ITEM 2 */}
            <View style={styles.breakdownItem}>
              <View style={styles.breakdownInfo}>
                <Text style={styles.breakdownText}>Ders & Akademik (15 Sayfa Teknik Kitap)</Text>
                <Text style={styles.breakdownPercent}>%80</Text>
              </View>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: '80%' }]} />
              </View>
            </View>

            {/* ITEM 3 */}
            <View style={styles.breakdownItem}>
              <View style={styles.breakdownInfo}>
                <Text style={styles.breakdownText}>Sağlık & Yaşam (Su Tüketimi)</Text>
                <Text style={styles.breakdownPercent}>%75</Text>
              </View>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: '75%' }]} />
              </View>
            </View>
          </View>
        </View>

        {/* BOTTOM QUICK LINKS */}
        <View style={styles.bottomNav}>
          <TouchableOpacity
            style={styles.btnSecondary}
            onPress={() => router.push('/habits')}
            activeOpacity={0.8}
          >
            <Text style={styles.btnSecondaryText}>← Back to Habits</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.btnPrimary}
            onPress={() => router.push('/home')}
            activeOpacity={0.8}
          >
            <Text style={styles.btnPrimaryText}>Dashboard →</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollWrapper: {
    flex: 1,
    backgroundColor: '#090d16',
  },
  outerContainer: {
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  appContainer: {
    width: '100%',
    maxWidth: 960,
    backgroundColor: 'rgba(22, 30, 46, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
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
    backgroundColor: '#6366f1',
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
    color: '#f8fafc',
  },
  brandSubtitle: {
    fontSize: 11,
    color: '#94a3b8',
  },
  userProfileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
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
  },
  avatarSmText: {
    color: '#000000',
    fontWeight: 'bold',
    fontSize: 14,
  },
  userProfileName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#f8fafc',
  },
  overviewHeader: {
    marginBottom: 20,
  },
  overviewTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#f8fafc',
  },
  overviewSubtitle: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 4,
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
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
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
    color: '#94a3b8',
  },
  metricIcon: {
    fontSize: 14,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#f8fafc',
  },
  metricSub: {
    fontSize: 11,
    color: '#10b981',
    marginTop: 4,
  },
  sectionCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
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
    color: '#f8fafc',
  },
  sectionSubTitle: {
    fontSize: 12,
    color: '#94a3b8',
  },
  chartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 160,
    paddingTop: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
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
    color: '#f8fafc',
    marginBottom: 4,
  },
  barWrapper: {
    width: 28,
    height: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    backgroundColor: '#6366f1',
    borderRadius: 6,
  },
  barLabel: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 8,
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
    color: '#f8fafc',
  },
  breakdownPercent: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#10b981',
  },
  progressBarBg: {
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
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
    backgroundColor: '#6366f1',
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
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnSecondaryText: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '600',
  },
});