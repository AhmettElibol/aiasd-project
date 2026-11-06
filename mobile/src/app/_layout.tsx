import { Tabs } from 'expo-router';

export default function RootLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false, // Üstteki tüm varsayılan başlıkları ve siyah barı kaldırır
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
      <Tabs.Screen
        name="index"
        options={{
          title: 'Giriş',
        }}
      />
      <Tabs.Screen
        name="habits"
        options={{
          title: 'Alışkanlıklar',
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Keşfet',
        }}
      />
    </Tabs>
  );
}