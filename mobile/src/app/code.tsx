// serves: REQ-001
// POST /auth/token
// GET /auth/me
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { setAuthToken } from '@/constants/auth';
import { useTheme } from '../context/ThemeContext';

const SERVER_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

export default function CodeVerificationScreen() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email?: string }>();
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();

  const [code, setCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerifyCode = async () => {
    const cleanCode = code.replace(/\D/g, '').slice(0, 4);

    if (cleanCode.length !== 4) {
      setErrorMsg('Please enter the correct 4-digit verification code.');
      setSuccessMsg('');
      return;
    }

    setErrorMsg('');
    setLoading(true);

    try {
      const res = await fetch(`${SERVER_URL}/auth/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email || '', code: cleanCode }),
      });

      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        setAuthToken(data.access_token || data.token || '');
        setSuccessMsg('Verification successful. Redirecting to your dashboard...');
        setTimeout(() => router.push('/home'), 600);
      } else {
        setErrorMsg('Please enter the correct 4-digit verification code.');
      }
    } catch {
      setErrorMsg('Cannot reach server. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={[styles.scrollWrapper, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.outerContainer}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: colors.containerBg, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.brand, { color: colors.primary }]}>HabitTribe</Text>

        <View
          style={[
            styles.verificationIcon,
            { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.15)' : '#eef2ff' },
          ]}
        >
          <Text style={styles.iconEmoji}>✉️</Text>
        </View>

        <Text style={[styles.title, { color: colors.text }]}>
          {t('auth.verifyTitle')}
        </Text>
        <Text style={[styles.description, { color: colors.textMuted }]}>
          {email ? `${email} — ` : ''}
          {t('auth.desc')}
        </Text>

        <View
          style={[
            styles.testCodeBox,
            {
              backgroundColor: isDark ? 'rgba(99, 102, 241, 0.1)' : '#f5f7ff',
              borderColor: isDark ? 'rgba(99, 102, 241, 0.4)' : '#c7d2fe',
            },
          ]}
        >
          <Text style={[styles.testCodeText, { color: isDark ? '#a5b4fc' : '#4338ca' }]}>
            Check <Text style={styles.testCodeBold}>code.txt</Text> in project root for code.
          </Text>
        </View>

        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>
            {t('auth.verifyTitle')} (4-digit)
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.cardInnerBg,
                borderColor: errorMsg ? '#ef4444' : colors.border,
                color: colors.text,
              },
            ]}
            placeholder="0000"
            placeholderTextColor={colors.textMuted}
            value={code}
            onChangeText={(tVal) => {
              setCode(tVal.replace(/\D/g, '').slice(0, 4));
              setErrorMsg('');
              setSuccessMsg('');
            }}
            keyboardType="number-pad"
            maxLength={4}
          />

          {errorMsg ? <Text style={styles.errorMessage}>{errorMsg}</Text> : null}
          {successMsg ? (
            <Text style={[styles.successMessage, { color: isDark ? '#34d399' : '#15803d' }]}>
              {successMsg}
            </Text>
          ) : null}
        </View>

        <TouchableOpacity
          style={[styles.submitButton, { backgroundColor: colors.primary }]}
          onPress={handleVerifyCode}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>{t('auth.verifyBtn')}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/')}>
          <Text style={[styles.backLink, { color: colors.primary }]}>
            {t('auth.backToSignIn')}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollWrapper: { flex: 1 },
  outerContainer: { minHeight: '100%', justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: {
    width: '100%',
    maxWidth: 440,
    padding: 34,
    borderRadius: 20,
    borderWidth: 1,
    elevation: 3,
  },
  brand: { fontSize: 18, fontWeight: '800', letterSpacing: -0.5, marginBottom: 28 },
  verificationIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  iconEmoji: { fontSize: 28 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.8, marginBottom: 12 },
  description: { fontSize: 14, lineHeight: 22, marginBottom: 24 },
  testCodeBox: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 10,
    marginBottom: 20,
  },
  testCodeText: { fontSize: 13 },
  testCodeBold: { fontWeight: '700' },
  formGroup: { marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 9 },
  input: {
    width: '100%',
    minHeight: 54,
    borderWidth: 1,
    borderRadius: 12,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 10,
  },
  errorMessage: { color: '#ef4444', fontSize: 13, marginTop: 8 },
  successMessage: { fontSize: 13, marginTop: 8 },
  submitButton: {
    width: '100%',
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  submitButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  backLink: { marginTop: 20, fontSize: 13, fontWeight: '700', textAlign: 'center' },
});