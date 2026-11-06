// serves: REQ-003
import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native';

const PRESET_HABITS = [
  { id: '101', name: 'Her Gün 2 Litre Su İç', category: 'Sağlık', users: '1.2k kişi', icon: '💧', color: '#e0f2fe' },
  { id: '102', name: '15 Dakika Meditasyon Yap', category: 'Zihin', users: '850 kişi', icon: '🧘', color: '#f3e8ff' },
  { id: '103', name: 'Yabancı Dil Pratiği', category: 'Eğitim', users: '2.1k kişi', icon: '📚', color: '#fef3c7' },
  { id: '104', name: 'Gece 11\'de Uyu', category: 'Uyku Düzeni', users: '940 kişi', icon: '🌙', color: '#e0e7ff' },
];

export default function ExploreScreen() {
  const handleAddPreset = (name: string) => {
    Alert.alert('Eklendi! 🎉', `"${name}" alışkanlık listene başarıyla eklendi.`);
  };

  return (
    <View style={styles.outerContainer}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Alışkanlıkları Keşfet 🚀</Text>
          <Text style={styles.subTitle}>Topluluğun en çok tercih ettiği popüler rutinler</Text>
        </View>

        <FlatList
          data={PRESET_HABITS}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContainer}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={[styles.iconContainer, { backgroundColor: item.color }]}>
                <Text style={styles.icon}>{item.icon}</Text>
              </View>

              <View style={styles.info}>
                <View style={styles.badge}>
                  <Text style={styles.categoryText}>{item.category}</Text>
                </View>
                <Text style={styles.title}>{item.name}</Text>
                <Text style={styles.usersText}>👥 {item.users} uyguluyor</Text>
              </View>

              <TouchableOpacity 
                style={styles.joinButton} 
                activeOpacity={0.8}
                onPress={() => handleAddPreset(item.name)}
              >
                <Text style={styles.joinText}>+ Katıl</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
    alignItems: 'center', // Masaüstünde ortalar
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 600, // Bilgisayar ekranında yayılmayı engeller, telefon boyutunda tutar
    paddingHorizontal: 20,
    paddingTop: 30,
  },
  header: {
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  subTitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  listContainer: {
    paddingBottom: 30,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  icon: {
    fontSize: 22,
  },
  info: {
    flex: 1,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 4,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  usersText: {
    fontSize: 12,
    color: '#94a3b8',
  },
  joinButton: {
    backgroundColor: '#6366f1',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginLeft: 10,
  },
  joinText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
});