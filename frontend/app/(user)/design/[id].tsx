import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { isAxiosError } from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from 'expo-router';
import * as Network from 'expo-network';
import { useCallback, useState } from 'react';
import {
  Alert,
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
import StitchRevealOverlay from '../../../components/StitchRevealOverlay';
import HeartButton from '../../../components/HeartButton';
import { SkeletonDetail } from '../../../components/Skeleton';
import { addRecentView } from '../../../utils/recentViews';

const GLASS = {
  bg: 'rgba(255, 255, 255, 0.85)',
  border: 'rgba(255, 255, 255, 0.65)',
  shadow: '#5B4B73',
};

function GlassCard({
  children,
  style,
  radius = 24,
  padding = 16,
}: {
  children: React.ReactNode;
  style?: object | object[];
  radius?: number;
  padding?: number;
}) {
  return (
    <View
      style={[
        styles.glassOuter,
        { borderRadius: radius, padding },
        style,
      ]}
    >
      {children}
    </View>
  );
}

function getLoadErrorMessage(error: unknown) {
  if (isAxiosError<{ message?: string }>(error)) {
    return (
      error.response?.data?.message ||
      'Unable to load this design. Check your connection and try again.'
    );
  }
  return error instanceof Error
    ? error.message
    : 'Unable to load this design.';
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
  const [revealDone, setRevealDone] = useState(false);

  const isFavorite = Boolean(design && user?.favorites.includes(design._id));

  const fetchDesign = useCallback(async () => {
    if (!id) throw new Error('Design id is missing.');

    try {
      const result = await getDesignById(id);
      try {
        await saveDesignToCache(result);
      } catch (cacheError) {
        console.warn('Unable to cache design details:', cacheError);
      }

      void addRecentView({
        _id: result._id,
        title: result.title,
        imageUrl: result.imageUrl,
        stitchCount: result.stitchCount,
        width: result.width,
        height: result.height,
      });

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

      if (!isOffline) throw error;

      try {
        const cachedDesign = await getDesignFromCache(id);
        if (cachedDesign) {
          void addRecentView({
            _id: cachedDesign._id,
            title: cachedDesign.title,
            imageUrl: cachedDesign.imageUrl,
            stitchCount: cachedDesign.stitchCount,
            width: cachedDesign.width,
            height: cachedDesign.height,
          });
          return cachedDesign;
        }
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
      setRevealDone(false);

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
          }
        } finally {
          if (isCurrent) {
            setIsLoading(false);
          }
        }
      };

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
      setRevealDone(false);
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

  if (isLoading && !design) {
    return (
      <View style={styles.loadingScreen}>
        <LinearGradient
          colors={theme.gradients.page}
          style={[StyleSheet.absoluteFill, { opacity: 0.2 }]}
        />
        <ScrollView
          contentContainerStyle={[
            styles.loadingContent,
            { paddingTop: insets.top + 24 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <SkeletonDetail />
        </ScrollView>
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
      <LinearGradient
        colors={theme.gradients.page}
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: 0.2 }]}
      />

      {/* Floating header */}
      <View style={[styles.header, { top: insets.top + 8 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.headerButton,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="arrow-back" size={22} color={theme.colors.ink} />
        </Pressable>

        <View style={styles.headerRight}>
          {design.imageUrl && !imageFailed ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open full-screen design image"
              onPress={() => setIsImageFullScreen(true)}
              style={({ pressed }) => [
                styles.headerButton,
                pressed && styles.pressed,
              ]}
            >
              <MaterialCommunityIcons
                name="fullscreen"
                size={21}
                color={theme.colors.ink}
              />
            </Pressable>
          ) : null}

          {/* Animated HeartButton — matches existing active style */}
          <HeartButton
            isFavorite={isFavorite}
            loading={isUpdatingFavorite}
            onPress={handleToggleFavorite}
            size={22}
            activeCircleColor={theme.colors.primary}
            activeIconColor="#FFFFFF"
            circleStyle={styles.headerButtonHeart}
            style={isFavorite ? styles.headerButtonHeartActive : undefined}
          />
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + 68,
            paddingBottom: Math.max(insets.bottom, 16) + 24,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero glass card */}
        <View style={styles.heroStage}>
          <GlassCard radius={28} padding={0} style={styles.heroGlass}>
            <View style={styles.heroInner}>
              {design.imageUrl && !imageFailed ? (
                <StitchRevealOverlay
                  enabled={!revealDone}
                  dstData={(design as any)?.dstData ?? null}
                  onFinish={() => setRevealDone(true)}
                >
                  <Image
                    source={{ uri: design.imageUrl }}
                    style={styles.heroImage}
                    resizeMode="contain"
                    onError={() => setImageFailed(true)}
                  />
                </StitchRevealOverlay>
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Text style={styles.placeholderIcon}>🧵</Text>
                  <Text style={styles.placeholderText}>Image unavailable</Text>
                </View>
              )}
            </View>
          </GlassCard>
        </View>

        <View style={styles.body}>
          <Text style={styles.title}>{design.title}</Text>

          {/* Stats — glass cards */}
          <View style={styles.statsRow}>
            <GlassCard style={styles.statCard} radius={20} padding={14}>
              <View style={styles.statIconBadge}>
                <MaterialCommunityIcons
                  name="crosshairs-gps"
                  size={16}
                  color={theme.colors.primary}
                />
              </View>
              <Text style={styles.statLabel}>STITCHES</Text>
              <Text style={styles.statValue}>
                {new Intl.NumberFormat().format(design.stitchCount)}
              </Text>
            </GlassCard>

            <GlassCard style={styles.statCard} radius={20} padding={14}>
              <View style={styles.statIconBadge}>
                <MaterialCommunityIcons
                  name="ruler"
                  size={16}
                  color={theme.colors.primary}
                />
              </View>
              <Text style={styles.statLabel}>DIMENSIONS</Text>
              <Text style={styles.statValueSmall}>
                {design.width} × {design.height} mm
              </Text>
            </GlassCard>
          </View>

          {/* Color guide — glass card */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Color Guide</Text>
            <GlassCard radius={24} padding={0}>
              <View style={styles.colorListInner}>
                {design.colorGuide?.length ? (
                  design.colorGuide.map((color, index) => (
                    <View key={`${color.code}-${index}`}>
                      <View style={styles.colorRow}>
                        <Text style={styles.colorNumber}>{index + 1}</Text>
                        <View style={styles.swatchRing}>
                          <View
                            style={[
                              styles.colorSwatch,
                              { backgroundColor: getSwatchColor(color) },
                              color.hexCode?.toUpperCase() === '#FFFFFF' &&
                                styles.whiteSwatch,
                            ]}
                          />
                        </View>
                        <View style={styles.colorDetails}>
                          <Text style={styles.colorText}>
                            {color.colorName.trim()} - {color.code.trim()}
                          </Text>
                          <View style={styles.hexPill}>
                            <Text style={styles.colorHexText}>
                              {color.hexCode?.toUpperCase() || 'N/A'}
                            </Text>
                          </View>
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
            </GlassCard>
          </View>

          {/* Notes — glass card */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <GlassCard radius={24} padding={16}>
              <View style={styles.notesRow}>
                <View style={styles.notesIconBadge}>
                  <Ionicons
                    name="document-text-outline"
                    size={18}
                    color={theme.colors.primary}
                  />
                </View>
                <Text style={styles.notesText}>
                  {design.notes?.trim() || 'No notes provided.'}
                </Text>
              </View>
            </GlassCard>
          </View>
        </View>
      </ScrollView>

      {/* Fullscreen image modal */}
      {design.imageUrl ? (
        <Modal
          visible={isImageFullScreen}
          transparent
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
              style={[
                styles.fullScreenCloseButton,
                { top: insets.top + 12 },
              ]}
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
    backgroundColor: 'transparent',
  },
  scrollView: { flex: 1 },
  content: { flexGrow: 1 },

  /* ---------------- Glass card (matches Landing) ---------------- */
  glassOuter: {
    backgroundColor: GLASS.bg,
    borderWidth: 1,
    borderColor: GLASS.border,
    shadowColor: GLASS.shadow,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.16,
    shadowRadius: 28,
    elevation: 10,
    overflow: 'hidden',
  },

  /* ---------------- Header ---------------- */
  header: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.65)',
    shadowColor: '#5B4B73',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 5,
  },
  headerButtonHeart: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    shadowColor: '#5B4B73',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 5,
  },
  headerButtonHeartActive: {
    borderColor: theme.colors.primary,
  },
  pressed: { opacity: 0.75 },

  /* ---------------- Hero ---------------- */
  heroStage: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  heroGlass: {
    padding: 0,
  },
  heroInner: {
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIcon: {
    fontSize: 44,
  },
  placeholderText: {
    marginTop: 8,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
  },

  /* ---------------- Body ---------------- */
  body: {
    paddingHorizontal: 20,
  },
  title: {
    alignSelf: 'center',
    width: '100%',
    flexShrink: 1,
    flexWrap: 'wrap',
    marginBottom: 20,
    paddingHorizontal: 2,
    color: theme.colors.ink,
    fontFamily: theme.fonts.extraBold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.3,
    textAlign: 'center',
  },

  /* ---------------- Stats ---------------- */
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    minHeight: 106,
  },
  statIconBadge: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: 'rgba(255,240,245,0.9)',
    marginBottom: 10,
  },
  statLabel: {
    color: theme.colors.stone,
    fontFamily: theme.fonts.semiBold,
    fontSize: 10,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  statValue: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.extraBold,
    fontSize: 22,
  },
  statValueSmall: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: 15,
    lineHeight: 20,
  },

  /* ---------------- Sections ---------------- */
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    marginBottom: 12,
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.heading5,
  },

  /* ---------------- Color rows ---------------- */
  colorListInner: {
    paddingHorizontal: 16,
  },
  colorRow: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorNumber: {
    width: 22,
    color: theme.colors.stone,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.caption,
  },
  swatchRing: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.9)',
    marginRight: 12,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  colorSwatch: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  whiteSwatch: {
    borderWidth: 1,
    borderColor: theme.colors.steel,
  },
  colorDetails: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  colorText: {
    flex: 1,
    color: theme.colors.ink,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.bodySmall,
  },
  hexPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,240,245,0.95)',
    marginLeft: 10,
  },
  colorHexText: {
    color: theme.colors.steel,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.microUppercase,
    letterSpacing: 0.4,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(233,30,99,0.12)',
  },
  secondaryText: {
    paddingVertical: 18,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
  },

  /* ---------------- Notes ---------------- */
  notesRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  notesIconBadge: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: 'rgba(255,240,245,0.95)',
  },
  notesText: {
    flex: 1,
    color: theme.colors.charcoal,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    lineHeight: 21,
  },

  /* ---------------- Fullscreen modal ---------------- */
  fullScreenModal: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
  },
  fullScreenImage: {
    width: '100%',
    height: '100%',
  },
  fullScreenCloseButton: {
    position: 'absolute',
    right: 20,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },

  /* ---------------- Loading / error ---------------- */
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'transparent',
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingContent: {
    paddingHorizontal: 18,
    paddingBottom: 32,
  },
  stateText: {
    marginTop: 10,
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
    marginTop: 16,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 24,
    backgroundColor: theme.colors.primary,
  },
  retryText: {
    color: theme.colors.onPrimary,
    fontFamily: theme.fonts.medium,
  },
});