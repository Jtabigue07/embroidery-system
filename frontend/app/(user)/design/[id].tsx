import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { isAxiosError } from 'axios';
import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from 'expo-router';
import * as Network from 'expo-network';
import { useCallback, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getDesignFromCache,
  getDesignById,
  saveDesignToCache,
  type Design,
} from '../../../services/designService';
import { getSwatchColor } from '../../../utils/designColors';
import { theme } from '../../../constants/theme';
import { useAuth } from '../../../context/AuthContext';
import { toggleFavorite } from '../../../services/userService';

function getLoadErrorMessage(error: unknown) {
  if (isAxiosError<{ message?: string }>(error)) {
    return (
      error.response?.data?.message ||
      'Unable to load this design. Check your connection and try again.'
    );
  }

  return error instanceof Error ? error.message : 'Unable to load this design.';
}

export default function DesignDetailScreen() {
  const { id: routeId } = useLocalSearchParams<{ id: string | string[] }>();
  const id = Array.isArray(routeId) ? routeId[0] : routeId;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, updateFavorites } = useAuth();
  const [design, setDesign] = useState<Design | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [imageFailed, setImageFailed] = useState(false);
  const [isUpdatingFavorite, setIsUpdatingFavorite] = useState(false);
  const [isImageFullScreen, setIsImageFullScreen] = useState(false);
  const isFavorite = Boolean(
    design && user?.favorites.includes(design._id)
  );

  const fetchDesign = useCallback(async () => {
    if (!id) {
      throw new Error('Design id is missing.');
    }

    try {
      const result = await getDesignById(id);
      try {
        await saveDesignToCache(result);
      } catch (cacheError) {
        console.warn('Unable to cache design details:', cacheError);
      }
      return result;
    } catch (error) {
      let isOffline = isAxiosError(error) && !error.response;
      try {
        const networkState = await Network.getNetworkStateAsync();
        isOffline =
          isOffline ||
          networkState.isConnected === false ||
          networkState.isInternetReachable === false;
      } catch (networkError) {
        console.warn('Unable to check network state:', networkError);
      }

      if (!isOffline) {
        throw error;
      }

      try {
        const cachedDesign = await getDesignFromCache(id);
        if (cachedDesign) return cachedDesign;
      } catch (cacheError) {
        console.warn('Unable to load cached design details:', cacheError);
      }

      throw new Error('Design not available offline.');
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      let isCurrent = true;
      setIsLoading(true);
      setErrorMessage('');

      const fetchOnFocus = async () => {
        try {
          const result = await fetchDesign();
          if (isCurrent) {
            setDesign(result);
            setErrorMessage('');
            setImageFailed(false);
          }
        } catch (error) {
          if (isCurrent) {
            setErrorMessage(getLoadErrorMessage(error));
          };
        } finally {
          if (isCurrent) {
            setIsLoading(false);
          }
        }
      }

      void fetchOnFocus();
      return () => {
        isCurrent = false;
      };
    }, [fetchDesign])
  );

  const loadDesign = useCallback(async () => {
    try {
      setDesign(await fetchDesign());
      setErrorMessage('');
      setImageFailed(false);
    } catch (error) {
      setErrorMessage(getLoadErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [fetchDesign]);

  const retryLoading = () => {
    setIsLoading(true);
    setErrorMessage('');
    void loadDesign();
  };

  const handleToggleFavorite = async () => {
    if (!design || !user || isUpdatingFavorite) return;

    setIsUpdatingFavorite(true);
    try {
      const result = await toggleFavorite(design._id);
      updateFavorites(result.favorites);
    } catch (error) {
      const message = isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      Alert.alert(
        'Unable to update favorite',
        message || 'Please try again.'
      );
    } finally {
      setIsUpdatingFavorite(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.stateContainer}>
        <ActivityIndicator
          size="large"
          color={theme.colors.primary}
        />
        <Text style={styles.stateText}>Loading design...</Text>
      </View>
    );
  }

  if (errorMessage || !design) {
    return (
      <View style={styles.stateContainer}>
        <Text style={styles.errorTitle}>Design unavailable</Text>
        <Text style={styles.stateText}>
          {errorMessage || 'This design could not be found.'}
        </Text>
        <Pressable
          accessibilityRole="button"
          style={styles.retryButton}
          onPress={retryLoading}
        >
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 16) + 16 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroSection}>
          <View pointerEvents="none" style={styles.imageGlow} />
          {design.imageUrl && !imageFailed ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open full-screen design image"
              onPress={() => setIsImageFullScreen(true)}
              style={styles.heroImageTapTarget}
            >
              <Image
                source={{ uri: design.imageUrl }}
                style={styles.heroImage}
                resizeMode="contain"
                onError={() => setImageFailed(true)}
              />
              <View pointerEvents="none" style={styles.expandIcon}>
                <MaterialCommunityIcons
                  name="fullscreen"
                  size={22}
                  color={theme.colors.onDark}
                />
              </View>
            </Pressable>
          ) : (
            <View style={[styles.heroImage, styles.imagePlaceholder]}>
              <Text style={styles.placeholderIcon}>🧵</Text>
              <Text style={styles.placeholderText}>Image unavailable</Text>
            </View>
          )}
        </View>

        <View style={styles.body}>
          <Text style={styles.title}>{design.title}</Text>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <View style={styles.statHeading}>
                <MaterialCommunityIcons
                  name="crosshairs-gps"
                  size={18}
                  color={theme.colors.primary}
                />
                <Text style={styles.statLabel}>Stitches</Text>
              </View>
              <Text style={styles.statValue}>
                {new Intl.NumberFormat().format(design.stitchCount)}
              </Text>
            </View>

            <View style={styles.statCard}>
              <View style={styles.statHeading}>
                <MaterialCommunityIcons
                  name="ruler"
                  size={18}
                  color={theme.colors.primary}
                />
                <Text style={styles.statLabel}>Dim</Text>
              </View>
              <Text style={[styles.statValue, styles.dimensionValue]}>
                {design.width} × {design.height} mm
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Color Guide</Text>
            <View style={styles.colorCard}>
              {design.colorGuide?.length ? (
                design.colorGuide.map((color, index) => (
                  <View key={`${color.code}-${index}`}>
                    <View style={styles.colorRow}>
                      <Text style={styles.colorNumber}>{index + 1}</Text>
                      <View
                        style={[
                          styles.colorSwatch,
                          { backgroundColor: getSwatchColor(color) },
                          color.hexCode?.toUpperCase() === '#FFFFFF' &&
                            styles.whiteSwatch,
                        ]}
                      />
                      <View style={styles.colorDetails}>
                        <Text style={styles.colorText}>
                          {color.colorName.trim()} - {color.code.trim()}
                        </Text>
                        <Text style={styles.colorHexText}>
                          {color.hexCode?.toUpperCase() || 'HEX not specified'}
                        </Text>
                      </View>
                    </View>
                    {index < design.colorGuide.length - 1 && (
                      <View style={styles.divider} />
                    )}
                  </View>
                ))
              ) : (
                <Text style={styles.secondaryText}>
                  No color guide provided.
                </Text>
              )}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <View style={styles.notesCard}>
              <Ionicons
                name="document-text-outline"
                size={20}
                color={theme.colors.primary}
              />
              <Text style={styles.notesText}>
                {design.notes?.trim() || 'No notes provided.'}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.header,
          { top: insets.top + 10 },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={styles.headerButton}
        >
          <Ionicons name="arrow-back" size={22} color={theme.colors.ink} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isFavorite ? 'Remove from favorites' : 'Add to favorites'
          }
          accessibilityState={{ selected: isFavorite }}
          disabled={isUpdatingFavorite}
          onPress={() => void handleToggleFavorite()}
          style={styles.headerButton}
        >
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={22}
            color={isFavorite ? theme.colors.primary : theme.colors.steel}
          />
        </Pressable>
      </View>

      {design.imageUrl ? (
        <Modal
          visible={isImageFullScreen}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setIsImageFullScreen(false)}
        >
          <View style={styles.fullScreenModal}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close full-screen image"
              onPress={() => setIsImageFullScreen(false)}
              style={StyleSheet.absoluteFill}
            />
            <Image
              pointerEvents="none"
              source={{ uri: design.imageUrl }}
              style={styles.fullScreenImage}
              resizeMode="contain"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close full-screen image"
              onPress={() => setIsImageFullScreen(false)}
              style={[styles.fullScreenCloseButton, { top: insets.top + 12 }]}
            >
              <Ionicons name="close" size={28} color={theme.colors.onDark} />
            </Pressable>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surfaceSoft,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
  heroSection: {
    height: 340,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 40,
  },
  imageGlow: {
    position: 'absolute',
    width: '89%',
    height: 292,
    borderRadius: theme.radius.xxl,
    backgroundColor: theme.colors.primarySoft,
    opacity: 0.12,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.32,
    shadowRadius: 28,
    elevation: 5,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroImageTapTarget: {
    width: '85%',
    height: 280,
  },
  expandIcon: {
    position: 'absolute',
    top: theme.spacing.sm,
    right: theme.spacing.sm,
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  fullScreenModal: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
  },
  fullScreenImage: {
    width: '100%',
    height: '100%',
  },
  fullScreenCloseButton: {
    position: 'absolute',
    right: theme.spacing.lg,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIcon: {
    fontSize: 48,
  },
  placeholderText: {
    marginTop: theme.spacing.xs,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
  },
  body: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.xxs,
  },
  title: {
    marginBottom: theme.spacing.lg,
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.heading3,
  },
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
  },
  statCard: {
    flex: 1,
    minHeight: 100,
    justifyContent: 'center',
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.canvas,
  },
  statHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },
  statLabel: {
    color: theme.colors.steel,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.caption,
  },
  statValue: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.heading4,
  },
  dimensionValue: {
    fontSize: 17,
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    marginBottom: theme.spacing.sm,
    color: theme.colors.ink,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.heading5,
  },
  colorCard: {
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.canvas,
  },
  colorRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorNumber: {
    width: 28,
    color: theme.colors.steel,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.bodySmall,
  },
  colorSwatch: {
    width: 22,
    height: 22,
    marginRight: theme.spacing.sm,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
  },
  whiteSwatch: {
    borderColor: theme.colors.steel,
  },
  colorText: {
    color: theme.colors.charcoal,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.bodySmall,
  },
  colorDetails: {
    flex: 1,
  },
  colorHexText: {
    marginTop: theme.spacing.xxs,
    color: theme.colors.steel,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.micro,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.colors.hairlineSoft,
  },
  secondaryText: {
    paddingVertical: theme.spacing.md,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
  },
  notesCard: {
    minHeight: 74,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  notesText: {
    flex: 1,
    color: theme.colors.charcoal,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    lineHeight: 21,
  },
  header: {
    position: 'absolute',
    left: theme.spacing.lg,
    right: theme.spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 10,
    elevation: 10,
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: theme.colors.canvas,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    zIndex: 10,
  },
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
    backgroundColor: theme.colors.surfaceSoft,
  },
  stateText: {
    marginTop: theme.spacing.sm,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    textAlign: 'center',
  },
  errorTitle: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.heading5,
  },
  retryButton: {
    marginTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  retryText: {
    color: theme.colors.onPrimary,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.bodySmall,
  },
});
