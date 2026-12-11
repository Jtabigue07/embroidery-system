import { Tabs } from 'expo-router/js-tabs';
import UserTabBar from '../../../components/UserTabBar';
import { theme } from '../../../constants/theme';

export default function UserTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <UserTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.colors.canvas },
      }}
    >
      <Tabs.Screen name="catalog" options={{ title: 'Catalog' }} />
      <Tabs.Screen name="search" options={{ title: 'Search' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
