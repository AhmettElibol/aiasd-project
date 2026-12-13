// serves: REQ-003
// GET /explore
// POST /habits
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { getAuthToken } from '@/constants/auth';
import { useTheme } from '../context/ThemeContext';

const SERVER_URL = process.env.EXPO_PUBLIC_API_URL || 'https://aiasd-project-hlx6.onrender.com';

interface ExploreHabit {
  id: string;
  name: string;
  category: string;
  users?: string | number;
  icon?: string;
  color?: string;
  duration?: number;
  frequency?: string;
}

export default function ExploreScreen() {
  const { colors, isDark } = useTheme();
  const { t, i18n } = useTranslation();

  const [items, setItems] = useState<ExploreHabit[]>([]);
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchExploreHabits = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const token = getAuthToken();
      const res = await fetch(`${SERVER_URL}/explore?lang=${encodeURIComponent(i18n.language || 'tr')}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      const list = Array.isArray(data) ? data : data.items || data.habits || [];
      setItems(list);
    } catch (err: any) {
      setItems([]);
      setErrorMsg(err?.message || 'Error');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchExploreHabits();
    }, [fetchExploreHabits])
  );

  const handleAddPreset = async (item: ExploreHabit) => {
    const token = getAuthToken();
    if (!token) {
      Alert.alert(t('tabs.profile'), t('explore.authRequired'));
      return;
    }

    setJoiningId(item.id);
    try {
      const res = await fetch(`${SERVER_URL}/habits`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: t(`explore.items.${item.id}`, item.name),
          explore_id: item.id,
          category: item.category || 'General',
          frequency: item.frequency || 'Daily',
          duration: item.duration || 15,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Error');
      }

      Alert.alert('🎉', `"${t(`explore.items.${item.id}`, item.name)}"`);
    } catch (err: any) {
      Alert.alert(t('explore.errorTitle'), err?.message || t('explore.errorTitle'));
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <View style={[styles.outerContainer, { backgroundColor: colors.bg }]}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {t('explore.title')}
          </Text>
          <Text style={[styles.subTitle, { color: colors.textMuted }]}>
            {t('explore.subtitle')}
          </Text>
        </View>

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
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {errorMsg}
            </Text>
            <TouchableOpacity
              style={[styles.retryButton, { backgroundColor: colors.primary }]}
              onPress={fetchExploreHabits}
            >
              <Text style={styles.joinText}>{t('explore.retry')}</Text>
            </TouchableOpacity>
          </View>
        ) : items.length === 0 ? (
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
          <FlatList
            data={items}
            keyExtractor={(item) => String(item.id)}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContainer}
            renderItem={({ item }) => (
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.containerBg,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.iconContainer,
                    {
                      backgroundColor: isDark
                        ? 'rgba(99, 102, 241, 0.16)'
                        : item.color || '#eef2ff',
                    },
                  ]}
                >
                  <Text style={styles.icon}>{item.icon || '✨'}</Text>
                </View>

                <View style={styles.info}>
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: colors.badgeBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        { color: isDark ? '#a5b4fc' : '#475569' },
                      ]}
                    >
                      {t(`categories.${item.category}`, item.category)}
                    </Text>
                  </View>
                  <Text style={[styles.title, { color: colors.text }]}>
                    {t(`explore.items.${item.id}`, item.name)}
                  </Text>
                  {item.users !== undefined ? (
                    <Text style={[styles.usersText, { color: colors.textMuted }]}>
                      👥 {item.users} {t('explore.applying')}
                    </Text>
                  ) : null}
                </View>

                <TouchableOpacity
                  style={[styles.joinButton, { backgroundColor: colors.primary }]}
                  activeOpacity={0.8}
                  disabled={joiningId === item.id}
                  onPress={() => handleAddPreset(item)}
                >
                  {joiningId === item.id ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.joinText}>{t('explore.join')}</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    alignItems: 'center',
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 600,
    paddingHorizontal: 20,
    paddingTop: 36,
  },
  header: {
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subTitle: {
    fontSize: 14,
    marginTop: 4,
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyCard: {
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    gap: 14,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  retryButton: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
  },
  listContainer: {
    paddingBottom: 30,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  icon: {
    fontSize: 22,
  },
  info: {
    flex: 1,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 4,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  usersText: {
    fontSize: 12,
  },
  joinButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginLeft: 10,
    minWidth: 74,
    alignItems: 'center',
  },
  joinText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
});