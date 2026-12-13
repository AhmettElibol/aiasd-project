// serves: REQ-001
// POST /auth/code
// POST /auth/demo
import { BrandLogo } from '../components/BrandLogo';
import React, { useEffect, useState } from 'react';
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
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { LANGUAGES } from '../i18n';
import {
  API_URL,
  PRIVACY_POLICY_URL,
  getAuthToken,
  hydrateAuthStorage,
  isPrivacyAccepted,
  setAuthToken,
  setAuthUser,
  setPrivacyAccepted,
} from '@/constants/auth';

export default function CourseLoginScreen() {
  const router = useRouter();
  const { colors, isDark, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState('');
  const [privacyAccepted, setPrivacyAcceptedState] = useState(isPrivacyAccepted());
  const [showPrivacyPrompt, setShowPrivacyPrompt] = useState(false);
  const [showPolicyFull, setShowPolicyFull] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await hydrateAuthStorage();
      if (!mounted) return;
      if (getAuthToken()) {
        router.replace('/home');
        return;
      }
      const alreadyAccepted = isPrivacyAccepted();
      setPrivacyAcceptedState(alreadyAccepted);
      if (!alreadyAccepted) {
        setShowPrivacyPrompt(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [router]);

  const acceptPrivacy = () => {
    setPrivacyAccepted(true);
    setPrivacyAcceptedState(true);
    setShowPrivacyPrompt(false);
    setShowPolicyFull(false);
  };

  const openFullPrivacyPage = () => {
    Linking.openURL(PRIVACY_POLICY_URL).catch(() => {
      setShowPolicyFull(true);
    });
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
        setError(data.detail || 'Code could not be sent. Please check your e-mail address.');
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
    if (!privacyAccepted) {
      acceptPrivacy();
    }
    setDemoLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/demo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json().catch(() => ({}));
      const token = data.access_token || data.token;
      if (!res.ok || !token) {
        setError(data.detail || String(t('privacyModal.demoError')));
        return;
      }
      setAuthToken(token);
      if (data.user) {
        setAuthUser({
          id: data.user.id,
          username: data.user.username || 'demo',
          full_name: data.user.full_name || data.user.name || 'Demo Student',
          email: data.user.email || data.email || 'habittribe.destek@gmail.com',
          avatar_url: data.user.avatar_url || null,
        });
      }
      router.replace('/home');
    } catch {
      setError('Cannot reach server. Check your internet connection and try again.');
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
            style={styles.privacyCheckRow}
            onPress={() => {
              const next = !privacyAccepted;
              setPrivacyAccepted(next);
              setPrivacyAcceptedState(next);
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
                {t('privacyModal.linkText')}
              </Text>
              .
            </Text>
          </TouchableOpacity>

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
              { backgroundColor: colors.cardInnerBg, borderColor: colors.primary },
            ]}
            onPress={handleDemoLogin}
            disabled={loading || demoLoading}
            activeOpacity={0.85}
          >
            {demoLoading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                <Ionicons name="flash-outline" size={18} color={colors.primary} />
                <Text style={[styles.demoBtnText, { color: colors.primary }]}>
                  Demo
                </Text>
              </>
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
                {t('privacyModal.title')}
              </Text>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator>
              <Text style={[styles.modalText, { color: colors.textMuted }]}>
                Effective Date: November 19, 2026{'\n'}
                Developer: Ahmet Elibol (Atlas University){'\n'}
                App Package: com.example.habittribe{'\n'}
                Contact: 220504015@stu.atlas.edu.tr
                {'\n\n'}
                1. Overview{'\n'}
                HabitTribe is a study habit and streak tracking mobile and web application. This Privacy Policy explains what information the app collects, how it is used, and how third-party services process it.
                {'\n\n'}
                2. Information We Collect{'\n'}
                • Account Information: Your e-mail address used to send a one-time 4-digit verification code for passwordless login.{'\n'}
                • Habit and Streak Records: Habit titles, daily check-in history, streak counts, and reminder schedules that you create in the app.{'\n'}
                • AI Coach Messages: Questions you submit to the HabitTribe AI Coach feature.
                {'\n\n'}
                3. Third-Party LLM Processing (Google Gemini API){'\n'}
                When you use the HabitTribe AI Coach, your chat question along with a summary of your recorded habit titles and streak counts are sent over HTTPS to Google Gemini API (gemini-2.5-flash) to generate personalized study advice. Your messages are never sold or used for advertising.
                {'\n\n'}
                4. Data Storage, Privacy & Account Deletion{'\n'}
                Other Tribe members never see your real name or e-mail address; only anonymized member identifiers and progress counts are shown. You can permanently delete your account and all stored data at any time from Profile → Delete Account.
              </Text>
            </ScrollView>

            <TouchableOpacity style={styles.webPolicyLinkRow} onPress={openFullPrivacyPage}>
              <Ionicons name="open-outline" size={16} color={colors.primary} />
              <Text style={[styles.webPolicyLinkText, { color: colors.primary }]}>
                {t('privacyModal.openBrowser')}
              </Text>
            </TouchableOpacity>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalPrimaryBtn, { backgroundColor: colors.primary }]}
                onPress={acceptPrivacy}
              >
                <Text style={styles.modalPrimaryBtnText}>{t('privacyModal.agreeBtn')}</Text>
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
  demoBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
  },
  demoBtnText: {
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
    maxHeight: '84%',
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
    maxHeight: 300,
    marginBottom: 12,
  },
  modalText: {
    fontSize: 13,
    lineHeight: 20,
  },
  webPolicyLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    marginBottom: 10,
  },
  webPolicyLinkText: {
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'underline',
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
