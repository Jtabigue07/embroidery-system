import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DesignCard from '../../../components/DesignCard';
import { useAuth } from '../../../context/AuthContext';
import { getAllDesigns, type Design } from '../../../services/designService';
import { theme } from '../../../constants/theme';

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [favoriteDesigns, setFavoriteDesigns] = useState<Design[]>([]);
  const [isLoadingFavorites, setIsLoadingFavorites] = useState(false);
  const [favoritesError, setFavoritesError] = useState('');
  const favoritesKey = (user?.favorites || []).join(',');

  const loadFavorites = useCallback(async () => {
    const favoriteIds = favoritesKey ? favoritesKey.split(',') : [];
    if (favoriteIds.length === 0) {
      setFavoriteDesigns([]);
      setFavoritesError('');
      setIsLoadingFavorites(false);
      return;
    }

    setIsLoadingFavorites(true);
    setFavoritesError('');
    try {
      const designs = await getAllDesigns();
      const favoriteIdSet = new Set(favoriteIds);
      setFavoriteDesigns(
        designs.filter((design) => favoriteIdSet.has(design._id))
      );
    } catch (error) {
      setFavoritesError(
        error instanceof Error ? error.message : 'Unable to load favorites.'
      );
    } finally {
      setIsLoadingFavorites(false);
    }
  }, [favoritesKey]);

  useFocusEffect(
    useCallback(() => {
      void loadFavorites();
    }, [loadFavorites])
  );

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
        colors={['#FFF0F5', '#FFFFFF']}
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
              <Feather name="user" size={40} color="#E91E63" />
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

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/(user)/dst-test')}
            style={({ pressed }) => [
              styles.dstTestButton,
              pressed && styles.dstTestButtonPressed,
            ]}
          >
            <Feather name="scissors" size={19} color="#E91E63" />
            <Text style={styles.dstTestButtonText}>Preview a DST file</Text>
            <Feather name="chevron-right" size={19} color="#E91E63" />
          </Pressable>

          <View style={styles.favoritesSection}>
            <Text style={styles.favoritesHeading}>My Favorites</Text>
            {isLoadingFavorites ? (
              <ActivityIndicator color={theme.colors.primary} />
            ) : favoritesError ? (
              <Text accessibilityRole="alert" style={styles.favoritesMessage}>
                {favoritesError}
              </Text>
            ) : favoriteDesigns.length > 0 ? (
              favoriteDesigns.map((design) => (
                <DesignCard
                  key={design._id}
                  design={design}
                  onPress={() =>
                    router.push(`/(user)/design/${design._id}`)
                  }
                />
              ))
            ) : (
              <Text style={styles.favoritesMessage}>
                No favorites yet. Tap the heart on a design to save it.
              </Text>
            )}
          </View>

          <View style={styles.settingsCard}>
            <View style={styles.settingsIcon}>
              <Feather name="info" size={18} color="#E91E63" />
            </View>
            <Text style={styles.versionLabel}>App version</Text>
            <Text style={styles.version}>1.0.0</Text>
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
            <Feather name="log-out" size={19} color="#FFFFFF" />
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
    backgroundColor: '#FFFFFF',
  },
  safeArea: {
    flex: 1,
  },
  heading: {
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 18,
    color: '#1A1A1A',
    fontSize: 28,
    fontWeight: '800',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 116,
  },
  profileCard: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 30,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    shadowColor: '#E91E63',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
  },
  favoritesSection: {
    marginTop: 22,
  },
  dstTestButton: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#F8BBD0',
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  dstTestButtonText: {
    flex: 1,
    color: '#1A1A1A',
    fontSize: 14,
    fontWeight: '700',
  },
  dstTestButtonPressed: {
    opacity: 0.78,
  },
  favoritesHeading: {
    marginBottom: 14,
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.heading5,
  },
  favoritesMessage: {
    paddingVertical: 14,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    textAlign: 'center',
  },
  avatar: {
    width: 92,
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    borderWidth: 2,
    borderColor: '#F48FB1',
    borderRadius: 46,
    backgroundColor: '#FFF0F5',
  },
  email: {
    color: '#1A1A1A',
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  roleBadge: {
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#FFF0F5',
  },
  roleText: {
    color: '#E91E63',
    fontSize: 13,
    fontWeight: '700',
  },
  settingsCard: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    paddingHorizontal: 15,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    shadowColor: '#E91E63',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 9,
    elevation: 2,
  },
  settingsIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderRadius: 17,
    backgroundColor: '#FFF0F5',
  },
  versionLabel: {
    flex: 1,
    color: '#555555',
    fontSize: 14,
    fontWeight: '600',
  },
  version: {
    color: '#888888',
    fontSize: 13,
  },
  error: {
    marginTop: 14,
    color: '#B3261E',
    fontSize: 13,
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
    borderRadius: 14,
    backgroundColor: '#E91E63',
  },
  buttonPressed: {
    opacity: 0.78,
  },
  logoutText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
