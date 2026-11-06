// serves: REQ-001, REQ-002
// GET /auth/me
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';

export default function ProfileScreen() {
  const router = useRouter();

  const handleSignOut = () => {
    Alert.alert(
      'Çıkış Yap',
      'Hesabınızdan çıkış yapmak istediğinize emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Çıkış Yap',
          style: 'destructive',
          onPress: () => router.push('/'),
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.scrollWrapper} contentContainerStyle={styles.outerContainer}>
      <View style={styles.appContainer}>
        {/* TOP HEADER */}
        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={styles.brandLogo}>
              <Text style={styles.logoEmoji}>🔥</Text>
            </View>
            <View>
              <Text style={styles.brandTitle}>HabitTribe</Text>
              <Text style={styles.brandSubtitle}>Student & Tribe Profile</Text>
            </View>
          </View>

          <View style={styles.userProfileBadge}>
            <View style={styles.avatarSm}>
              <Text style={styles.avatarSmText}>A</Text>
            </View>
            <Text style={styles.userProfileName}>Ahmet</Text>
          </View>
        </View>

        {/* PROFILE GRID */}
        <View style={styles.profileGrid}>
          {/* SECTION 1: STUDENT INFO CARD */}
          <View style={styles.profileCard}>
            <View style={styles.profileHeader}>
              <View style={styles.avatarLg}>
                <Text style={styles.avatarLgText}>A</Text>
              </View>
              <View>
                <Text style={styles.studentName}>Ahmet</Text>
                <Text style={styles.cardSubTitle}>Öğrenci Profil Kartı</Text>
              </View>
            </View>

            <View style={styles.infoList}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>E-posta:</Text>
                <Text style={styles.infoValue}>ahmet@atlas.edu.tr</Text>
              </View>

              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Öğrenci No:</Text>
                <Text style={styles.infoValue}>220504024</Text>
              </View>

              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Durum:</Text>
                <View style={[styles.badge, styles.badgeActive]}>
                  <Text style={styles.badgeTextActive}>Active Student</Text>
                </View>
              </View>

              <View style={[styles.infoItem, { borderBottomWidth: 0 }]}>
                <Text style={styles.infoLabel}>Hedef Mağaza:</Text>
                <View style={[styles.badge, styles.badgeStore]}>
                  <Text style={styles.badgeTextStore}>Google Play Store</Text>
                </View>
              </View>
            </View>

            <View style={styles.btnActions}>
              <TouchableOpacity
                style={styles.btnDanger}
                onPress={handleSignOut}
                activeOpacity={0.8}
              >
                <Text style={styles.btnDangerText}>Çıkış Yap (Sign Out)</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* SECTION 2: TRIBE GROUP MEMBERS & REVIEWERS */}
          <View style={styles.profileCard}>
            <Text style={styles.sectionTitle}>Grup Üyeleri & Hakemler (Tribe)</Text>
            <Text style={styles.sectionSubtitle}>
              PROPOSAL.md ve peer-review için eşleşen grup arkadaşları:
            </Text>

            <View style={styles.tribeList}>
              {/* MEMBER 1 */}
              <View style={styles.tribeMemberCard}>
                <View style={styles.memberDetails}>
                  <View style={styles.memberAvatar}>
                    <Text style={styles.memberAvatarText}>23</Text>
                  </View>
                  <View>
                    <Text style={styles.memberName}>Öğrenci No: 230508016</Text>
                    <Text style={styles.memberRole}>Rol: Peer Reviewer</Text>
                  </View>
                </View>
                <View style={[styles.badge, styles.badgeActive]}>
                  <Text style={styles.badgeTextActive}>Onaylandı</Text>
                </View>
              </View>

              {/* MEMBER 2 */}
              <View style={styles.tribeMemberCard}>
                <View style={styles.memberDetails}>
                  <View style={styles.memberAvatar}>
                    <Text style={styles.memberAvatarText}>22</Text>
                  </View>
                  <View>
                    <Text style={styles.memberName}>Öğrenci No: 220504010</Text>
                    <Text style={styles.memberRole}>Rol: Peer Reviewer</Text>
                  </View>
                </View>
                <View style={[styles.badge, styles.badgeActive]}>
                  <Text style={styles.badgeTextActive}>Onaylandı</Text>
                </View>
              </View>

              {/* MEMBER 3 */}
              <View style={styles.tribeMemberCard}>
                <View style={styles.memberDetails}>
                  <View style={styles.memberAvatar}>
                    <Text style={styles.memberAvatarText}>22</Text>
                  </View>
                  <View>
                    <Text style={styles.memberName}>Öğrenci No: 220504011</Text>
                    <Text style={styles.memberRole}>Rol: Peer Reviewer</Text>
                  </View>
                </View>
                <View style={[styles.badge, styles.badgeActive]}>
                  <Text style={styles.badgeTextActive}>Onaylandı</Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollWrapper: {
    flex: 1,
    backgroundColor: '#090d16',
  },
  outerContainer: {
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  appContainer: {
    width: '100%',
    maxWidth: 960,
    backgroundColor: 'rgba(22, 30, 46, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 24,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandLogo: {
    width: 42,
    height: 42,
    backgroundColor: '#6366f1',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoEmoji: {
    fontSize: 22,
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#f8fafc',
  },
  brandSubtitle: {
    fontSize: 11,
    color: '#94a3b8',
  },
  userProfileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 30,
  },
  avatarSm: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSmText: {
    color: '#000000',
    fontWeight: 'bold',
    fontSize: 14,
  },
  userProfileName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#f8fafc',
  },
  profileGrid: {
    gap: 20,
  },
  profileCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 14,
    padding: 20,
    gap: 16,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  avatarLg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLgText: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: 'bold',
  },
  studentName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#f8fafc',
  },
  cardSubTitle: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 2,
  },
  infoList: {
    gap: 8,
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.04)',
  },
  infoLabel: {
    fontSize: 14,
    color: '#94a3b8',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f8fafc',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  badgeActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  badgeTextActive: {
    color: '#34d399',
    fontSize: 12,
    fontWeight: '700',
  },
  badgeStore: {
    backgroundColor: 'rgba(99, 102, 241, 0.2)',
    borderColor: 'rgba(99, 102, 241, 0.3)',
  },
  badgeTextStore: {
    color: '#818cf8',
    fontSize: 12,
    fontWeight: '700',
  },
  btnActions: {
    marginTop: 8,
  },
  btnDanger: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnDangerText: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#f8fafc',
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: -8,
    marginBottom: 4,
  },
  tribeList: {
    gap: 12,
  },
  tribeMemberCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 14,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  memberDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  memberAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#f8fafc',
  },
  memberName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f8fafc',
  },
  memberRole: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
});