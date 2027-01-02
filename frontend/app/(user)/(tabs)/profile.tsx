import { Feather } from '@expo/vector-icons';
import { isAxiosError } from 'axios';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../context/AuthContext';
import { theme } from '../../../constants/theme';
import { Skeleton } from '../../../components/Skeleton';
import {
  clearRecentViews,
  getRecentViews,
  type RecentViewItem,
} from '../../../utils/recentViews';

function getInitials(email?: string): string {
  if (!email) return '?';
  const name = email.split('@')[0];
  const parts = name.split(/[._-]/).filter(Boolean);
  const first = parts[0]?.[0] ?? name[0] ?? '?';
  const second = parts[1]?.[0] ?? '';
  return (first + second).toUpperCase();
}

export default function ProfileScreen() {
  const { user, signOut, updateAvatar } = useAuth();
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [pendingAvatarUrl, setPendingAvatarUrl] = useState<string | null>(null);
  const [recentViews, setRecentViews] = useState<RecentViewItem[]>([]);
  const [recentLoading, setRecentLoading] = useState(false);
  const [recentKey, setRecentKey] = useState(0);

  const avatarUrl = pendingAvatarUrl || user?.avatarUrl || null;
  const initials = getInitials(user?.email);

  const loadRecent = useCallback(async () => {
    setRecentLoading(true);
    try {
      const items = await getRecentViews();
      setRecentViews(items);
      setRecentKey((k) => k + 1);
    } finally {
      setRecentLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadRecent();
    }, [loadRecent])
  );

  const handleClearRecent = async () => {
    await clearRecentViews();
    setRecentViews([]);
  };

  const handleEditAvatar = async () => {
    if (isUploadingAvatar) return;

    setIsUploadingAvatar(true);
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Photo library access needed',
          'Allow photo library access in your device settings to choose a profile picture.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (result.canceled || result.assets.length === 0) return;

      const asset = result.assets[0];
      if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
        Alert.alert(
          'Image is too large',
          'Choose a profile picture smaller than 5 MB.'
        );
        return;
      }

      setPendingAvatarUrl(asset.uri);
      const uriPath = asset.uri.split(/[?#]/)[0];
      const extension =
        (asset.fileName?.includes('.')
          ? asset.fileName.split('.').pop()?.toLowerCase()
          : undefined) ||
        (uriPath.includes('.') ? uriPath.split('.').pop()?.toLowerCase() : undefined) ||
        'jpg';
      const fileName =
        asset.fileName || `profile-avatar-${Date.now()}.${extension}`;
      await updateAvatar({
        uri: asset.uri,
        name: fileName,
        type:
          asset.mimeType ||
          `image/${extension === 'jpg' ? 'jpeg' : extension}`,
      });
      setPendingAvatarUrl(null);
      Alert.alert('Profile photo updated', 'Your new photo is now on your profile.');
    } catch (error) {
      setPendingAvatarUrl(null);
      const message = isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      Alert.alert(
        'Unable to update avatar',
        message || (error instanceof Error ? error.message : 'Please try again.')
      );
    } finally {
      setIsUploadingAvatar(false);
    }
  };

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
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: 0.2 }]}
      />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <Text style={styles.heading}>Profile</Text>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Profile card with avatar */}
          <View style={styles.profileCard}>
            <View style={styles.avatarWrap}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Choose profile picture"
                disabled={isUploadingAvatar}
                onPress={() => void handleEditAvatar()}
                style={styles.avatarRing}
              >
                {avatarUrl ? (
                  <Image
                    source={{ uri: avatarUrl }}
                    style={styles.avatarImage}
                  />
                ) : (
                  <Text style={styles.avatarInitials}>{initials}</Text>
                )}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit profile photo"
                disabled={isUploadingAvatar}
                onPress={() => void handleEditAvatar()}
                style={({ pressed }) => [
                  styles.editAvatarButton,
                  pressed && styles.buttonPressed,
                ]}
              >
                {isUploadingAvatar ? (
                  <ActivityIndicator
                    size="small"
                    color={theme.colors.onPrimary}
                  />
                ) : (
                  <Feather
                    name="camera"
                    size={15}
                    color={theme.colors.onPrimary}
                  />
                )}
              </Pressable>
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

          {/* Recent Views */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Views</Text>
            {recentViews.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => void handleClearRecent()}
                hitSlop={8}
              >
                <Text style={styles.clearLink}>Clear</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.recentCard}>
            {recentLoading ? (
              <View style={styles.recentSkeletonList}>
                {[0, 1, 2].map((item) => (
                  <View key={item} style={styles.recentSkeletonRow}>
                    <Skeleton width={52} height={52} borderRadius={12} />
                    <View style={styles.recentSkeletonInfo}>
                      <Skeleton width="70%" height={14} borderRadius={6} />
                      <Skeleton
                        width="42%"
                        height={11}
                        borderRadius={6}
                        style={styles.recentSkeletonMeta}
                      />
                    </View>
                  </View>
                ))}
              </View>
            ) : recentViews.length === 0 ? (
              <View style={styles.recentEmptyWrap}>
                <Feather name="clock" size={22} color={theme.colors.primary} />
                <Text style={styles.recentEmpty}>
                  No recently viewed designs yet.
                </Text>
              </View>
            ) : (
              recentViews.map((item, index) => (
                <Animated.View
                  key={`${item._id}-${recentKey}`}
                  entering={FadeInDown.delay(Math.min(index, 5) * 40).duration(200)}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${item.title}`}
                    onPress={() =>
                      router.push(`/(user)/design/${item._id}`)
                    }
                    style={({ pressed }) => [
                      styles.recentRow,
                      pressed && styles.pressed,
                    ]}
                  >
                    {item.imageUrl ? (
                      <Image
                        source={{ uri: item.imageUrl }}
                        style={styles.recentThumb}
                      />
                    ) : (
                      <View style={[styles.recentThumb, styles.recentThumbFallback]}>
                        <Feather
                          name="image"
                          size={18}
                          color={theme.colors.primary}
                        />
                      </View>
                    )}
                    <View style={styles.recentInfo}>
                      <Text style={styles.recentTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={styles.recentMeta}>
                        {item.stitchCount.toLocaleString()} stitches
                      </Text>
                    </View>
                    <Feather
                      name="chevron-right"
                      size={18}
                      color={theme.colors.stone}
                    />
                  </Pressable>
                  {index < recentViews.length - 1 && (
                    <View style={styles.divider} />
                  )}
                </Animated.View>
              ))
            )}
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
  root: { flex: 1, backgroundColor: 'transparent' },
  safeArea: { flex: 1, zIndex: 2 },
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

  // Profile card
  profileCard: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 28,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.canvas,
    ...theme.shadows.card,
  },
  avatarRing: {
    width: 92,
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: theme.colors.hairline,
    borderRadius: 46,
    backgroundColor: theme.colors.surface,
    overflow: 'hidden',
  },
  avatarWrap: {
    position: 'relative',
    width: 92,
    height: 92,
    marginBottom: 14,
  },
  editAvatarButton: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: theme.colors.canvas,
    borderRadius: 17,
    backgroundColor: theme.colors.primary,
    ...theme.shadows.card,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarInitials: {
    color: theme.colors.primary,
    fontFamily: theme.fonts.extraBold,
    fontSize: 34,
    letterSpacing: 1,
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

  // Recent Views
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 10,
  },
  sectionTitle: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.heading5,
  },
  clearLink: {
    color: theme.colors.primary,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.caption,
  },
  recentCard: {
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.canvas,
    ...theme.shadows.card,
    overflow: 'hidden',
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  recentSkeletonList: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  recentSkeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  recentSkeletonInfo: {
    flex: 1,
    gap: 7,
    marginLeft: 12,
  },
  recentSkeletonMeta: {
    marginTop: 0,
  },
  recentThumb: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: theme.colors.surface,
  },
  recentThumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentInfo: {
    flex: 1,
    marginLeft: 12,
  },
  recentTitle: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.bodySmall,
  },
  recentMeta: {
    marginTop: 2,
    color: theme.colors.stone,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.micro,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.colors.hairlineSoft,
    marginLeft: 78,
  },
  recentEmptyWrap: {
    alignItems: 'center',
    paddingVertical: 26,
    gap: 8,
  },
  recentEmpty: {
    color: theme.colors.stone,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    textAlign: 'center',
    padding: 20,
  },
  pressed: { opacity: 0.75 },

  // Logout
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
    marginTop: 24,
    paddingHorizontal: 20,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
    ...theme.shadows.fab,
  },
  buttonPressed: { opacity: 0.78 },
  logoutText: {
    color: theme.colors.onPrimary,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.bodySmall,
  },
});