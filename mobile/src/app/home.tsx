// serves: REQ-001, REQ-002
// GET /auth/me
// POST /habits/{id}/check-in
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';

interface HabitItem {
  id: string;
  name: string;
  category: 'code' | 'study' | 'health';
  categoryLabel: string;
  meta: string;
  done: boolean;
}

export default function HomeScreen() {
  const router = useRouter();

  // Tamamlanma durumu kontrolü (15 Sayfa Teknik Kitap Okuma dinamik tamamlanır)
  const [habits, setHabits] = useState<HabitItem[]>([
    {
      id: '1',
      name: '30 Dk Algoritma / Kodlama',
      category: 'code',
      categoryLabel: 'Kodlama',
      meta: 'Hedef: Her Gün | Streak: 12 Gün',
      done: true,
    },
    {
      id: '2',
      name: '15 Sayfa Teknik Kitap Okuma',
      category: 'study',
      categoryLabel: 'Ders',
      meta: 'Hedef: Her Gün | Streak: 5 Gün',
      done: false,
    },
    {
      id: '3',
      name: '2.5 Litre Su Tüketimi',
      category: 'health',
      categoryLabel: 'Sağlık',
      meta: 'Hedef: Her Gün | Streak: 8 Gün',
      done: true,
    },
    {
      id: '4',
      name: 'Sabah Yürüyüşü (3 km)',
      category: 'health',
      categoryLabel: 'Sağlık',
      meta: 'Hedef: Pazartesi, Çarşamba, Cuma',
      done: true,
    },
  ]);

  const completedCount = habits.filter((h) => h.done).length;
  const totalCount = habits.length;
  const progressPercent = Math.round((completedCount / totalCount) * 100);

  // Tamamla butonuna basıldığında metrikleri dinamik %100 ve 4/4 yapar
  const handleCompleteHabit = (id: string) => {
    setHabits((prev) =>
      prev.map((h) => (h.id === id ? { ...h, done: true } : h))
    );
    Alert.alert('Tebrikler! 🎉', 'Alışkanlık başarıyla tamamlandı.');
  };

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
              <Text style={styles.brandSubtitle}>Google Play Release Prototype</Text>
            </View>
          </View>

          <View style={styles.userProfile}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>A</Text>
            </View>
            <View>
              <Text style={styles.userName}>Ahmet</Text>
              <Text style={styles.userId}>ID: 220504024</Text>
            </View>
          </View>
        </View>

        {/* METRICS GRID */}
        <View style={styles.metricsGrid}>
          <View style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>Active Streak</Text>
              <Text style={styles.metricIcon}>🔥</Text>
            </View>
            <Text style={styles.metricValue}>12 Gün</Text>
            <Text style={styles.metricSub}>↑ Rekora 3 gün kaldı</Text>
          </View>

          <View style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>Bugün Tamamlanan</Text>
              <Text style={styles.metricIcon}>🎯</Text>
            </View>
            <Text style={styles.metricValue}>
              {completedCount} / {totalCount}
            </Text>
            <Text style={styles.metricSub}>Tamamlanma oranı %{progressPercent}</Text>
          </View>

          <View style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>Tribe Sıralaması</Text>
              <Text style={styles.metricIcon}>👑</Text>
            </View>
            <Text style={styles.metricValue}>#1</Text>
            <Text style={styles.metricSub}>Grup Lideri (220504024)</Text>
          </View>
        </View>

        {/* DASHBOARD CONTENT (LEFT & RIGHT COLUMNS) */}
        <View style={styles.dashboardContent}>
          {/* LEFT COLUMN: TODAY'S TASKS */}
          <View style={styles.leftColumn}>
            {/* PROGRESS BANNER */}
            <View style={styles.progressBanner}>
              <View style={styles.progressInfo}>
                <Text style={styles.progressTitle}>Günlük Genel İlerleme</Text>
                <Text style={styles.progressPercentText}>%{progressPercent}</Text>
              </View>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
              </View>
            </View>

            {/* SECTION HEADER */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Bugünün Alışkanlıkları</Text>
              <TouchableOpacity
                style={styles.btnAdd}
                onPress={() => router.push('/add_habit')}
                activeOpacity={0.8}
              >
                <Text style={styles.btnAddText}>+ Yeni Ekle</Text>
              </TouchableOpacity>
            </View>

            {/* HABIT LIST */}
            <View style={styles.habitList}>
              {habits.map((item) => (
                <View key={item.id} style={styles.habitCard}>
                  <View style={styles.habitDetails}>
                    <View style={styles.habitTitleRow}>
                      <Text style={styles.habitName}>{item.name}</Text>
                      <View
                        style={[
                          styles.badge,
                          item.category === 'code' && styles.badgeCode,
                          item.category === 'study' && styles.badgeStudy,
                          item.category === 'health' && styles.badgeHealth,
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgeText,
                            item.category === 'code' && styles.badgeTextCode,
                            item.category === 'study' && styles.badgeTextStudy,
                            item.category === 'health' && styles.badgeTextHealth,
                          ]}
                        >
                          {item.categoryLabel}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.habitMeta}>{item.meta}</Text>
                  </View>

                  {item.done ? (
                    <TouchableOpacity style={[styles.btnCheck, styles.btnCheckDone]} disabled>
                      <Text style={styles.btnCheckDoneText}>Tamamlandı ✓</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={styles.btnCheck}
                      onPress={() => handleCompleteHabit(item.id)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.btnCheckText}>Tamamla ✓</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          </View>

          {/* RIGHT COLUMN: TRIBE STATUS */}
          <View style={styles.rightColumn}>
            <View style={styles.tribeCard}>
              <View style={[styles.sectionHeader, { marginBottom: 12 }]}>
                <Text style={[styles.sectionTitle, { fontSize: 15 }]}>Grup Üyeleri (Tribe)</Text>
              </View>

              <View style={styles.tribeMember}>
                <View style={styles.memberInfo}>
                  <View style={styles.memberAvatar}>
                    <Text style={styles.memberAvatarText}>23</Text>
                  </View>
                  <View>
                    <Text style={styles.memberName}>230508016</Text>
                    <Text style={styles.memberStatusActive}>3/3 Tamamladı 🔥</Text>
                  </View>
                </View>
              </View>

              <View style={styles.tribeMember}>
                <View style={styles.memberInfo}>
                  <View style={styles.memberAvatar}>
                    <Text style={styles.memberAvatarText}>22</Text>
                  </View>
                  <View>
                    <Text style={styles.memberName}>220504010</Text>
                    <Text style={styles.memberStatus}>2/3 Tamamladı</Text>
                  </View>
                </View>
              </View>

              <View style={[styles.tribeMember, { borderBottomWidth: 0 }]}>
                <View style={styles.memberInfo}>
                  <View style={styles.memberAvatar}>
                    <Text style={styles.memberAvatarText}>22</Text>
                  </View>
                  <View>
                    <Text style={styles.memberName}>220504011</Text>
                    <Text style={styles.memberStatus}>1/3 Tamamladı</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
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
  userProfile: {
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
    color: '#f8fafc',
  },
  userId: {
    fontSize: 11,
    color: '#94a3b8',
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
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.25)',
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
    color: '#f8fafc',
  },
  progressPercentText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#10b981',
  },
  progressBarBg: {
    height: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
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
    color: '#f8fafc',
  },
  btnAdd: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  btnAddText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  habitList: {
    gap: 12,
  },
  habitCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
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
    color: '#f8fafc',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  badgeCode: {
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  badgeStudy: {
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    borderColor: 'rgba(59, 130, 246, 0.3)',
  },
  badgeHealth: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeTextCode: { color: '#c084fc' },
  badgeTextStudy: { color: '#60a5fa' },
  badgeTextHealth: { color: '#34d399' },
  habitMeta: {
    fontSize: 12,
    color: '#94a3b8',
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
  btnCheckDone: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'transparent',
  },
  btnCheckDoneText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
  },
  tribeCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 14,
    padding: 16,
    marginTop: 10,
  },
  tribeMember: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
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
    backgroundColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  memberName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#f8fafc',
  },
  memberStatusActive: {
    fontSize: 11,
    color: '#10b981',
    fontWeight: '600',
  },
  memberStatus: {
    fontSize: 11,
    color: '#94a3b8',
  },
});