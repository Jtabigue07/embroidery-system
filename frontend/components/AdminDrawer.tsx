import { Feather, FontAwesome6, Ionicons } from '@expo/vector-icons';
import { DrawerActions } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import {
  DrawerContentScrollView,
  type DrawerContentComponentProps,
} from 'expo-router/drawer';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { theme } from '../constants/theme';

type AdminRouteName = 'index' | 'designs/index' | 'users/index';

const menuItems: { routeName: AdminRouteName; label: string }[] = [
  { routeName: 'index', label: 'Dashboard' },
  { routeName: 'designs/index', label: 'Designs' },
  { routeName: 'users/index', label: 'Users' },
];

function MenuIcon({
  routeName,
  color,
}: {
  routeName: AdminRouteName;
  color: string;
}) {
  if (routeName === 'index') {
    return <Feather name="grid" size={20} color={color} />;
  }
  if (routeName === 'designs/index') {
    return <FontAwesome6 name="yarn" size={20} color={color} />;
  }
  return <Ionicons name="people-outline" size={21} color={color} />;
}

export default function AdminDrawer(props: DrawerContentComponentProps) {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const activeRoute = props.state.routes[props.state.index]?.name;

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    try {
      await signOut();
    } catch (error) {
      Alert.alert(
        'Unable to log out',
        error instanceof Error ? error.message : 'Please try again.'
      );
    } finally {
      router.replace('/login');
      setIsLoggingOut(false);
    }
  };

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.content}>
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Feather
              name="user"
              size={28}
              color={theme.colors.primary}
            />
          </View>
          <Text style={styles.email} numberOfLines={1}>
            {user?.email || 'Admin'}
          </Text>
          <Text style={styles.role}>Administrator</Text>
        </View>

        <View style={styles.menu}>
          {menuItems.map((item) => {
            const isActive = activeRoute === item.routeName;
            const color = isActive
              ? theme.colors.primary
              : theme.colors.steel;

            return (
              <Pressable
                key={item.routeName}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                onPress={() =>
                  props.navigation.dispatch(
                    DrawerActions.jumpTo(item.routeName)
                  )
                }
                style={({ pressed }) => [
                  styles.menuItem,
                  isActive && styles.menuItemActive,
                  pressed && styles.menuItemPressed,
                ]}
              >
                <View
                  style={[
                    styles.activeIndicator,
                    isActive && styles.activeIndicatorVisible,
                  ]}
                />
                <MenuIcon routeName={item.routeName} color={color} />
                <Text
                  style={[
                    styles.menuLabel,
                    { color },
                    isActive && styles.menuLabelActive,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            disabled={isLoggingOut}
            onPress={() => void handleLogout()}
            style={({ pressed }) => [
              styles.logoutButton,
              pressed && styles.menuItemPressed,
            ]}
          >
            <Feather
              name="log-out"
              size={19}
              color={theme.colors.brandError}
            />
            <Text style={styles.logoutLabel}>
              {isLoggingOut ? 'Logging out...' : 'Logout'}
            </Text>
          </Pressable>
          <Text style={styles.version}>v1.0.0</Text>
        </View>
      </View>
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingTop: 0,
  },
  content: {
    flex: 1,
  },
  profileHeader: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 44,
    paddingBottom: 30,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    backgroundColor: theme.colors.canvas,
  },
  avatar: {
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    borderWidth: 2,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
  },
  email: {
    maxWidth: '100%',
    color: theme.colors.ink,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.body,
  },
  role: {
    marginTop: 4,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.caption,
  },
  menu: {
    gap: 6,
    paddingHorizontal: 14,
    paddingTop: 24,
  },
  menuItem: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: theme.radius.md,
    paddingRight: 14,
  },
  menuItemActive: {
    backgroundColor: theme.colors.surface,
  },
  menuItemPressed: {
    opacity: 0.75,
  },
  activeIndicator: {
    width: 4,
    height: 26,
    marginRight: 12,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: 'transparent',
  },
  activeIndicatorVisible: {
    backgroundColor: theme.colors.primary,
  },
  menuLabel: {
    marginLeft: 14,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.bodySmall,
  },
  menuLabelActive: {
    fontWeight: '700',
  },
  footer: {
    marginTop: 'auto',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.hairline,
  },
  logoutButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
  },
  logoutLabel: {
    color: theme.colors.brandError,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.bodySmall,
  },
  version: {
    marginTop: 18,
    color: theme.colors.muted,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.micro,
    textAlign: 'center',
  },
});
