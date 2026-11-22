import { cloneElement as _cloneEl } from 'react';
import { Platform as _RNPlatform, StyleSheet as _RNStyleSheet, Text as _RNText, TextInput as _RNTextInput } from 'react-native';
import { useFonts as _useFonts } from 'expo-font';
import { BrandLogo } from '../components/BrandLogo';
import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { Stack, useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { getAuthToken } from '@/constants/auth';
import '../i18n';

function BottomTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const { colors } = useTheme();
  const { t } = useTranslation();

  // Giriş ve kod ekranlarında alt menüyü gizle
  if (pathname === '/' || pathname === '/index' || pathname === '/code') {
    return null;
  }

  const tabs = [
    { name: '/home', label: t('tabs.home'), icon: 'home-outline' as const, activeIcon: 'home' as const },
    { name: '/habits', label: t('tabs.habits'), icon: 'checkmark-circle-outline' as const, activeIcon: 'checkmark-circle' as const },
    { name: '/explore', label: t('tabs.explore'), icon: 'compass-outline' as const, activeIcon: 'compass' as const },
    { name: '/stats', label: t('tabs.stats'), icon: 'bar-chart-outline' as const, activeIcon: 'bar-chart' as const },
    { name: '/chat', label: t('tabs.chat'), icon: 'sparkles-outline' as const, activeIcon: 'sparkles' as const },
    { name: '/profile', label: t('tabs.profile'), icon: 'person-outline' as const, activeIcon: 'person' as const },
  ];

  return (
    <View
      style={[
        styles.tabBar,
        {
          backgroundColor: colors.tabBarBg,
          borderTopColor: colors.border,
        },
      ]}
    >
      {tabs.map((tab) => {
        const isActive = pathname === tab.name;
        const color = isActive ? colors.primary : colors.textMuted;
        return (
          <TouchableOpacity
            key={tab.name}
            style={styles.tabItem}
            onPress={() => {
              if (!isActive) {
                router.replace(tab.name as any);
              }
            }}
            activeOpacity={0.75}
          >
            <Ionicons
              name={isActive ? tab.activeIcon : tab.icon}
              size={22}
              color={color}
            />
            <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function AppNavigator() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const pathname = usePathname();

  const [splashVisible, setSplashVisible] = useState(true);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(0.88)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 6,
      tension: 45,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
      }).start(() => {
        setSplashVisible(false);
      });
    }, 1600);

    return () => clearTimeout(timer);
  }, [fadeAnim, scaleAnim]);

  // Oturum kontrolü: Token yoksa korumalı sayfalardan giriş ekranına at
  useEffect(() => {
    if (splashVisible) return;
    const token = getAuthToken();
    const isPublic = pathname === '/' || pathname === '/index' || pathname === '/code';
    if (!token && !isPublic) {
      router.replace('/');
    }
  }, [splashVisible, pathname, router]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="code" />
          <Stack.Screen name="home" />
          <Stack.Screen name="habits" />
          <Stack.Screen name="add_habit" />
          <Stack.Screen name="explore" />
          <Stack.Screen name="stats" />
          <Stack.Screen name="chat" />
          <Stack.Screen name="profile" />
        </Stack>
      </View>

      <BottomTabBar />

      {splashVisible ? (
        <Animated.View
          style={[
            styles.splashOverlay,
            { backgroundColor: colors.bg, opacity: fadeAnim },
          ]}
        >
          <Animated.View
            style={[
              styles.splashContent,
              { transform: [{ scale: scaleAnim }] },
            ]}
          >
            <View
              style={[
                styles.splashLogoRing,
                {
                  backgroundColor: isDark
                    ? 'rgba(99, 102, 241, 0.16)'
                    : '#eef2ff',
                  borderColor: isDark
                    ? 'rgba(99, 102, 241, 0.35)'
                    : '#c7d2fe',
                },
              ]}
            >
              <BrandLogo size={92} />
            </View>

            <Text style={[styles.splashTitle, { color: colors.text }]}>
              HabitTribe
            </Text>
            <Text style={[styles.splashTagline, { color: colors.textMuted }]}>
              Small steps. Lasting habits.
            </Text>

            <ActivityIndicator
              size="small"
              color={colors.primary}
              style={{ marginTop: 28 }}
            />
          </Animated.View>
        </Animated.View>
      ) : null}
    </View>
  );
}


const applyGlobalFont = () => {
  const patchComponent = (Comp: any) => {
    if (!Comp?.render || Comp.__coolveticaPatched) return;
    Comp.__coolveticaPatched = true;
    const origRender = Comp.render;
    Comp.render = function (...args: any[]) {
      const el = origRender.call(this, ...args);
      if (!el || !el.props) return el;
      const flat = _RNStyleSheet.flatten(el.props.style) || {};
      const override: any = { fontFamily: 'CoolveticaRg' };
      if (_RNPlatform.OS === 'android' && flat.fontWeight) {
        override.fontWeight = 'normal';
      }
      return _cloneEl(el, {
        style: [el.props.style, override],
      });
    };
  };
  patchComponent(_RNText);
  patchComponent(_RNTextInput);
};

export default function RootLayout() {
  const [fontsLoaded] = _useFonts({
    CoolveticaRg: require('../../assets/fonts/CoolveticaRg.ttf'),
  });
  if (fontsLoaded) {
    applyGlobalFont();
  }

  return (
    <ThemeProvider>
      <AppNavigator />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    height: 64,
    paddingBottom: 6,
    paddingTop: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  splashOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  splashContent: {
    alignItems: 'center',
  },
  splashLogoRing: {
    width: 112,
    height: 112,
    borderRadius: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  splashLogoBox: {
    width: 82,
    height: 82,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashTitle: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  splashTagline: {
    fontSize: 14,
    marginTop: 6,
  },
});