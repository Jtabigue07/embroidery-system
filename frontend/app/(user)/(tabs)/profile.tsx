import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../context/AuthContext';
import { theme } from '../../../constants/theme';

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setErrorMessage('');
    setIsLoggingOut(true);
    try {
      await signOut();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to log out.'
      );
    } finally {
      router.replace('/login');
      setIsLoggingOut(false);
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={theme.gradients.page}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <Text style={styles.heading}>Profile</Text>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Feather name="user" size={40} color={theme.colors.primary} />
            </View>
            <Text style={styles.email} numberOfLines={2}>
              {user?.email || 'No email available'}
            </Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>
                {user?.role === 'admin' ? 'Administrator' : 'User'}
              </Text>
            </View>
          </View>

          {errorMessage ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {errorMessage}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            disabled={isLoggingOut}
            onPress={() => void handleLogout()}
            style={({ pressed }) => [
              styles.logoutButton,
              (pressed || isLoggingOut) && styles.buttonPressed,
            ]}
          >
            <Feather name="log-out" size={19} color={theme.colors.onPrimary} />
            <Text style={styles.logoutText}>
              {isLoggingOut ? 'Logging out...' : 'Logout'}
            </Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  safeArea: {
    flex: 1,
  },
  heading: {
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 18,
    color: theme.colors.ink,
    fontFamily: theme.fonts.extraBold,
    fontSize: theme.fontSizes.heading3,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 116,
  },
  profileCard: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.canvas,
    ...theme.shadows.card,
  },
  avatar: {
    width: 92,
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    borderWidth: 2,
    borderColor: theme.colors.hairline,
    borderRadius: 46,
    backgroundColor: theme.colors.surface,
  },
  email: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.body,
    textAlign: 'center',
  },
  roleBadge: {
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
  },
  roleText: {
    color: theme.colors.primary,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.caption,
  },
  error: {
    marginTop: 14,
    color: theme.colors.brandError,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.caption,
    textAlign: 'center',
  },
  logoutButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 'auto',
    paddingHorizontal: 20,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
    ...theme.shadows.fab,
  },
  buttonPressed: {
    opacity: 0.78,
  },
  logoutText: {
    color: theme.colors.onPrimary,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.bodySmall,
  },
});