import { Tabs } from 'expo-router';

export default function RootLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderTopColor: '#e2e8f0',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: '#6366f1',
        tabBarInactiveTintColor: '#94a3b8',
      }}
    >
      {/* 1. Giriş E-posta Ekranı (Alt menü gizli) */}
      <Tabs.Screen
        name="index"
        options={{
          href: null,
          tabBarStyle: { display: 'none' },
        }}
      />

      {/* 2. 4 Haneli Kod Doğrulama Ekranı (Alt menü gizli) */}
      <Tabs.Screen
        name="code"
        options={{
          href: null,
          tabBarStyle: { display: 'none' },
        }}
      />

      {/* 3. Ana Sayfa / Dashboard (Giriş sonrası ilk ekran) */}
      <Tabs.Screen
        name="home"
        options={{
          title: 'Ana Sayfa',
        }}
      />

      {/* 4. Alışkanlıklar */}
      <Tabs.Screen
        name="habits"
        options={{
          title: 'Alışkanlıklar',
        }}
      />

      {/* 5. Keşfet */}
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Keşfet',
        }}
      />

      {/* 6. İstatistikler */}
      <Tabs.Screen
        name="stats"
        options={{
          title: 'İstatistikler',
        }}
      />

      {/* 7. AI Koç (Sohbet Botu) */}
      <Tabs.Screen
        name="chat"
        options={{
          title: 'AI Koç',
        }}
      />

      {/* 8. Profil */}
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
        }}
      />

      {/* 9. Yeni Alışkanlık Ekle (Form ekranı olduğu için tab bar'da gizlenebilir) */}
      <Tabs.Screen
        name="add_habit"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}