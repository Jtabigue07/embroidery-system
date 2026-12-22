import { Feather } from '@expo/vector-icons';
import { isAxiosError } from 'axios';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Network from 'expo-network';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../context/AuthContext';
import {
  getDesigns,
  getDesignsFromCache,
  saveDesignsToCache,
  type Design,
} from '../../../services/designService';
import { getSwatchColor } from '../../../utils/designColors';
import { theme } from '../../../constants/theme';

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

const isNetworkError = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  return (
    (isAxiosError(error) &&
      (!error.response ||
        error.code === 'ERR_NETWORK' ||
        error.code === 'ECONNABORTED' ||
        error.code === 'ETIMEDOUT')) ||
    /network error|network request failed|failed to fetch/i.test(message)
  );
};

export default function CatalogScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { width: viewportWidth } = useWindowDimensions();
  const cardWidth = Math.floor(
    (viewportWidth - theme.spacing.md * 2 - theme.spacing.xs) / 2
  );
  const [designs, setDesigns] = useState<Design[]>([]);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');
  const [showingOfflineCache, setShowingOfflineCache] = useState(false);
  const requestId = useRef(0);
  const hasMoreRef = useRef(true);
  const loadingMoreRef = useRef(false);
  const isRefreshingRef = useRef(false);

  const loadDesigns = useCallback(async (refresh = false) => {
    const currentRequestId = ++requestId.current;
    isRefreshingRef.current = refresh;
    loadingMoreRef.current = false;
    setLoadingMore(false);
    setLoadMoreError('');
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setLoading(true);
    }
    setErrorMessage('');

    const showCachedDesigns = async (fallbackMessage: string) => {
      console.log('[catalog] Attempting cached catalog fallback.');
      try {
        const cachedDesigns = await getDesignsFromCache();
        if (currentRequestId !== requestId.current) return;

        hasMoreRef.current = false;
        setHasMore(false);
        if (cachedDesigns.length > 0) {
          setDesigns(cachedDesigns);
          setPage(1);
          setShowingOfflineCache(true);
          setErrorMessage('');
        } else {
          setShowingOfflineCache(false);
          setErrorMessage(fallbackMessage);
        }
      } catch (cacheError) {
        if (currentRequestId !== requestId.current) return;

        console.error('[catalog] Failed to load cached designs.', {
          ...getErrorDetails(cacheError),
        });
        setHasMore(false);
        hasMoreRef.current = false;
        setShowingOfflineCache(false);
        setErrorMessage(
          `${fallbackMessage} Cached designs could not be loaded: ${
            cacheError instanceof Error
              ? cacheError.message
              : 'Unknown cache error.'
          }`
        );
      }
    };

    try {
      let isOffline = false;
      try {
        const networkState = await Network.getNetworkStateAsync();
        console.log('[catalog] Network state before fetch.', {
          isConnected: networkState.isConnected,
          isInternetReachable: networkState.isInternetReachable,
        });
        isOffline =
          networkState.isConnected === false ||
          networkState.isInternetReachable === false;
      } catch (networkError) {
        console.warn('[catalog] Unable to read network state.', {
          ...getErrorDetails(networkError),
        });
      }

      if (isOffline) {
        console.log('[catalog] Device is offline; skipping catalog request.');
        await showCachedDesigns(
          'You are offline and no cached designs are available.'
        );
        return;
      }

      const result = await getDesigns({ page: 1, limit: PAGE_SIZE });
      if (currentRequestId !== requestId.current) return;

      try {
        await saveDesignsToCache(result.designs);
      } catch (cacheError) {
        console.warn('Unable to cache catalog designs:', cacheError);
      }

      if (currentRequestId === requestId.current) {
        setDesigns(result.designs);
        setPage(result.page);
        setShowingOfflineCache(false);
        const moreAvailable = result.page < result.totalPages;
        hasMoreRef.current = moreAvailable;
        setHasMore(moreAvailable);
      }
    } catch (error) {
      console.log('[catalog] Catalog request failed.', {
        ...getErrorDetails(error),
        isNetworkError: isNetworkError(error),
      });
      if (currentRequestId === requestId.current) {
        await showCachedDesigns(getErrorMessage(error));
      }
    } finally {
      if (currentRequestId === requestId.current) {
        setLoading(false);
        isRefreshingRef.current = false;
        setIsRefreshing(false);
      }
    }
  }, []);

  const loadMoreDesigns = useCallback(async () => {
    if (
      loadingMoreRef.current ||
      !hasMoreRef.current ||
      !hasMore ||
      loading ||
      isRefreshing ||
      isRefreshingRef.current
    ) {
      return;
    }

    const currentRequestId = requestId.current;
    const nextPage = page + 1;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setLoadMoreError('');

    try {
      const result = await getDesigns({ page: nextPage, limit: PAGE_SIZE });
      if (currentRequestId !== requestId.current) return;

      const existingIds = new Set(designs.map((design) => design._id));
      const updatedDesigns = [
        ...designs,
        ...result.designs.filter((design) => !existingIds.has(design._id)),
      ];
      setDesigns(updatedDesigns);
      try {
        await saveDesignsToCache(updatedDesigns);
      } catch (cacheError) {
        console.warn('[catalog] Unable to cache loaded catalog pages.', {
          ...getErrorDetails(cacheError),
        });
      }
      setPage(result.page);
      const moreAvailable = result.page < result.totalPages;
      hasMoreRef.current = moreAvailable;
      setHasMore(moreAvailable);
    } catch (error) {
      console.log('[catalog] Loading another catalog page failed.', {
        ...getErrorDetails(error),
        isNetworkError: isNetworkError(error),
      });
      if (currentRequestId === requestId.current) {
        try {
          const cachedDesigns = await getDesignsFromCache();
          if (currentRequestId !== requestId.current) return;

          if (cachedDesigns.length > 0) {
            setDesigns(cachedDesigns);
            setPage(1);
            hasMoreRef.current = false;
            setHasMore(false);
            setShowingOfflineCache(true);
            setLoadMoreError('');
          } else {
            setLoadMoreError(getErrorMessage(error));
          }
        } catch (cacheError) {
          if (currentRequestId === requestId.current) {
            setLoadMoreError(
              `${getErrorMessage(error)} Cached designs could not be loaded: ${
                cacheError instanceof Error
                  ? cacheError.message
                  : 'Unknown cache error.'
              }`
            );
          }
        }
      }
    } finally {
      if (currentRequestId === requestId.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [designs, hasMore, isRefreshing, loading, page]);

  const handleRefresh = useCallback(async () => {
    try {
      const networkState = await Network.getNetworkStateAsync();
      if (
        networkState.isConnected === false ||
        networkState.isInternetReachable === false
      ) {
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

  useFocusEffect(
    useCallback(() => {
      void loadDesigns();

      return () => {
        requestId.current += 1;
      };
    }, [loadDesigns])
  );

  const visibleDesigns = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return designs;

    return designs.filter(
      (design) =>
        design.title.toLowerCase().includes(normalizedQuery) ||
        String(design.stitchCount).includes(normalizedQuery)
    );
  }, [designs, query]);

  const openDesign = (design: Design) => {
    router.push(`/(user)/design/${design._id}`);
  };

  const renderDesign = ({ item }: { item: Design }) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View ${item.title}`}
      onPress={() => openDesign(item)}
      style={({ pressed }) => [
        styles.designCard,
        { width: cardWidth },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.imageFrame}>
        {item.imageUrl ? (
          <Image
            source={{ uri: item.imageUrl }}
            style={styles.designImage}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.designImage, styles.imagePlaceholder]}>
            <Feather
              name="image"
              size={28}
              color={theme.colors.primary}
            />
          </View>
        )}
      </View>
      <View style={styles.designInfo}>
        <Text style={styles.designTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.stitchCount}>
          {item.stitchCount.toLocaleString()} stitches
        </Text>
        <Text style={styles.dimensions}>
          {item.width} × {item.height} mm
        </Text>
        <View style={styles.swatches}>
          {item.colorGuide.slice(0, 5).map((color, index) => (
            <View
              key={`${color.code}-${index}`}
              accessibilityLabel={color.colorName}
              style={[
                styles.swatch,
                { backgroundColor: getSwatchColor(color) },
                color.hexCode?.toUpperCase() === '#FFFFFF' &&
                  styles.whiteSwatch,
              ]}
            />
          ))}
          {item.colorGuide.length > 5 ? (
            <Text style={styles.moreColors}>
              +{item.colorGuide.length - 5}
            </Text>
          ) : item.colorGuide.length === 0 ? (
            <Text style={styles.noColors}>No colors listed</Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );

  const listHeader = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <View style={styles.titleText}>
          <Text style={styles.heading}>Catalog</Text>
          <Text style={styles.greeting}>
            Hi, {user?.email || 'there'}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          onPress={() => router.push('/(user)/profile')}
          style={({ pressed }) => [
            styles.profileButton,
            pressed && styles.pressed,
          ]}
        >
          <Feather
            name="user"
            size={20}
            color={theme.colors.primary}
          />
        </Pressable>
      </View>

      <View style={styles.searchBar}>
        <Feather
          name="search"
          size={19}
          color={theme.colors.primary}
        />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search designs"
          placeholderTextColor={theme.colors.stone}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search catalog"
          style={styles.searchInput}
        />
        {query ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={() => setQuery('')}
            hitSlop={8}
          >
            <Feather name="x-circle" size={18} color={theme.colors.stone} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {showingOfflineCache ? (
          <View style={styles.offlineBanner}>
            <Text style={styles.offlineBannerText}>
              Offline Mode: Showing cached designs
            </Text>
          </View>
        ) : null}
        <FlatList
          data={visibleDesigns}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          keyExtractor={(item) => item._id}
          renderItem={renderDesign}
          ListHeaderComponent={listHeader}
          contentContainerStyle={[
            styles.listContent,
            visibleDesigns.length === 0 && styles.emptyListContent,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void handleRefresh()}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          }
          onEndReached={() => void loadMoreDesigns()}
          onEndReachedThreshold={0.5}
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
            ) : errorMessage && designs.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => void loadDesigns(true)}
                style={styles.footerMessage}
              >
                <Text style={styles.footerError}>
                  {errorMessage} Tap to retry.
                </Text>
              </Pressable>
            ) : undefined
          }
          ListEmptyComponent={
            loading ? (
              <View style={styles.stateContainer}>
                <ActivityIndicator
                  size="large"
                  color={theme.colors.primary}
                />
                <Text style={styles.stateText}>Loading designs...</Text>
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
                  {query.trim()
                    ? 'Try another search.'
                    : 'New embroidery designs will appear here.'}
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
  root: {
    flex: 1,
    backgroundColor: theme.colors.surfaceSoft,
  },
  safeArea: {
    flex: 1,
  },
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
    paddingHorizontal: theme.spacing.md,
    paddingBottom: 112,
  },
  emptyListContent: {
    flexGrow: 1,
  },
  header: {
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  titleText: {
    flex: 1,
  },
  heading: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.heading3,
  },
  greeting: {
    marginTop: theme.spacing.xxs,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
  },
  profileButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    backgroundColor: theme.colors.canvas,
  },
  pressed: {
    opacity: 0.75,
  },
  searchBar: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
  },
  searchInput: {
    flex: 1,
    minHeight: 46,
    color: theme.colors.ink,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
  },
  columnWrapper: {
    gap: theme.spacing.xs,
  },
  designCard: {
    minWidth: 0,
    marginBottom: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.canvas,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    shadowColor: theme.colors.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  imageFrame: {
    width: '100%',
    aspectRatio: 1,
    overflow: 'hidden',
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
  },
  designImage: {
    width: '100%',
    height: '100%',
    backgroundColor: theme.colors.surface,
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  designInfo: {
    paddingTop: theme.spacing.sm,
  },
  designTitle: {
    minHeight: 20,
    color: theme.colors.ink,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.bodySmall,
    lineHeight: 20,
  },
  stitchCount: {
    minHeight: 18,
    marginTop: theme.spacing.xxs,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.micro,
  },
  dimensions: {
    minHeight: 18,
    marginTop: theme.spacing.xxs,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.micro,
  },
  swatches: {
    height: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: theme.spacing.xs,
  },
  swatch: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.hairline,
  },
  whiteSwatch: {
    borderColor: theme.colors.steel,
  },
  moreColors: {
    marginLeft: 1,
    color: theme.colors.steel,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.microUppercase,
  },
  noColors: {
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.micro,
  },
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
  },
  stateText: {
    marginTop: 12,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    textAlign: 'center',
  },
  emptyTitle: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.body,
    textAlign: 'center',
  },
  emptyMessage: {
    marginTop: theme.spacing.xs,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  retryText: {
    color: theme.colors.onPrimary,
    fontFamily: theme.fonts.medium,
  },
  loadMoreIndicator: {
    paddingVertical: theme.spacing.lg,
  },
  footerMessage: {
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
  },
  footerError: {
    color: theme.colors.brandError,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.caption,
    textAlign: 'center',
  },
});
