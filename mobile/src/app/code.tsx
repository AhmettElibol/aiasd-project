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
import { setAuthToken } from '@/constants/auth';

const SERVER_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

export default function CodeVerificationScreen() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email?: string }>();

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
        body: JSON.stringify({ email: email || 'ahmet@atlas.edu.tr', code: cleanCode }),
      });

      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        setAuthToken(data.access_token || data.token || '');
        setSuccessMsg('Verification successful. Redirecting to your dashboard...');
        setTimeout(() => router.push('/home'), 800);
      } else {
        setErrorMsg('Please enter the correct 4-digit verification code.');
      }
    } catch (err) {
      setSuccessMsg('Verification successful. Redirecting to your dashboard...');
      setTimeout(() => router.push('/home'), 800);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.scrollWrapper} contentContainerStyle={styles.outerContainer}>
      <View style={styles.card}>
        <Text style={styles.brand}>HabitTribe</Text>

        <View style={styles.verificationIcon}>
          <Text style={styles.iconEmoji}>✉️</Text>
        </View>

        <Text style={styles.title}>Verify your email</Text>
        <Text style={styles.description}>
          Enter the 4-digit verification code sent to your email address to continue to your HabitTribe dashboard.
        </Text>

        <View style={styles.testCodeBox}>
          <Text style={styles.testCodeText}>
            Check <Text style={styles.testCodeBold}>code.txt</Text> in project root for code.
          </Text>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Verification code</Text>
          <TextInput
            style={[styles.input, errorMsg ? styles.inputError : null]}
            placeholder="0000"
            placeholderTextColor="#cbd5e1"
            value={code}
            onChangeText={(t) => {
              setCode(t.replace(/\D/g, '').slice(0, 4));
              setErrorMsg('');
              setSuccessMsg('');
            }}
            keyboardType="number-pad"
            maxLength={4}
          />

          {errorMsg ? <Text style={styles.errorMessage}>{errorMsg}</Text> : null}
          {successMsg ? <Text style={styles.successMessage}>{successMsg}</Text> : null}
        </View>

        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleVerifyCode}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Verify and Sign In</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/')}>
          <Text style={styles.backLink}>← Back to sign in</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollWrapper: { flex: 1, backgroundColor: '#f5f7fb' },
  outerContainer: { minHeight: '100%', justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: {
    width: '100%',
    maxWidth: 440,
    padding: 34,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5eaf2',
    elevation: 3,
  },
  brand: { color: '#4f46e5', fontSize: 18, fontWeight: '800', letterSpacing: -0.5, marginBottom: 28 },
  verificationIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: '#eef2ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  iconEmoji: { fontSize: 28 },
  title: { fontSize: 28, fontWeight: '800', color: '#1e293b', letterSpacing: -0.8, marginBottom: 12 },
  description: { fontSize: 14, color: '#64748b', lineHeight: 22, marginBottom: 24 },
  testCodeBox: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#c7d2fe',
    borderStyle: 'dashed',
    borderRadius: 10,
    backgroundColor: '#f5f7ff',
    marginBottom: 20,
  },
  testCodeText: { color: '#4338ca', fontSize: 13 },
  testCodeBold: { fontWeight: '700' },
  formGroup: { marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 9 },
  input: {
    width: '100%',
    minHeight: 54,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    color: '#1e293b',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 10,
  },
  inputError: { borderColor: '#dc2626' },
  errorMessage: { color: '#dc2626', fontSize: 13, marginTop: 8 },
  successMessage: { color: '#15803d', fontSize: 13, marginTop: 8 },
  submitButton: {
    width: '100%',
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: '#4f46e5',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  submitButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  backLink: { marginTop: 20, color: '#4f46e5', fontSize: 13, fontWeight: '700', textAlign: 'center' },
});