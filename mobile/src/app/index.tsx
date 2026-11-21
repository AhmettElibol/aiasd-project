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

type AuthMode = 'login' | 'register' | 'forgot';

export default function AuthScreen() {
  const router = useRouter();
  const { colors, isDark, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();

  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStep, setResetStep] = useState<'email' | 'verify'>('email');

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError('');
    setInfoMsg('');
    setResetStep('email');
  };

  const handleSubmit = async () => {
    setError('');
    setInfoMsg('');

    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim();
    const cleanFullName = fullName.trim();

    if (mode === 'login') {
      if (!cleanEmail.includes('@') || password.length < 4) {
        setError('Geçerli bir e-posta ve en az 4 karakterli şifre girin.');
        return;
      }
    } else if (mode === 'register') {
      if (cleanUsername.length < 3 || !cleanFullName || !cleanEmail.includes('@') || password.length < 4) {
        setError('Kullanıcı adı (en az 3 karakter), ad soyad, geçerli e-posta ve en az 4 karakterli şifre zorunludur.');
        return;
      }
    } else if (mode === 'forgot') {
      if (!cleanEmail.includes('@')) {
        setError('Lütfen geçerli bir e-posta adresi girin.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.detail || 'Giriş başarısız.');
          return;
        }
        setAuthToken(data.access_token || data.token || 'session-token');
        setAuthUser({
          id: data.user?.id,
          username: data.user?.username || cleanEmail.split('@')[0],
          full_name: data.user?.full_name || data.user?.name || cleanEmail.split('@')[0],
          email: data.user?.email || cleanEmail,
          avatar_url: data.user?.avatar_url || null,
        });
        router.replace('/home');
      } else if (mode === 'register') {
        const res = await fetch(`${API_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: cleanUsername,
            full_name: cleanFullName,
            email: cleanEmail,
            password,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.detail || 'Kayıt işlemi başarısız.');
          return;
        }
        setAuthToken(data.access_token || data.token || 'session-token');
        setAuthUser({
          id: data.user?.id,
          username: data.user?.username || cleanUsername,
          full_name: data.user?.full_name || cleanFullName,
          email: data.user?.email || cleanEmail,
          avatar_url: data.user?.avatar_url || null,
        });
        router.replace('/home');
      } else if (mode === 'forgot') {
        if (resetStep === 'email') {
          const res = await fetch(`${API_URL}/auth/forgot-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: cleanEmail }),
          });
          const data = await res.json();
          if (!res.ok) {
            setError(data.detail || 'Kod gönderilemedi.');
            return;
          }
          setResetStep('verify');
          setInfoMsg(t('auth.codeSentHint'));
        } else {
          const res = await fetch(`${API_URL}/auth/reset-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: cleanEmail,
              code: resetCode.trim(),
              new_password: newPassword,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            setError(data.detail || 'Şifre güncellenemedi.');
            return;
          }
          setMode('login');
          setPassword('');
          setInfoMsg(t('auth.passwordResetSuccess'));
        }
      }
    } catch {
      setError('Sunucuya bağlanılamadı.');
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
        contentContainerStyle={[styles.scrollContainer, { backgroundColor: colors.bg }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Üst Dil ve Tema Çubuğu */}
        <View style={styles.topBar}>
          <View style={styles.langRow}>
            {LANGUAGES.map((lang) => {
              const selected = i18n.language === lang.code;
              return (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.flagBtn,
                    {
                      backgroundColor: colors.cardBg,
                      borderColor: selected ? colors.primary : colors.border,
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
              { backgroundColor: colors.cardBg, borderColor: colors.border },
            ]}
            onPress={toggleTheme}
          >
            <Ionicons
              name={isDark ? 'sunny' : 'moon'}
              size={18}
              color={isDark ? '#facc15' : colors.primary}
            />
          </TouchableOpacity>
        </View>

        {/* Ana Auth Kartı */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.containerBg, borderColor: colors.border },
          ]}
        >
          <View style={styles.brandHeader}>
            <View style={[styles.logoBox, { backgroundColor: colors.primary }]}>
              <Ionicons name="flame" size={26} color="#ffffff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.brandTitle, { color: colors.text }]}>HabitTribe</Text>
              <Text style={[styles.brandSubtitle, { color: colors.textMuted }]}>
                {t('auth.tagline')}
              </Text>
            </View>
          </View>

          {mode !== 'forgot' && (
            <View style={[styles.tabSwitcher, { backgroundColor: colors.cardInnerBg }]}>
              <TouchableOpacity
                style={[
                  styles.switchTab,
                  mode === 'login' && { backgroundColor: colors.primary },
                ]}
                onPress={() => switchMode('login')}
              >
                <Text
                  style={[
                    styles.switchTabText,
                    { color: mode === 'login' ? '#ffffff' : colors.textMuted },
                  ]}
                >
                  {t('auth.signIn')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.switchTab,
                  mode === 'register' && { backgroundColor: colors.primary },
                ]}
                onPress={() => switchMode('register')}
              >
                <Text
                  style={[
                    styles.switchTabText,
                    { color: mode === 'register' ? '#ffffff' : colors.textMuted },
                  ]}
                >
                  {t('auth.signUp')}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {mode === 'forgot' && (
            <View style={{ marginBottom: 16 }}>
              <Text style={[styles.forgotHeading, { color: colors.text }]}>
                {t('auth.forgotTitle')}
              </Text>
              <Text style={[styles.forgotSub, { color: colors.textMuted }]}>
                {t('auth.forgotDesc')}
              </Text>
            </View>
          )}

          {/* Kayıt Ol: Kullanıcı Adı & Ad Soyad */}
          {mode === 'register' && (
            <>
              <Text style={[styles.label, { color: colors.text }]}>
                {t('auth.usernameLabel', 'Kullanıcı Adı')}
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
                ]}
              >
                <Ionicons name="at-outline" size={18} color={colors.textMuted} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder={t('auth.usernamePlaceholder', 'kullanici_adi')}
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  value={username}
                  onChangeText={setUsername}
                />
              </View>

              <Text style={[styles.label, { color: colors.text }]}>
                {t('auth.nameLabel')}
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
                ]}
              >
                <Ionicons name="person-outline" size={18} color={colors.textMuted} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder={t('auth.namePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  value={fullName}
                  onChangeText={setFullName}
                />
              </View>
            </>
          )}

          {/* E-posta Adresi */}
          <Text style={[styles.label, { color: colors.text }]}>
            {t('auth.emailLabel')}
          </Text>
          <View
            style={[
              styles.inputWrap,
              { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
            ]}
          >
            <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="ornek@mail.com"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          {/* Şifre (Giriş & Kayıt) */}
          {mode !== 'forgot' && (
            <>
              <Text style={[styles.label, { color: colors.text }]}>
                {t('auth.passwordLabel')}
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
                ]}
              >
                <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword((prev) => !prev)}>
                  <Ionicons
                    name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                    size={18}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </>
          )}

          {/* Şifremi Unuttum Doğrulama Adımı */}
          {mode === 'forgot' && resetStep === 'verify' && (
            <>
              <Text style={[styles.label, { color: colors.text }]}>
                {t('auth.codeLabel')}
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
                ]}
              >
                <Ionicons name="key-outline" size={18} color={colors.textMuted} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="1234"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  maxLength={4}
                  value={resetCode}
                  onChangeText={setResetCode}
                />
              </View>

              <Text style={[styles.label, { color: colors.text }]}>
                {t('auth.newPasswordLabel')}
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
                ]}
              >
                <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  value={newPassword}
                  onChangeText={setNewPassword}
                />
              </View>
            </>
          )}

          {mode === 'login' && (
            <TouchableOpacity
              style={{ alignSelf: 'flex-end', marginBottom: 14 }}
              onPress={() => switchMode('forgot')}
            >
              <Text style={[styles.linkText, { color: colors.primary }]}>
                {t('auth.forgotLink')}
              </Text>
            </TouchableOpacity>
          )}

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color="#ef4444" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {infoMsg ? (
            <View style={styles.infoBox}>
              <Ionicons name="checkmark-circle" size={16} color="#10b981" />
              <Text style={styles.infoText}>{infoMsg}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.submitBtn, { backgroundColor: colors.primary }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.submitBtnText}>
                {mode === 'login'
                  ? t('auth.signIn')
                  : mode === 'register'
                  ? t('auth.signUp')
                  : resetStep === 'email'
                  ? t('auth.sendResetCode')
                  : t('auth.resetPasswordBtn')}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.bottomSwitch}
            onPress={() =>
              switchMode(mode === 'login' ? 'register' : 'login')
            }
          >
            <Text style={[styles.bottomSwitchText, { color: colors.textMuted }]}>
              {mode === 'forgot'
                ? t('auth.backToLogin')
                : mode === 'login'
                ? t('auth.noAccount')
                : t('auth.hasAccount')}
            </Text>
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
    paddingTop: 52,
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
    padding: 22,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 22,
  },
  logoBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  brandSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  tabSwitcher: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  switchTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
  },
  switchTabText: {
    fontSize: 14,
    fontWeight: '700',
  },
  forgotHeading: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  forgotSub: {
    fontSize: 13,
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
  linkText: {
    fontSize: 12,
    fontWeight: '600',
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
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  infoText: {
    color: '#10b981',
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
  bottomSwitch: {
    marginTop: 18,
    alignItems: 'center',
  },
  bottomSwitchText: {
    fontSize: 13,
    fontWeight: '600',
  },
});