// serves: REQ-001
// POST /auth/code
import { BrandLogo } from '../components/BrandLogo';
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { LANGUAGES } from '../i18n';
import { API_URL, setAuthToken, setAuthUser } from '@/constants/auth';

const DEMO_EMAIL = process.env.EXPO_PUBLIC_REVIEW_EMAIL || 'habittribe.destek@gmail.com';
const DEMO_CODE = process.env.EXPO_PUBLIC_REVIEW_CODE || '4829';

export default function CourseLoginScreen() {
  const router = useRouter();
  const { colors, isDark, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendCode = async () => {
    setError('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setError('Please enter a valid e-mail address.');
      return;
    }

    if (cleanEmail === DEMO_EMAIL.toLowerCase()) {
      router.push({ pathname: '/code', params: { email: cleanEmail } });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.detail || 'Could not send verification code.');
        return;
      }
      router.push({ pathname: '/code', params: { email: cleanEmail } });
    } catch {
      setError('Cannot reach server. Check your internet connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setDemoLoading(true);
    try {
      await fetch(`${API_URL}/auth/code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: DEMO_EMAIL }),
      }).catch(() => null);

      const res = await fetch(`${API_URL}/auth/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: DEMO_EMAIL, code: DEMO_CODE }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && (data.access_token || data.token)) {
        setAuthToken(data.access_token || data.token);
        setAuthUser({
          username: DEMO_EMAIL.split('@')[0],
          full_name: 'HabitTribe Reviewer',
          email: DEMO_EMAIL,
          avatar_url: null,
        });
        router.replace('/home');
      } else {
        setEmail(DEMO_EMAIL);
        router.push({ pathname: '/code', params: { email: DEMO_EMAIL } });
      }
    } catch {
      setError('Cannot reach server for Demo sign-in.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topBar}>
          <View style={styles.langRow}>
            {LANGUAGES.map((lang) => {
              const active = i18n.language === lang.code;
              return (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.flagBtn,
                    {
                      backgroundColor: colors.cardInnerBg,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => i18n.changeLanguage(lang.code)}
                >
                  <Text style={styles.flagText}>{lang.flag}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={[
              styles.themeBtn,
              { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
            ]}
            onPress={toggleTheme}
          >
            <Ionicons
              name={isDark ? 'sunny' : 'moon'}
              size={18}
              color={colors.primary}
            />
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.containerBg, borderColor: colors.border },
          ]}
        >
          <View style={styles.brandHeader}>
            <BrandLogo size={54} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.brandTitle, { color: colors.text }]}>
                HabitTribe
              </Text>
              <Text style={[styles.brandSubtitle, { color: colors.textMuted }]}>
                {t('auth.tagline')}
              </Text>
            </View>
          </View>

          <Text style={[styles.heading, { color: colors.text }]}>
            {t('auth.signInTitle') || 'Sign in with E-mail'}
          </Text>
          <Text style={[styles.subheading, { color: colors.textMuted }]}>
            {t('auth.emailHint') || 'Enter your e-mail address to receive a 4-digit verification code.'}
          </Text>

          <Text style={[styles.label, { color: colors.text }]}>
            {t('auth.emailLabel') || 'E-mail Address'}
          </Text>
          <View
            style={[
              styles.inputWrap,
              {
                backgroundColor: colors.cardInnerBg,
                borderColor: error ? '#ef4444' : colors.border,
              },
            ]}
          >
            <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="name@example.com"
              placeholderTextColor={colors.textMuted}
              value={email}
              onChangeText={(val) => {
                setEmail(val);
                setError('');
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color="#ef4444" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.submitBtn, { backgroundColor: colors.primary }]}
            onPress={handleSendCode}
            disabled={loading || demoLoading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.submitBtnText}>
                {t('auth.continueBtn') || 'Continue'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.demoBtn,
              {
                borderColor: colors.border,
                backgroundColor: colors.cardInnerBg,
              },
            ]}
            onPress={handleDemoLogin}
            disabled={loading || demoLoading}
            activeOpacity={0.8}
          >
            {demoLoading ? (
              <ActivityIndicator color={colors.primary} size="small" />
            ) : (
              <>
                <Ionicons name="flash-outline" size={16} color={colors.primary} />
                <Text style={[styles.demoBtnText, { color: colors.text }]}>
                  {t('auth.demoBtn')}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 58,
    paddingBottom: 32,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  langRow: {
    flexDirection: 'row',
    gap: 8,
  },
  flagBtn: {
    width: 38,
    height: 36,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flagText: {
    fontSize: 16,
  },
  themeBtn: {
    width: 38,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 22,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  brandSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  heading: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 6,
  },
  subheading: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 14,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 14,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  submitBtn: {
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  demoBtn: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  demoBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
