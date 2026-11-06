// serves: REQ-001, REQ-002
// POST /auth/code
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
import { useRouter } from 'expo-router';

const SERVER_URL = 'http://localhost:8000';

export default function StudentSignInScreen() {
  const router = useRouter();

  const [email, setEmail] = useState('ahmet@atlas.edu.tr');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async () => {
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setErrorMsg('');
    setLoading(true);

    try {
      // Sunucuya POST /auth/code isteği gönder
      const res = await fetch(`${SERVER_URL}/auth/code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail }),
      });

      if (res.ok) {
        // Doğrulama kodları ekranına (code.tsx) e-posta parametresiyle git
        router.push({ pathname: '/code', params: { email: trimmedEmail } });
      } else {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.detail || 'Please enter a valid email address.');
      }
    } catch (err) {
      // Sunucu çevrimdışı olsa bile arayüz akışını test etmeye izin ver
      router.push({ pathname: '/code', params: { email: trimmedEmail } });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.scrollWrapper} contentContainerStyle={styles.outerContainer}>
      <View style={styles.card}>
        {/* BRAND */}
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>H</Text>
          </View>
          <Text style={styles.brandTitle}>HabitTribe</Text>
        </View>

        <Text style={styles.eyebrow}>YOUR GROWTH STARTS HERE</Text>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.description}>
          Build better habits, stay consistent, and track your progress with your student community.
        </Text>

        {/* FEATURE LIST */}
        <View style={styles.featureList}>
          <View style={styles.featureItem}>
            <View style={styles.featureIcon}>
              <Text style={styles.featureIconText}>✓</Text>
            </View>
            <Text style={styles.featureText}>Track your daily habits and streaks</Text>
          </View>

          <View style={styles.featureItem}>
            <View style={styles.featureIcon}>
              <Text style={styles.featureIconText}>↗</Text>
            </View>
            <Text style={styles.featureText}>Monitor your personal progress</Text>
          </View>

          <View style={styles.featureItem}>
            <View style={styles.featureIcon}>
              <Text style={styles.featureIconText}>◎</Text>
            </View>
            <Text style={styles.featureText}>Stay focused on your goals</Text>
          </View>
        </View>

        {/* FORM GROUP */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Student email address</Text>
          <TextInput
            style={[styles.input, errorMsg ? styles.inputError : null]}
            placeholder="student@atlas.edu.tr"
            placeholderTextColor="#94a3b8"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (errorMsg) setErrorMsg('');
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            maxLength={254}
          />

          <Text style={styles.fieldHint}>Use your university email address to continue.</Text>
          {errorMsg ? <Text style={styles.errorMessage}>{errorMsg}</Text> : null}
        </View>

        {/* SUBMIT BUTTON */}
        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleRequestCode}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.submitButtonText}>Send Verification Code</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.privacyNote}>
          For this project demo, the next page uses a fixed verification code. No email is sent by this static page.
        </Text>

        <View style={styles.footer}>
          <Text style={styles.footerText}>HabitTribe · Small steps. Lasting habits.</Text>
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
    minHeight: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    padding: 34,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5eaf2',
    elevation: 3,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.07,
    shadowRadius: 40,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
  },
  brandMark: {
    width: 35,
    height: 35,
    borderRadius: 11,
    backgroundColor: '#4f46e5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  brandMarkText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  brandTitle: {
    color: '#4f46e5',
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  eyebrow: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#1e293b',
    letterSpacing: -0.8,
  },
  description: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 22,
    marginTop: 10,
    marginBottom: 24,
  },
  featureList: {
    gap: 12,
    marginBottom: 24,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  featureIcon: {
    width: 25,
    height: 25,
    borderRadius: 8,
    backgroundColor: '#eef2ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureIconText: {
    color: '#4f46e5',
    fontSize: 13,
    fontWeight: '700',
  },
  featureText: {
    fontSize: 13,
    color: '#475569',
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
  },
  input: {
    width: '100%',
    minHeight: 49,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 11,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#1e293b',
    backgroundColor: '#ffffff',
  },
  inputError: {
    borderColor: '#dc2626',
  },
  fieldHint: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 6,
  },
  errorMessage: {
    fontSize: 12,
    color: '#dc2626',
    marginTop: 6,
  },
  submitButton: {
    width: '100%',
    minHeight: 49,
    borderRadius: 11,
    backgroundColor: '#4f46e5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  privacyNote: {
    marginTop: 20,
    color: '#64748b',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  footer: {
    marginTop: 24,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    alignItems: 'center',
  },
  footerText: {
    color: '#94a3b8',
    fontSize: 11,
  },
});