import { BrandLogo } from '../components/BrandLogo';
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Share,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
  Image,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { LANGUAGES } from '../i18n';
import {
  API_URL,
  PRIVACY_POLICY_URL,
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
  cheered_today?: boolean;
}

const BADGE_ICON_MAP: Record<string, { name: keyof typeof Ionicons.glyphMap; color: string }> = {
  first_step: { name: 'leaf', color: '#10b981' },
  streak_3: { name: 'flame', color: '#f97316' },
  streak_7: { name: 'flash', color: '#eab308' },
  habit_builder: { name: 'layers', color: '#6366f1' },
  xp_250: { name: 'diamond', color: '#06b6d4' },
  level_3: { name: 'trophy', color: '#f59e0b' },
};

export default function ProfileScreen() {
  const router = useRouter();
  const { colors, isDark, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();

  const [user, setUserState] = useState<AuthUser | null>(getAuthUser());
  const [tribeMembers, setTribeMembers] = useState<TribeMember[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [gamification, setGamification] = useState<any>(null);
  const [buyingFreeze, setBuyingFreeze] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joiningTribe, setJoiningTribe] = useState(false);
  const [receivedCheers, setReceivedCheers] = useState<string[]>([]);
  const [cheeringEmail, setCheeringEmail] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [editUsername, setEditUsername] = useState('');
  const [editFullName, setEditFullName] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [editError, setEditError] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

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
          username: meData.username || meData.email?.split('@')[0] || 'user',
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

      const invRes = await fetch(`${API_URL}/tribe/invite`, {
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => null);
      if (invRes && invRes.ok) {
        const invData = await invRes.json();
        setInviteCode(invData.invite_code || '');
        setReceivedCheers(Array.isArray(invData.received_cheers_today) ? invData.received_cheers_today : []);
      }

      const gamRes = await fetch(`${API_URL}/gamification`, {
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => null);
      if (gamRes && gamRes.ok) {
        setGamification(await gamRes.json());
      }
    } catch {
      // Cached profile remains visible
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchProfileAndTribe();
    }, [])
  );

  const handleShareInviteCode = async () => {
    if (!inviteCode) return;
    try {
      await Share.share({
        message: `${String(t('tribe.shareText'))} ${inviteCode}`,
      });
    } catch {}
  };

  const handleJoinTribe = async () => {
    const code = joinCodeInput.trim().toUpperCase();
    const token = getAuthToken();
    if (!code || !token) return;
    setJoiningTribe(true);
    try {
      const res = await fetch(`${API_URL}/tribe/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ invite_code: code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        Alert.alert(String(t('common.error')), data.detail || String(t('common.error')));
        return;
      }
      setJoinCodeInput('');
      await fetchProfileAndTribe();
      Alert.alert(String(t('common.awesome')), String(t('tribe.joinedSuccess')));
    } finally {
      setJoiningTribe(false);
    }
  };

  const handleCheerMember = async (memberEmail: string) => {
    const token = getAuthToken();
    if (!token || !memberEmail) return;
    setCheeringEmail(memberEmail);
    try {
      const res = await fetch(`${API_URL}/tribe/cheer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ target_email: memberEmail }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (data.gamification) setGamification(data.gamification);
        setTribeMembers((prev) =>
          prev.map((m) => (m.email === memberEmail ? { ...m, cheered_today: true } : m))
        );
        Alert.alert(String(t('tribe.cheerSentTitle')), String(t('tribe.cheerSentMsg')));
      }
    } finally {
      setCheeringEmail(null);
    }
  };

  const handleBuyStreakFreeze = async () => {
    const token = getAuthToken();
    if (!token || !gamification) return;
    if ((gamification.total_xp || 0) < (gamification.freeze_cost || 100)) {
      Alert.alert(
        String(t('gamification.freezeTitle')),
        String(t('gamification.insufficientXp'))
      );
      return;
    }

    setBuyingFreeze(true);
    try {
      const res = await fetch(`${API_URL}/gamification/buy-freeze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        Alert.alert(
          String(t('gamification.freezeTitle')),
          data.detail || String(t('gamification.insufficientXp'))
        );
        return;
      }
      if (data.gamification) {
        setGamification(data.gamification);
      }
      Alert.alert(
        String(t('gamification.freezeBoughtTitle')),
        String(t('gamification.freezeBoughtMsg'))
      );
    } catch {
      Alert.alert(String(t('common.error')), String(t('profile.connectionError')));
    } finally {
      setBuyingFreeze(false);
    }
  };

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
      setEditError(String(t('profile.editProfileError')));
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
        setEditError(data.detail || String(t('common.error')));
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
      setEditError(String(t('profile.connectionError')));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePickAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(String(t('profile.photoPermTitle')), String(t('profile.photoPermMsg')));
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
        Alert.alert(String(t('common.error')), data.detail || String(t('common.error')));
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
      Alert.alert(String(t('common.error')), String(t('profile.connectionError')));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert(String(t('profile.signOutTitle')), String(t('profile.signOutConfirm')), [
      { text: String(t('profile.cancel')), style: 'cancel' },
      {
        text: String(t('profile.signOut')),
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
          } finally {
            clearAuth();
            router.replace('/');
          }
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      String(t('profile.deleteAccountTitle')),
      String(t('profile.deleteAccountConfirm')),
      [
        { text: String(t('profile.cancel')), style: 'cancel' },
        {
          text: String(t('profile.deletePermanently')),
          style: 'destructive',
          onPress: async () => {
            const token = getAuthToken();
            if (!token) return;
            setDeletingAccount(true);
            try {
              const res = await fetch(`${API_URL}/auth/account`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
              });
              if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                Alert.alert(String(t('common.error')), err.detail || String(t('profile.deleteError')));
                return;
              }
              clearAuth();
              Alert.alert(
                String(t('profile.accountDeletedTitle')),
                String(t('profile.accountDeletedMsg'))
              );
              router.replace('/');
            } catch {
              Alert.alert(String(t('common.error')), String(t('profile.connectionError')));
            } finally {
              setDeletingAccount(false);
            }
          },
        },
      ]
    );
  };

  const displayUsername = user?.username || 'user';
  const displayFullName = user?.full_name || String(t('auth.nameLabel'));
  const displayEmail = user?.email || '-';
  const avatarUri = resolveAvatarUri(user?.avatar_url);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={[styles.headerLogo, { backgroundColor: colors.primary }]}>
          <BrandLogo size={24} />
        </View>
        <View>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{t('tabs.profile')}</Text>
          <Text style={[styles.headerSubtitle, { color: colors.textMuted }]}>
            {t('profile.subtitle')}
          </Text>
        </View>
      </View>

      {/* Profile Card */}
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
              { backgroundColor: colors.bg, borderColor: colors.border },
            ]}
            onPress={startEditing}
          >
            <Ionicons name="create-outline" size={18} color={colors.primary} />
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.avatarWrapper} onPress={handlePickAvatar} disabled={uploadingPhoto}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
          ) : (
            <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
              <Text style={styles.avatarInitial}>
                {(displayFullName[0] || displayUsername[0] || 'U').toUpperCase()}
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
            <Text style={[styles.usernameText, { color: colors.text }]}>@{displayUsername}</Text>
            <Text style={[styles.fullNameText, { color: colors.textMuted }]}>{displayFullName}</Text>
            <Text style={[styles.rowCaption, { color: colors.textMuted, marginTop: 4 }]}>
              {displayEmail}
            </Text>
          </>
        ) : (
          <View style={styles.editForm}>
            <Text style={[styles.editLabel, { color: colors.textMuted }]}>Username</Text>
            <View
              style={[
                styles.editInputWrap,
                { backgroundColor: colors.bg, borderColor: colors.border },
              ]}
            >
              <Ionicons name="at-outline" size={16} color={colors.textMuted} />
              <TextInput
                style={[styles.editInput, { color: colors.text }]}
                value={editUsername}
                onChangeText={setEditUsername}
                autoCapitalize="none"
              />
            </View>

            <Text style={[styles.editLabel, { color: colors.textMuted }]}>
              {t('auth.nameLabel')}
            </Text>
            <View
              style={[
                styles.editInputWrap,
                { backgroundColor: colors.bg, borderColor: colors.border },
              ]}
            >
              <Ionicons name="person-outline" size={16} color={colors.textMuted} />
              <TextInput
                style={[styles.editInput, { color: colors.text }]}
                value={editFullName}
                onChangeText={setEditFullName}
              />
            </View>

            {editError ? <Text style={styles.editErrorText}>{editError}</Text> : null}

            <View style={styles.editActions}>
              <TouchableOpacity
                style={[styles.cancelEditBtn, { borderColor: colors.border }]}
                onPress={() => setIsEditing(false)}
              >
                <Text style={[styles.cancelEditText, { color: colors.textMuted }]}>
                  {t('profile.cancel')}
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
                  <Text style={styles.saveEditText}>{t('common.ok')}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* Appearance & Language Settings Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.containerBg, borderColor: colors.border },
        ]}
      >
        <View style={styles.settingRow}>
          <View style={[styles.iconBox, { backgroundColor: 'rgba(99, 102, 241, 0.14)' }]}>
            <Ionicons
              name={isDark ? 'moon' : 'sunny'}
              size={18}
              color={colors.primary}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>
              {isDark ? t('profile.darkMode') : t('profile.lightMode')}
            </Text>
            <Text style={[styles.rowCaption, { color: colors.textMuted }]}>
              {t('profile.subtitle')}
            </Text>
          </View>
          <Switch
            value={isDark}
            onValueChange={toggleTheme}
            trackColor={{ false: '#cbd5e1', true: colors.primary }}
            thumbColor="#ffffff"
          />
        </View>

        <View
          style={{
            height: 1,
            backgroundColor: colors.border,
            marginVertical: 12,
          }}
        />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <View style={[styles.iconBox, { backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}>
            <Ionicons name="language-outline" size={18} color="#10b981" />
          </View>
          <Text style={[styles.rowTitle, { color: colors.text }]}>{t('profile.language')}</Text>
        </View>

        <View style={styles.langGrid}>
          {LANGUAGES.map((lang) => {
            const active = i18n.language === lang.code;
            return (
              <TouchableOpacity
                key={lang.code}
                style={[
                  styles.langPill,
                  {
                    backgroundColor: active ? colors.primary : colors.bg,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => i18n.changeLanguage(lang.code)}
              >
                <Text style={{ fontSize: 15 }}>{lang.flag}</Text>
                <Text
                  style={[
                    styles.langPillText,
                    { color: active ? '#ffffff' : colors.text },
                  ]}
                >
                  {lang.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Gamification & XP Card */}
      {gamification && (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.containerBg, borderColor: colors.border },
          ]}
        >
          <View style={styles.gamHeaderRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.levelShield, { backgroundColor: colors.primary }]}>
                <Text style={styles.levelShieldText}>{gamification.level || 1}</Text>
              </View>
              <View>
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  {t('gamification.level')} {gamification.level || 1}
                </Text>
                <Text style={[styles.rowCaption, { color: colors.textMuted }]}>
                  {t('gamification.nextLevel')}: {gamification.xp_to_next || 100} {t('gamification.xp')}
                </Text>
              </View>
            </View>
            <View style={styles.totalXpBadge}>
              <Ionicons name="sparkles" size={13} color="#10b981" />
              <Text style={styles.totalXpText}>
                {gamification.total_xp || 0} {t('gamification.xp')}
              </Text>
            </View>
          </View>

          <View style={[styles.gamBarBg, { backgroundColor: colors.bg }]}>
            <View
              style={[
                styles.gamBarFill,
                {
                  backgroundColor: colors.primary,
                  width: `${Math.min(100, gamification.progress_percent || 0)}%`,
                },
              ]}
            />
          </View>

          <View
            style={[
              styles.freezeBox,
              { backgroundColor: colors.bg, borderColor: colors.border },
            ]}
          >
            <View style={styles.freezeTopRow}>
              <View style={styles.freezeIconWrap}>
                <Ionicons name="snow" size={18} color="#06b6d4" />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={[styles.freezeTitleText, { color: colors.text }]}>
                    {t('gamification.freezeTitle')}
                  </Text>
                  <View style={styles.freezeCountPill}>
                    <Text style={styles.freezeCountText}>x{gamification.streak_freezes || 0}</Text>
                  </View>
                </View>
                <Text style={[styles.freezeDescText, { color: colors.textMuted }]}>
                  {t('gamification.freezeDesc')}
                </Text>
              </View>
            </View>
            <View style={styles.freezeBottomRow}>
              <View style={styles.protectedPill}>
                <Ionicons name="shield-checkmark" size={13} color="#10b981" />
                <Text style={styles.protectedPillText}>
                  {t('gamification.freezeProtected')}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.buyFreezeBtn, { backgroundColor: colors.primary }]}
                onPress={handleBuyStreakFreeze}
                disabled={buyingFreeze}
              >
                {buyingFreeze ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Ionicons name="snow" size={13} color="#ffffff" />
                    <Text style={[styles.buyFreezeBtnText, { color: '#ffffff' }]}>
                      {gamification.freeze_cost || 100} XP
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Tribe Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.containerBg, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.badgesSectionTitle, { color: colors.text }]}>
          {t('profile.tribeTitle')}
        </Text>
        <Text style={[styles.rowCaption, { color: colors.textMuted, marginBottom: 12 }]}>
          {t('profile.tribeSubtitle')}
        </Text>

        {inviteCode ? (
          <View
            style={[
              styles.inviteBox,
              { backgroundColor: colors.bg, borderColor: colors.border },
            ]}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Text style={[styles.rowCaption, { color: colors.textMuted }]}>
                  {t('tribe.inviteCodeLabel')}
                </Text>
                <Text style={[styles.inviteCodeText, { color: colors.primary }]}>
                  {inviteCode}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.shareInviteBtn, { backgroundColor: colors.primary }]}
                onPress={handleShareInviteCode}
              >
                <Ionicons name="share-social-outline" size={15} color="#ffffff" />
                <Text style={styles.shareInviteBtnText}>{t('tribe.shareBtn')}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.joinRow}>
              <TextInput
                style={[
                  styles.joinInput,
                  { color: colors.text, borderColor: colors.border, backgroundColor: colors.containerBg },
                ]}
                placeholder={String(t('tribe.joinPlaceholder'))}
                placeholderTextColor={colors.textMuted}
                value={joinCodeInput}
                onChangeText={setJoinCodeInput}
                autoCapitalize="characters"
              />
              <TouchableOpacity
                style={[styles.joinBtn, { backgroundColor: colors.primary }]}
                onPress={handleJoinTribe}
                disabled={joiningTribe}
              >
                <Text style={styles.joinBtnText}>{t('tribe.joinBtn')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {tribeMembers.length === 0 ? (
          <View
            style={[
              styles.emptyTribeBox,
              { backgroundColor: colors.bg, borderColor: colors.border },
            ]}
          >
            <Ionicons name="people-outline" size={18} color={colors.textMuted} />
            <Text style={[styles.rowCaption, { color: colors.textMuted, flex: 1 }]}>
              {t('profile.noMembers')}
            </Text>
          </View>
        ) : (
          tribeMembers.map((member, idx) => (
            <View
              key={member.email || idx}
              style={[
                styles.memberRow,
                { backgroundColor: colors.bg, borderColor: colors.border },
              ]}
            >
              <View style={[styles.memberAvatarFallback, { backgroundColor: colors.primary }]}>
                <Text style={{ color: '#ffffff', fontWeight: '800' }}>
                  {(member.full_name?.[0] || member.username?.[0] || 'T').toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  {member.full_name || member.username || t('profile.roleReviewer')}
                </Text>
                <Text style={[styles.rowCaption, { color: colors.textMuted }]}>
                  {t('profile.roleReviewer')}
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.cheerBtn,
                  { backgroundColor: 'rgba(249, 115, 22, 0.15)' },
                ]}
                onPress={() => handleCheerMember(member.email)}
                disabled={cheeringEmail === member.email}
              >
                <Ionicons name="flame" size={14} color="#f97316" />
                <Text style={[styles.cheerBtnText, { color: '#f97316' }]}>
                  {t('tribe.cheerBtn')}
                </Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>

      {/* Privacy Policy Link */}
      <TouchableOpacity
        style={[
          styles.privacyLinkCard,
          { backgroundColor: colors.containerBg, borderColor: colors.border },
        ]}
        onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
      >
        <View style={[styles.iconBox, { backgroundColor: 'rgba(99, 102, 241, 0.14)' }]}>
          <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowTitle, { color: colors.text }]}>
            {t('profile.privacyTitle')}
          </Text>
          <Text style={[styles.rowCaption, { color: colors.textMuted }]}>
            {t('profile.privacyDesc')}
          </Text>
        </View>
        <Ionicons name="open-outline" size={18} color={colors.textMuted} />
      </TouchableOpacity>

      {/* Sign Out Button */}
      <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
        <Ionicons name="log-out-outline" size={18} color="#ef4444" />
        <Text style={styles.signOutText}>{t('profile.signOut')}</Text>
      </TouchableOpacity>

      {/* Delete Account Button */}
      <TouchableOpacity
        style={styles.deleteAccountBtn}
        onPress={handleDeleteAccount}
        disabled={deletingAccount}
      >
        {deletingAccount ? (
          <ActivityIndicator size="small" color="#ffffff" />
        ) : (
          <>
            <Ionicons name="trash-outline" size={18} color="#ffffff" />
            <Text style={styles.deleteAccountText}>{t('profile.deleteAccount')}</Text>
          </>
        )}
      </TouchableOpacity>
      <View style={{ alignItems: 'center', marginTop: 18, marginBottom: 6 }}>
        <Text style={{ color: colors.textMuted, fontSize: 13, fontWeight: '700' }}>
          HabitTribe v1.0.5
        </Text>
      </View>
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
  gamHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  levelShield: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelShieldText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  totalXpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  badgeIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalXpText: {
    color: '#10b981',
    fontSize: 12,
    fontWeight: '800',
  },
  freezeBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  freezeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  freezeIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(6, 182, 212, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  freezeTitleText: {
    fontSize: 13,
    fontWeight: '800',
  },
  freezeCountPill: {
    backgroundColor: 'rgba(6, 182, 212, 0.18)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  freezeCountText: {
    color: '#06b6d4',
    fontSize: 11,
    fontWeight: '800',
  },
  freezeDescText: {
    fontSize: 11,
    marginTop: 2,
  },
  freezeBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  protectedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  protectedPillText: {
    color: '#10b981',
    fontSize: 11,
    fontWeight: '700',
  },
  buyFreezeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
  },
  buyFreezeBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  gamBarBg: {
    height: 9,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 16,
  },
  gamBarFill: {
    height: '100%',
    borderRadius: 10,
  },
  badgesSectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  badgeItemCard: {
    width: '48%',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  badgeTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  badgeItemTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  badgeItemDesc: {
    fontSize: 11,
    lineHeight: 15,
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
  inviteBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    gap: 10,
  },
  inviteCodeText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 2,
  },
  shareInviteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
  },
  shareInviteBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  joinRow: {
    flexDirection: 'row',
    gap: 8,
  },
  joinInput: {
    flex: 1,
    height: 38,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 10,
    fontSize: 13,
  },
  joinBtn: {
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  receivedCheersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  receivedCheersText: {
    fontSize: 12,
    fontWeight: '600',
  },
  cheerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  cheerBtnText: {
    fontSize: 12,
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
  privacyLinkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  deleteAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#dc2626',
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 10,
  },
  deleteAccountText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});