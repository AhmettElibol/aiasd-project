import { BrandLogo } from '../components/BrandLogo';
import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { LANGUAGES } from '../i18n';
import {
  API_URL,
  AuthUser,
  clearAuth,
  getAuthToken,
  getAuthUser,
  resolveAvatarUri,
  setAuthUser,
} from '@/constants/auth';

interface TribeMember {
  id?: number;
  username?: string;
  full_name?: string;
  email: string;
  avatar_url?: string | null;
}

export default function ProfileScreen() {
  const router = useRouter();
  const { colors, isDark, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();

  const [user, setUserState] = useState<AuthUser | null>(getAuthUser());
  const [tribeMembers, setTribeMembers] = useState<TribeMember[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Profil düzenleme state'leri
  const [isEditing, setIsEditing] = useState(false);
  const [editUsername, setEditUsername] = useState('');
  const [editFullName, setEditFullName] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [editError, setEditError] = useState('');

  const fetchProfileAndTribe = async () => {
    const token = getAuthToken();
    if (!token) return;

    try {
      const meRes = await fetch(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (meRes.ok) {
        const meData = await meRes.json();
        const freshUser: AuthUser = {
          id: meData.id,
          username: meData.username || meData.email?.split('@')[0] || 'kullanici',
          full_name: meData.full_name || meData.name || '',
          email: meData.email || '',
          avatar_url: meData.avatar_url || null,
        };
        setUserState(freshUser);
        setAuthUser(freshUser);
      }

      const tribeRes = await fetch(`${API_URL}/tribe/members`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (tribeRes.ok) {
        const tribeData = await tribeRes.json();
        const list = Array.isArray(tribeData) ? tribeData : tribeData.members || [];
        setTribeMembers(list.filter((m: TribeMember) => m.email !== getAuthUser()?.email));
      }
    } catch {
      // Yerel önbellekteki kullanıcı bilgisi gösterilmeye devam eder
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchProfileAndTribe();
    }, [])
  );

  const startEditing = () => {
    setEditUsername(user?.username || '');
    setEditFullName(user?.full_name || '');
    setEditError('');
    setIsEditing(true);
  };

  const handleSaveProfile = async () => {
    setEditError('');
    const cleanUsername = editUsername.trim();
    const cleanFullName = editFullName.trim();

    if (cleanUsername.length < 3 || !cleanFullName) {
      setEditError('Kullanıcı adı en az 3 karakter olmalı ve ad soyad boş bırakılmamalıdır.');
      return;
    }

    const token = getAuthToken();
    setSavingProfile(true);
    try {
      const res = await fetch(`${API_URL}/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          username: cleanUsername,
          full_name: cleanFullName,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setEditError(data.detail || 'Profil bilgileri güncellenemedi.');
        return;
      }

      const updatedUser: AuthUser = {
        id: data.user?.id ?? user?.id,
        username: data.user?.username ?? cleanUsername,
        full_name: data.user?.full_name ?? cleanFullName,
        email: data.user?.email ?? user?.email ?? '',
        avatar_url: data.user?.avatar_url ?? user?.avatar_url ?? null,
      };
      setUserState(updatedUser);
      setAuthUser(updatedUser);
      setIsEditing(false);
    } catch {
      setEditError('Sunucuya bağlanılamadı.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePickAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('İzin Gerekli', 'Profil fotoğrafı seçmek için galeri izni vermelisiniz.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.55,
      base64: true,
    });

    if (result.canceled || !result.assets?.[0]?.base64) {
      return;
    }

    const asset = result.assets[0];
    const token = getAuthToken();
    setUploadingPhoto(true);

    try {
      const res = await fetch(`${API_URL}/auth/avatar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          email: user?.email,
          image_base64: asset.base64,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        Alert.alert(t('profile.errorTitle'), data.detail || t('profile.photoError', 'Fotoğraf yüklenemedi.'));
        return;
      }

      const updatedUser: AuthUser = {
        id: data.user?.id ?? user?.id,
        username: data.user?.username ?? user?.username ?? '',
        full_name: data.user?.full_name ?? user?.full_name ?? '',
        email: data.user?.email ?? user?.email ?? '',
        avatar_url: data.avatar_url || data.user?.avatar_url || null,
      };
      setUserState(updatedUser);
      setAuthUser(updatedUser);
    } catch {
      Alert.alert(t('profile.errorTitle'), t('profile.photoError', 'Sunucuya bağlanılamadı.'));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert(t('profile.signOutTitle'), t('profile.signOutConfirm'), [
      { text: t('profile.cancel'), style: 'cancel' },
      {
        text: t('profile.signOut'),
        style: 'destructive',
        onPress: async () => {
          const token = getAuthToken();
          try {
            if (token) {
              await fetch(`${API_URL}/auth/logout`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
              });
            }
          } catch {
            // Sunucuya ulaşılamasa bile yerel oturum sonlandırılır
          } finally {
            clearAuth();
            router.replace('/');
          }
        },
      },
    ]);
  };

  const displayUsername = user?.username || 'kullanici';
  const displayFullName = user?.full_name || t('auth.nameLabel');
  const displayEmail = user?.email || '-';
  const avatarUri = resolveAvatarUri(user?.avatar_url);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      {/* Üst Başlık */}
      <View style={styles.header}>
        <BrandLogo size={42} />
        <View>
          <Text style={[styles.headerTitle, { color: colors.text }]}>HabitTribe</Text>
          <Text style={[styles.headerSubtitle, { color: colors.textMuted }]}>
            {t('profile.subtitle')}
          </Text>
        </View>
      </View>

      {/* 1. Üst Profil Kartı: Sağ Üstte Kalem Butonu + Fotoğraf + Kullanıcı Adı + Ad Soyad */}
      <View
        style={[
          styles.card,
          styles.profileCard,
          { backgroundColor: colors.containerBg, borderColor: colors.border },
        ]}
      >
        {!isEditing && (
          <TouchableOpacity
            style={[
              styles.editIconBtn,
              { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
            ]}
            onPress={startEditing}
            activeOpacity={0.75}
          >
            <Ionicons name="pencil" size={16} color={colors.primary} />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.avatarWrapper}
          onPress={handlePickAvatar}
          disabled={uploadingPhoto}
          activeOpacity={0.8}
        >
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
          ) : (
            <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
              <Text style={styles.avatarInitial}>
                {displayUsername.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}

          {uploadingPhoto && (
            <View style={styles.avatarLoadingOverlay}>
              <ActivityIndicator color="#ffffff" />
            </View>
          )}

          <View
            style={[
              styles.cameraBadge,
              { backgroundColor: colors.primary, borderColor: colors.containerBg },
            ]}
          >
            <Ionicons name="camera" size={14} color="#ffffff" />
          </View>
        </TouchableOpacity>

        {!isEditing ? (
          <>
            <Text style={[styles.usernameText, { color: colors.text }]}>
              {displayUsername}
            </Text>
            <Text style={[styles.fullNameText, { color: colors.textMuted }]}>
              {displayFullName}
            </Text>
          </>
        ) : (
          <View style={styles.editForm}>
            <Text style={[styles.editLabel, { color: colors.text }]}>
              {t('auth.usernameLabel', 'Kullanıcı Adı')}
            </Text>
            <View
              style={[
                styles.editInputWrap,
                { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
              ]}
            >
              <Ionicons name="at-outline" size={16} color={colors.textMuted} />
              <TextInput
                style={[styles.editInput, { color: colors.text }]}
                value={editUsername}
                onChangeText={setEditUsername}
                autoCapitalize="none"
                placeholder="kullanici_adi"
                placeholderTextColor={colors.textMuted}
              />
            </View>

            <Text style={[styles.editLabel, { color: colors.text }]}>
              {t('auth.nameLabel', 'Ad Soyad')}
            </Text>
            <View
              style={[
                styles.editInputWrap,
                { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
              ]}
            >
              <Ionicons name="person-outline" size={16} color={colors.textMuted} />
              <TextInput
                style={[styles.editInput, { color: colors.text }]}
                value={editFullName}
                onChangeText={setEditFullName}
                placeholder={t('auth.namePlaceholder')}
                placeholderTextColor={colors.textMuted}
              />
            </View>

            {editError ? (
              <Text style={styles.editErrorText}>{editError}</Text>
            ) : null}

            <View style={styles.editActions}>
              <TouchableOpacity
                style={[
                  styles.cancelEditBtn,
                  { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
                ]}
                onPress={() => {
                  setIsEditing(false);
                  setEditError('');
                }}
                disabled={savingProfile}
              >
                <Text style={[styles.cancelEditText, { color: colors.textMuted }]}>
                  {t('profile.cancel', 'İptal')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.saveEditBtn, { backgroundColor: colors.primary }]}
                onPress={handleSaveProfile}
                disabled={savingProfile}
              >
                {savingProfile ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.saveEditText}>{t('profile.save')}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* 2. Hesap ve Uygulama Ayarları Kartı (E-posta + Tema + Dil) */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.containerBg, borderColor: colors.border },
        ]}
      >
        <View style={[styles.settingRow, { borderBottomColor: colors.divider, borderBottomWidth: 1 }]}>
          <View style={[styles.iconBox, { backgroundColor: 'rgba(99, 102, 241, 0.14)' }]}>
            <Ionicons name="mail-outline" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowCaption, { color: colors.textMuted }]}>
              {t('profile.email')}
            </Text>
            <Text style={[styles.rowValue, { color: colors.text }]}>
              {displayEmail}
            </Text>
          </View>
        </View>

        <View style={[styles.settingRow, { borderBottomColor: colors.divider, borderBottomWidth: 1 }]}>
          <View style={[styles.iconBox, { backgroundColor: 'rgba(250, 204, 21, 0.14)' }]}>
            <Ionicons
              name={isDark ? 'moon' : 'sunny'}
              size={18}
              color={isDark ? '#facc15' : '#f59e0b'}
            />
          </View>
          <Text style={[styles.rowTitle, { color: colors.text, flex: 1 }]}>
            {isDark ? t('profile.darkMode') : t('profile.lightMode')}
          </Text>
          <Switch
            value={isDark}
            onValueChange={toggleTheme}
            trackColor={{ false: '#cbd5e1', true: colors.primary }}
            thumbColor="#ffffff"
          />
        </View>

        <View style={{ paddingTop: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <View style={[styles.iconBox, { backgroundColor: 'rgba(56, 189, 248, 0.14)' }]}>
              <Ionicons name="language-outline" size={18} color="#38bdf8" />
            </View>
            <Text style={[styles.rowTitle, { color: colors.text }]}>
              {t('profile.language')}
            </Text>
          </View>

          <View style={styles.langGrid}>
            {LANGUAGES.map((lang) => {
              const selected = i18n.language === lang.code;
              return (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.langPill,
                    {
                      backgroundColor: selected
                        ? 'rgba(99, 102, 241, 0.16)'
                        : colors.cardInnerBg,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => i18n.changeLanguage(lang.code)}
                >
                  <Text style={{ fontSize: 15 }}>{lang.flag}</Text>
                  <Text
                    style={[
                      styles.langPillText,
                      { color: selected ? colors.primary : colors.text },
                    ]}
                  >
                    {lang.label}
                  </Text>
                  {selected && (
                    <Ionicons name="checkmark-circle" size={15} color={colors.primary} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>

      {/* 3. Tribe Üyeleri Kartı */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.containerBg, borderColor: colors.border },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <View style={[styles.iconBox, { backgroundColor: 'rgba(99, 102, 241, 0.14)' }]}>
            <Ionicons name="people-outline" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>
              {t('profile.tribeTitle')}
            </Text>
            <Text style={[styles.rowCaption, { color: colors.textMuted }]}>
              {t('profile.tribeSubtitle')}
            </Text>
          </View>
        </View>

        {tribeMembers.length === 0 ? (
          <View
            style={[
              styles.emptyTribeBox,
              { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
            ]}
          >
            <Ionicons name="person-add-outline" size={18} color={colors.textMuted} />
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              {t('profile.noMembers')}
            </Text>
          </View>
        ) : (
          tribeMembers.map((member, idx) => {
            const memberUri = resolveAvatarUri(member.avatar_url);
            const memberTitle = member.username || member.email.split('@')[0];
            return (
              <View
                key={member.email + idx}
                style={[
                  styles.memberRow,
                  { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
                ]}
              >
                {memberUri ? (
                  <Image source={{ uri: memberUri }} style={styles.memberAvatar} />
                ) : (
                  <View style={[styles.memberAvatarFallback, { backgroundColor: colors.primary }]}>
                    <Text style={{ color: '#ffffff', fontWeight: '700' }}>
                      {memberTitle.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
                    {memberTitle}
                  </Text>
                  {member.full_name ? (
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                      {member.full_name}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.activeBadge}>
                  <Text style={styles.activeBadgeText}>{t('profile.approved')}</Text>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* Çıkış Yap Butonu (Sunucudaki oturumu sonlandırır) */}
      <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
        <Ionicons name="log-out-outline" size={18} color="#ef4444" />
        <Text style={styles.signOutText}>{t('profile.signOut')}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingTop: 52,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  headerLogo: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 12,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
  },
  profileCard: {
    alignItems: 'center',
    paddingVertical: 24,
    position: 'relative',
  },
  editIconBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  avatarWrapper: {
    width: 92,
    height: 92,
    marginBottom: 14,
    position: 'relative',
  },
  avatarCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 92,
    height: 92,
    borderRadius: 46,
  },
  avatarLoadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 46,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#ffffff',
    fontSize: 36,
    fontWeight: '800',
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  usernameText: {
    fontSize: 22,
    fontWeight: '800',
  },
  fullNameText: {
    fontSize: 14,
    marginTop: 4,
    fontWeight: '500',
  },
  editForm: {
    width: '100%',
    marginTop: 6,
  },
  editLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 5,
  },
  editInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 12,
    gap: 8,
  },
  editInput: {
    flex: 1,
    fontSize: 14,
  },
  editErrorText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 10,
  },
  editActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  cancelEditBtn: {
    flex: 1,
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelEditText: {
    fontSize: 13,
    fontWeight: '700',
  },
  saveEditBtn: {
    flex: 1,
    height: 42,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveEditText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowCaption: {
    fontSize: 11,
  },
  rowValue: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  langGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  langPillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyTribeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  memberAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  memberAvatarFallback: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  activeBadgeText: {
    color: '#10b981',
    fontSize: 11,
    fontWeight: '700',
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 4,
  },
  signOutText: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: '700',
  },
});