// serves: REQ-003, REQ-004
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

const SERVER_URL = 'http://localhost:8000';

interface HabitItem {
  id: string;
  icon: string;
  name: string;
  description: string;
  streak: number;
  completed: boolean;
}

export default function HabitsScreen() {
  const router = useRouter();

  const [habits, setHabits] = useState<HabitItem[]>([
    {
      id: 'study',
      icon: '📚',
      name: 'Study Session',
      description: 'Make progress toward your learning goals.',
      streak: 5,
      completed: false,
    },
    {
      id: 'reading',
      icon: '📖',
      name: 'Read Book',
      description: 'Spend time reading and learning something new.',
      streak: 3,
      completed: false,
    },
  ]);

  // Tamamlanan alışkanlık hesaplamaları (habits.html script mantığı ile aynı)
  const totalCount = habits.length;
  const completedCount = habits.filter((h) => h.completed).length;
  const activeStreaksCount = totalCount - completedCount;

  // Mark Complete İşlemi (POST /habits/{id}/check-in)
  const handleMarkComplete = async (habitId: string) => {
    const habit = habits.find((h) => h.id === habitId);
    if (!habit || habit.completed) return;

    // Arayüz durumunu hemen güncelle
    setHabits((prev) =>
      prev.map((h) =>
        h.id === habitId ? { ...h, completed: true, streak: h.streak + 1 } : h
      )
    );

    try {
      // Sunucuya check-in isteği gönder
      await fetch(`${SERVER_URL}/habits/${habitId}/check-in`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      // Çevrimdışı/Simüle durumda da lokal durum korunsun
    }
  };

  return (
    <ScrollView style={styles.scrollWrapper} contentContainerStyle={styles.outerContainer}>
      <View style={styles.container}>
        {/* PAGE HEADER */}
        <View style={styles.pageHeader}>
          <View style={styles.headerLeft}>
            <Text style={styles.eyebrow}>HABITTRIBE / PERSONAL SPACE</Text>
            <Text style={styles.title}>My Habits</Text>
            <Text style={styles.subtitle}>Build consistency, one small step at a time.</Text>
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push('/add_habit')}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryButtonPlus}>+</Text>
            <Text style={styles.primaryButtonText}>Add New Habit</Text>
          </TouchableOpacity>
        </View>

        {/* STATS GRID */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total Habits</Text>
            <Text style={styles.statValue}>{totalCount}</Text>
            <Text style={styles.statNote}>Your current routines</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Completed Today</Text>
            <Text style={styles.statValue}>{completedCount}</Text>
            <Text style={styles.statNote}>Keep moving forward</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Active Streaks</Text>
            <Text style={styles.statValue}>{activeStreaksCount}</Text>
            <Text style={styles.statNote}>Habits with an existing streak</Text>
          </View>
        </View>

        {/* TODAY'S ROUTINE SECTION */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today's Routine</Text>
          <View style={styles.habitCountBadge}>
            <Text style={styles.habitCountText}>
              {totalCount} {totalCount === 1 ? 'habit' : 'habits'}
            </Text>
          </View>
        </View>

        {/* HABIT LIST */}
        <View style={styles.habitList}>
          {habits.map((item) => (
            <View key={item.id} style={styles.habitCard}>
              <View style={styles.habitInfo}>
                <View style={styles.habitIconContainer}>
                  <Text style={styles.habitIconEmoji}>{item.icon}</Text>
                </View>

                <View style={styles.habitTextContent}>
                  <Text style={styles.habitName}>{item.name}</Text>
                  <Text style={styles.habitDescription}>{item.description}</Text>

                  <View style={styles.habitMeta}>
                    <Text style={styles.streakText}>🔥 {item.streak}-day streak</Text>
                    <View style={styles.statusBadge}>
                      <Text style={styles.statusText}>
                        {item.completed ? 'Completed today' : 'In progress'}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.completeButton,
                  item.completed && styles.completedButtonState,
                ]}
                onPress={() => handleMarkComplete(item.id)}
                disabled={item.completed}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.completeButtonText,
                    item.completed && styles.completedButtonTextState,
                  ]}
                >
                  {item.completed ? '✓ Completed' : 'Mark Complete'}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        <Text style={styles.notice}>
          Demo note: completion changes are held in this page only and reset when the page reloads.
        </Text>

        {/* BOTTOM NAVIGATION */}
        <View style={styles.bottomNavigation}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => router.push('/')}
          >
            <Text style={styles.secondaryButtonText}>Dashboard</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => router.push('/add_habit')}
          >
            <Text style={styles.secondaryButtonText}>Add a Habit</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollWrapper: {
    flex: 1,
    backgroundColor: '#f5f7fb',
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
    color: '#64748b',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1e293b',
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 6,
  },
  primaryButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4f46e5',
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
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5eaf2',
    borderRadius: 16,
    padding: 16,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1e293b',
  },
  statNote: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 6,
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
    color: '#1e293b',
  },
  habitCountBadge: {
    backgroundColor: '#e9eaff',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  habitCountText: {
    color: '#4338ca',
    fontSize: 12,
    fontWeight: '700',
  },
  habitList: {
    gap: 12,
  },
  habitCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5eaf2',
    borderRadius: 16,
    padding: 18,
    elevation: 1,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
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
    backgroundColor: '#eef2ff',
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
    color: '#1e293b',
  },
  habitDescription: {
    fontSize: 13,
    color: '#64748b',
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
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  completeButton: {
    backgroundColor: '#eef2ff',
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeButtonText: {
    color: '#4338ca',
    fontSize: 14,
    fontWeight: '700',
  },
  completedButtonState: {
    backgroundColor: '#dcfce7',
  },
  completedButtonTextState: {
    color: '#166534',
  },
  notice: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 16,
    lineHeight: 18,
  },
  bottomNavigation: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '700',
  },
});