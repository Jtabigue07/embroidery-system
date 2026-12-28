import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../constants/theme';

const tabLabels: Record<string, string> = {
  catalog: 'Catalog',
  search: 'Search',
  favorites: 'Favorites',
  profile: 'Profile',
};

const tabIcons: Record<string, keyof typeof Feather.glyphMap> = {
  catalog: 'home',
  search: 'search',
  favorites: 'heart',
  profile: 'user',
};

// Center FAB icon — embroidery needle (MaterialCommunityIcons).
// If your @expo/vector-icons build exposes "thread", change this string.
const DST_ICON_NAME: keyof typeof MaterialCommunityIcons.glyphMap = 'needle';

export default function UserTabBar({
  state,
  navigateToTab,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const routes = state.routes;
  const left = routes.slice(0, 2);
  const right = routes.slice(2);

  const renderTab = (route: (typeof routes)[number], index: number) => {
    const isFocused = state.index === index;
    const color = isFocused ? theme.colors.primary : theme.colors.stone;
    const iconName = tabIcons[route.name] || 'circle';

    return (
      <Pressable
        key={route.key}
        accessibilityRole="button"
        accessibilityLabel={tabLabels[route.name] || route.name}
        accessibilityState={{ selected: isFocused }}
        onPress={() => navigateToTab(route.key)}
        style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
      >
        <Feather name={iconName} size={21} color={color} />
        <Text style={[styles.label, { color }]}>
          {tabLabels[route.name] || route.name}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.position,
        { bottom: Math.max(insets.bottom, 8) + 8 },
      ]}
    >
      <View style={styles.bar}>
        {left.map((route, i) => renderTab(route, i))}

        {/* Center FAB — opens DST Stitch Viewer */}
        <View style={styles.fabSlot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open DST stitch viewer"
            onPress={() => router.push('/(user)/dst-test')}
            style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
          >
            <MaterialCommunityIcons
              name={DST_ICON_NAME}
              size={28}
              color={theme.colors.onPrimary}
            />
          </Pressable>
        </View>

        {right.map((route, i) => renderTab(route, i + 2))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  position: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: 16,
  },
  bar: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderRadius: 24,
    backgroundColor: theme.colors.canvas,
    ...theme.shadows.floating,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
  },
  pressed: {
    opacity: 0.7,
  },
  label: {
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.microUppercase,
  },
  fabSlot: {
    width: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    marginTop: -28,
    borderWidth: 4,
    borderColor: theme.colors.canvas,
    ...theme.shadows.fab,
  },
  fabPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
});