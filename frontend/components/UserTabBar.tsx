import { Feather } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../constants/theme';

const tabLabels: Record<string, string> = {
  catalog: 'Catalog',
  search: 'Search',
  profile: 'Profile',
};

export default function UserTabBar({
  state,
  navigateToTab,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.position,
        { bottom: Math.max(insets.bottom, 10) + 10 },
      ]}
    >
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const color = isFocused
            ? theme.colors.primary
            : theme.colors.steel;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityLabel={tabLabels[route.name] || route.name}
              accessibilityState={{ selected: isFocused }}
              onPress={() => navigateToTab(route.key)}
              style={({ pressed }) => [
                styles.tab,
                pressed && styles.pressed,
              ]}
            >
              {route.name === 'catalog' ? (
                <Feather name="grid" size={21} color={color} />
              ) : route.name === 'search' ? (
                <Feather name="search" size={21} color={color} />
              ) : (
                <Feather name="user" size={21} color={color} />
              )}
              <Text style={[styles.label, { color }]}>
                {tabLabels[route.name] || route.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  position: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 66,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  bar: {
    flex: 1,
    height: 66,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.canvas,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  pressed: {
    opacity: 0.7,
  },
  label: {
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.microUppercase,
  },
});
