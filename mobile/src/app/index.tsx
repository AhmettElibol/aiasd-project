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
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { LANGUAGES } from '../i18n';
import { API_URL } from '@/constants/auth';

let hasAcceptedPrivacyInSession = false;

export default function CourseLoginScreen() {
  const router = useRouter();
  const { colors, isDark, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(hasAcceptedPrivacyInSession);
  const [showPrivacyPrompt, setShowPrivacyPrompt] = useState(!hasAcceptedPrivacyInSession);
  const [showPolicyFull, setShowPolicyFull] = useState(false);

  const acceptPrivacy = () => {
    hasAcceptedPrivacyInSession = true;
    setPrivacyAccepted(true);
    setShowPrivacyPrompt(false);
    setShowPolicyFull(false);
  };

  const handleSendCode = async () => {
    setError('');
    if (!privacyAccepted) {
      setShowPrivacyPrompt(true);
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setError('Please enter a valid e-mail address.');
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
        setError(data.detail || 'This e-mail is not registered or code could not be sent.');
        return;
      }
      router.push({ pathname: '/code', params: { email: cleanEmail } });
    } catch {
      setError('Cannot reach server. Check your internet connection and try again.');
    } finally {
      setLoading(false);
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
            {t('auth.emailHint') || 'Enter your registered e-mail address to receive a 4-digit verification code.'}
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
            style={styles.privacyCheckRow}
            onPress={() => {
              const next = !privacyAccepted;
              hasAcceptedPrivacyInSession = next;
              setPrivacyAccepted(next);
            }}
            activeOpacity={0.75}
          >
            <Ionicons
              name={privacyAccepted ? 'checkbox' : 'square-outline'}
              size={20}
              color={privacyAccepted ? colors.primary : colors.textMuted}
            />
            <Text style={[styles.privacyCheckText, { color: colors.textMuted }]}>
              I have read and agree to the{' '}
              <Text
                style={{ color: colors.primary, fontWeight: '700', textDecorationLine: 'underline' }}
                onPress={() => setShowPolicyFull(true)}
              >
                Privacy Policy & User Agreement
              </Text>
              .
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.submitBtn, { backgroundColor: colors.primary }]}
            onPress={handleSendCode}
            disabled={loading}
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
        </View>
      </ScrollView>

      {/* FIRST-LAUNCH PRIVACY PROMPT & FULL PRIVACY POLICY MODAL */}
      <Modal
        visible={showPrivacyPrompt || showPolicyFull}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (privacyAccepted) {
            setShowPolicyFull(false);
            setShowPrivacyPrompt(false);
          }
        }}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.containerBg, borderColor: colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Ionicons name="shield-checkmark" size={24} color={colors.primary} />
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Privacy Policy & Data Protection
              </Text>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator>
              <Text style={[styles.modalText, { color: colors.textMuted }]}>
                Welcome to HabitTribe. Before you sign in or use our services, please review how we handle your personal data:
                {'\n\n'}
                1. Data Collected: We collect only your e-mail address for authentication and your habit tracking records, streaks, and optional profile details to sync your progress across devices.
                {'\n\n'}
                2. AI Coach Disclosure: HabitTribe includes an AI Habit Coach powered by third-party large language models. Your habit summaries are processed solely to generate personalized guidance, and all AI outputs are clearly labeled as AI-generated content.
                {'\n\n'}
                3. Data Security & Deletion: Your data is transmitted securely over HTTPS. You can permanently delete your account and all associated data at any time from the Profile screen.
                {'\n\n'}
                4. Contact: For privacy inquiries, contact habittribe.destek@gmail.com.
              </Text>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalPrimaryBtn, { backgroundColor: colors.primary }]}
                onPress={acceptPrivacy}
              >
                <Text style={styles.modalPrimaryBtnText}>Agree & Continue</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  privacyCheckRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 14,
  },
  privacyCheckText: {
    fontSize: 12,
    lineHeight: 18,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    flex: 1,
  },
  modalBody: {
    maxHeight: 280,
    marginBottom: 16,
  },
  modalText: {
    fontSize: 13,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
  },
  modalPrimaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPrimaryBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
