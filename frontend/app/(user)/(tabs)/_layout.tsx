import { Tabs } from 'expo-router';

export default function UserTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerTintColor: '#2E7D32',
        tabBarActiveTintColor: '#2E7D32',
      }}
    >
      <Tabs.Screen name="catalog" options={{ title: 'Catalog' }} />
      <Tabs.Screen name="search" options={{ title: 'Search' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
