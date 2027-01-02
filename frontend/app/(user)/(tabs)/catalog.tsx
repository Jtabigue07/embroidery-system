import { Feather } from '@expo/vector-icons';
import { isAxiosError } from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Network from 'expo-network';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../context/AuthContext';
import {
  getDesigns,
  getDesignsFromCache,
  saveDesignsToCache,
  type Design,
} from '../../../services/designService';
import { theme } from '../../../constants/theme';
import DesignCard from '../../../components/DesignCard';
import BannerCarousel from '../../../components/BannerCarousel';
import { SkeletonCard } from '../../../components/Skeleton';

const PAGE_SIZE = 6;

const getErrorMessage = (error: unknown) =>
  isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message ||
      'Unable to load designs. Check your connection and try again.'
    : error instanceof Error
      ? error.message
      : 'Unable to load designs. Please try again.';

const getErrorDetails = (error: unknown) => ({
  message: error instanceof Error ? error.message : String(error),
  code: isAxiosError(error) ? error.code : undefined,
  status: isAxiosError(error) ? error.response?.status : undefined,
});

export default function CatalogScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [designs, setDesigns] = useState<Design[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');
  const [showingOfflineCache, setShowingOfflineCache] = useState(false);
  const [focusKey, setFocusKey] = useState(0);

  const requestId = useRef(0);
  const loadingMoreRef = useRef(false);
  const isRefreshingRef = useRef(false);
  const hasFetchedOnce = useRef(false);
  const hasMoreRef = useRef(false);

  const hasMore = page < totalPages;

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

  const showCachedDesigns = useCallback(async (fallbackMessage: string) => {
    try {
      const cached = await getDesignsFromCache();
      if (cached.length > 0) {
        setDesigns(cached);
        setPage(1);
        setTotalPages(1); // disable infinite scroll while using cache
        setShowingOfflineCache(true);
        setErrorMessage('');
      } else {
        setShowingOfflineCache(false);
        setErrorMessage(fallbackMessage);
      }
    } catch (cacheError) {
      console.error(
        '[catalog] cache fallback failed:',
        getErrorDetails(cacheError)
      );
      setShowingOfflineCache(false);
      setErrorMessage(fallbackMessage);
    }
  }, []);

  const loadDesigns = useCallback(
    async (refresh = false) => {
      const currentRequestId = ++requestId.current;
      isRefreshingRef.current = refresh;
      loadingMoreRef.current = false;
      setLoadingMore(false);
      setLoadMoreError('');
      setErrorMessage('');
      if (refresh) setIsRefreshing(true);
      else setLoading(true);

      try {
        let isOffline = false;
        try {
          const ns = await Network.getNetworkStateAsync();
          isOffline =
            ns.isConnected === false || ns.isInternetReachable === false;
        } catch (networkError) {
          console.warn('[catalog] network state check failed', networkError);
        }

        if (isOffline) {
          console.log('[catalog] offline — using cache');
          await showCachedDesigns(
            'You are offline and no cached designs are available.'
          );
          return;
        }

        console.log('[catalog] fetching page 1');
        const result = await getDesigns({ page: 1, limit: PAGE_SIZE });
        console.log('[catalog] page 1 result', {
          count: result.designs.length,
          page: result.page,
          totalPages: result.totalPages,
          totalDesigns: result.totalDesigns,
        });

        if (currentRequestId !== requestId.current) return;

        try {
          await saveDesignsToCache(result.designs);
        } catch (cacheError) {
          console.warn('[catalog] save cache failed:', cacheError);
        }

        setDesigns(result.designs);
        setPage(result.page);
        setTotalPages(result.totalPages);
        setShowingOfflineCache(false);
        setErrorMessage('');
        hasFetchedOnce.current = true;
      } catch (error) {
        console.log('[catalog] loadDesigns failed', getErrorDetails(error));
        if (currentRequestId === requestId.current) {
          await showCachedDesigns(getErrorMessage(error));
        }
      } finally {
        if (currentRequestId === requestId.current) {
          setLoading(false);
          setIsRefreshing(false);
          isRefreshingRef.current = false;
        }
      }
    },
    [showCachedDesigns]
  );

  const loadMoreDesigns = useCallback(async () => {
    if (
      loadingMoreRef.current ||
      isRefreshingRef.current ||
      loading ||
      !hasMoreRef.current
    ) {
      return;
    }

    const currentRequestId = requestId.current;
    const nextPage = page + 1;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setLoadMoreError('');

    try {
      console.log('[catalog] fetching page', nextPage);
      const result = await getDesigns({ page: nextPage, limit: PAGE_SIZE });
      console.log('[catalog] page result', {
        requested: nextPage,
        count: result.designs.length,
        page: result.page,
        totalPages: result.totalPages,
      });

      if (currentRequestId !== requestId.current) return;

      setDesigns((prev) => {
        const existingIds = new Set(prev.map((d) => d._id));
        const appended = result.designs.filter(
          (d) => !existingIds.has(d._id)
        );
        const merged = [...prev, ...appended];
        saveDesignsToCache(merged).catch((cacheError) =>
          console.warn('[catalog] cache append failed:', cacheError)
        );
        return merged;
      });
      setPage(result.page);
      setTotalPages(result.totalPages);
    } catch (error) {
      console.log('[catalog] loadMore failed', getErrorDetails(error));
      setLoadMoreError(getErrorMessage(error));
      // Do NOT touch hasMore — keep retry possible
    } finally {
      if (currentRequestId === requestId.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [loading, page]);

  const handleRefresh = useCallback(async () => {
    try {
      const ns = await Network.getNetworkStateAsync();
      if (ns.isConnected === false || ns.isInternetReachable === false) {
        Alert.alert('Offline', 'Cannot refresh while offline.');
        return;
      }
      await loadDesigns(true);
    } catch (error) {
      Alert.alert(
        'Unable to check connection',
        error instanceof Error ? error.message : 'Please try again.'
      );
    }
  }, [loadDesigns]);

  // Initial fetch once on mount
  useEffect(() => {
    if (!hasFetchedOnce.current) {
      void loadDesigns();
    }
  }, [loadDesigns]);

  // On focus: replay the staggered entry animation only (no refetch)
  useFocusEffect(
    useCallback(() => {
      setFocusKey((k) => k + 1);
      return () => {
        requestId.current += 1; // invalidate in-flight on blur
      };
    }, [])
  );

  const openDesign = (design: Design) => {
    router.push(`/(user)/design/${design._id}`);
  };

  const renderDesign = ({
    item,
    index,
  }: {
    item: Design;
    index: number;
  }) => {
    const delay = Math.min(index, 12) * 50;
    return (
      <Animated.View
        key={`${item._id}-${focusKey}`}
        entering={FadeInDown.delay(delay)
          .duration(220)
          .springify()
          .damping(18)}
      >
        <DesignCard design={item} onPress={() => openDesign(item)} />
      </Animated.View>
    );
  };

  const listHeader = (
    <View>
      <View style={styles.headingRow}>
        <View style={styles.brandBlock}>
          <Text style={styles.brandTitle}>
            Stitches <Text style={styles.brandAccent}>Design</Text>
          </Text>
          <Text style={styles.greeting}>Hi, {user?.email || 'there'}</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          onPress={() => router.push('/(user)/(tabs)/profile')}
          style={({ pressed }) => [
            styles.profileButton,
            pressed && styles.pressed,
          ]}
        >
          {user?.avatarUrl ? (
            <Image
              source={{ uri: user.avatarUrl }}
              style={styles.profileAvatar}
              resizeMode="cover"
            />
          ) : (
            <Feather name="user" size={20} color={theme.colors.primary} />
          )}
        </Pressable>
      </View>

      <BannerCarousel />

      {designs.length > 0 ? (
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>All Designs</Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={theme.gradients.page}
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: 0.2 }]}
      />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {showingOfflineCache ? (
          <View style={styles.offlineBanner}>
            <Text style={styles.offlineBannerText}>
              Offline Mode: Showing cached designs
            </Text>
          </View>
        ) : null}
        <FlatList
          data={designs}
          extraData={focusKey}
          keyExtractor={(item) => item._id}
          renderItem={renderDesign}
          ListHeaderComponent={listHeader}
          contentContainerStyle={[
            styles.listContent,
            designs.length === 0 && styles.emptyListContent,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void handleRefresh()}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          }
          onEndReached={() => {
            if (!loading && designs.length > 0) {
              void loadMoreDesigns();
            }
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator
                size="small"
                color={theme.colors.primary}
                style={styles.loadMoreIndicator}
              />
            ) : loadMoreError ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => void loadMoreDesigns()}
                style={styles.footerMessage}
              >
                <Text style={styles.footerError}>
                  {loadMoreError} Tap to retry.
                </Text>
              </Pressable>
            ) : !hasMore && designs.length > 0 ? (
              <Text style={styles.endOfList}>
                You&apos;ve seen all designs
              </Text>
            ) : undefined
          }
          ListEmptyComponent={
            loading && !showingOfflineCache ? (
              <View>
                {[0, 1, 2].map((item) => (
                  <SkeletonCard key={item} />
                ))}
              </View>
            ) : errorMessage ? (
              <View style={styles.stateContainer}>
                <Text style={styles.stateText}>{errorMessage}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void loadDesigns()}
                  style={styles.retryButton}
                >
                  <Text style={styles.retryText}>Try again</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.stateContainer}>
                <Text style={styles.emptyTitle}>No designs found</Text>
                <Text style={styles.emptyMessage}>
                  New embroidery designs will appear here.
                </Text>
              </View>
            )
          }
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'transparent' },
  safeArea: { flex: 1, zIndex: 2 },
  offlineBanner: {
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.hairline,
    backgroundColor: theme.colors.surface,
  },
  offlineBannerText: {
    color: theme.colors.primary,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.caption,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  emptyListContent: { flexGrow: 1 },

  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 12,
  },
  brandBlock: { flex: 1, justifyContent: 'center' },
  brandTitle: {
    color: theme.colors.primary,
    fontFamily: theme.fonts.extraBold,
    fontSize: theme.fontSizes.heading3,
    letterSpacing: -0.5,
  },
  brandAccent: {
    fontStyle: 'italic',
    color: theme.colors.ink,
  },
  greeting: {
    marginTop: 2,
    color: theme.colors.stone,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.caption,
  },
  profileButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 21,
    backgroundColor: theme.colors.canvas,
    overflow: 'hidden',
    ...theme.shadows.card,
  },
  profileAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
  },
  pressed: { opacity: 0.8 },

  sectionHeader: {
    marginTop: 12,
    marginBottom: 12,
  },
  sectionTitle: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.heading5,
  },

  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  stateText: {
    marginTop: 12,
    color: theme.colors.stone,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    textAlign: 'center',
  },
  emptyTitle: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.body,
  },
  emptyMessage: {
    marginTop: 6,
    color: theme.colors.stone,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    textAlign: 'center',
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
    fontFamily: theme.fonts.semiBold,
  },
  loadMoreIndicator: { paddingVertical: 20 },
  footerMessage: { alignItems: 'center', paddingVertical: 16 },
  footerError: {
    color: theme.colors.brandError,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.caption,
    textAlign: 'center',
  },
  endOfList: {
    textAlign: 'center',
    paddingVertical: 20,
    color: theme.colors.stone,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.caption,
  },
});