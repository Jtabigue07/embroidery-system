import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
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

// Valid MaterialCommunityIcons glyph for the DST center FAB.
const DST_ICON_NAME: keyof typeof MaterialCommunityIcons.glyphMap = 'needle';

export default function UserTabBar({
  state,
  navigateToTab,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  // ---- Breathing animation (center FAB only) ----
  const reducedMotion = useReducedMotion();
  const pulseScale = useSharedValue(1);

  useEffect(() => {
    if (reducedMotion) {
      cancelAnimation(pulseScale);
      pulseScale.value = 1;
      return;
    }

    pulseScale.value = withRepeat(
      withTiming(1.05, {
        duration: 1200,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      true
    );

    return () => {
      cancelAnimation(pulseScale);
    };
  }, [pulseScale, reducedMotion]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));
  // ------------------------------------------------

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

        {/* Center FAB — opens DST Stitch Viewer with subtle pulse */}
        <View style={styles.fabSlot}>
          <Animated.View style={[styles.fabAnimatedWrapper, pulseStyle]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open DST stitch viewer"
              onPress={() => router.push('/(user)/dst-test')}
              style={({ pressed }) => [
                styles.fab,
                pressed && styles.fabPressed,
              ]}
            >
              <MaterialCommunityIcons
                name={DST_ICON_NAME}
                size={28}
                color={theme.colors.onPrimary}
              />
            </Pressable>
          </Animated.View>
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
  fabAnimatedWrapper: {
    marginTop: -28,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    borderWidth: 4,
    borderColor: theme.colors.canvas,
    ...theme.shadows.fab,
  },
  fabPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
});