import { BrandLogo } from '../components/BrandLogo';
import React, { useCallback, useEffect, useState } from 'react';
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
      // Yerel önbellekteki kullanıcı bilgisi gösterilmeye devam eder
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
    } catch {
      // Paylasim iptal edildi
    }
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
        Alert.alert(String(t('profile.errorTitle')), data.detail || 'Error');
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
      Alert.alert(String(t('profile.errorTitle')), String(t('profile.networkError')));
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
            // Local sign out continues even if offline
          } finally {
            clearAuth();
            router.replace('/');
          }
        },
      },
    ]);
  };

  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account, habits, streaks, and all stored data. This action cannot be undone.',
      [
        { text: t('profile.cancel') || 'Cancel', style: 'cancel' },
        {
          text: 'Delete Permanently',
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
                Alert.alert('Error', err.detail || 'Could not delete account.');
                return;
              }
              clearAuth();
              Alert.alert('Account Deleted', 'Your account and all data have been permanently removed.');
              router.replace('/');
            } catch {
              Alert.alert('Connection Error', 'Could not reach server. Please try again.');
            } finally {
              setDeletingAccount(false);
            }
          },
        },
      ]
    );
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
          <Text style={[styles.rowTitle, { color: colors.text }]}>Privacy Policy</Text>
          <Text style={[styles.rowCaption, { color: colors.textMuted }]}>
            Read full data protection & third-party LLM disclosure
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
            <Text style={styles.deleteAccountText}>Delete Account</Text>
          </>
        )}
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