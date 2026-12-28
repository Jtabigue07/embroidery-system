import { Feather } from '@expo/vector-icons';
import { isAxiosError } from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Network from 'expo-network';
import { useCallback, useRef, useState } from 'react';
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

let LOGO_IMAGE: number | undefined;
try {
  LOGO_IMAGE = require('../../../assets/logo.webp');
} catch {
  LOGO_IMAGE = undefined;
}

export default function CatalogScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [designs, setDesigns] = useState<Design[]>([]);
  const [page, setPage] = useState(1);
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

  // ---------- Existing load logic (unchanged) ----------
  const loadDesigns = useCallback(async (refresh = false) => {
    const currentRequestId = ++requestId.current;
    isRefreshingRef.current = refresh;
    loadingMoreRef.current = false;
    setLoadingMore(false);
    setLoadMoreError('');
    if (refresh) setIsRefreshing(true);
    else setLoading(true);
    setErrorMessage('');

    const showCachedDesigns = async (fallbackMessage: string) => {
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
        console.error(
          '[catalog] cache fallback failed:',
          getErrorDetails(cacheError)
        );
        hasMoreRef.current = false;
        setHasMore(false);
        setShowingOfflineCache(false);
        setErrorMessage(fallbackMessage);
      }
    };

    try {
      let isOffline = false;
      try {
        const networkState = await Network.getNetworkStateAsync();
        isOffline =
          networkState.isConnected === false ||
          networkState.isInternetReachable === false;
      } catch (networkError) {
        console.warn(
          '[catalog] Unable to read network state.',
          getErrorDetails(networkError)
        );
      }

      if (isOffline) {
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
      console.log('[catalog] request failed:', getErrorDetails(error));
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

      const existingIds = new Set(designs.map((d) => d._id));
      const updatedDesigns = [
        ...designs,
        ...result.designs.filter((d) => !existingIds.has(d._id)),
      ];
      setDesigns(updatedDesigns);
      try {
        await saveDesignsToCache(updatedDesigns);
      } catch (cacheError) {
        console.warn('[catalog] cache failed:', getErrorDetails(cacheError));
      }
      setPage(result.page);
      const moreAvailable = result.page < result.totalPages;
      hasMoreRef.current = moreAvailable;
      setHasMore(moreAvailable);
    } catch (error) {
      console.log('[catalog] loadMore failed:', getErrorDetails(error));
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
            setLoadMoreError(getErrorMessage(error));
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

  const openDesign = (design: Design) => {
    router.push(`/(user)/design/${design._id}`);
  };

  const renderDesign = ({ item }: { item: Design }) => (
    <DesignCard design={item} onPress={() => openDesign(item)} />
  );

  const listHeader = (
    <View>
      <View style={styles.headingRow}>
        <View style={styles.brandBlock}>
          {LOGO_IMAGE ? (
            <Image
              source={LOGO_IMAGE}
              style={styles.logoImage}
              resizeMode="contain"
            />
          ) : (
            <Text style={styles.brandTitle}>
              RJC <Text style={styles.brandAccent}>Embroidery</Text>
            </Text>
          )}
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
          <Feather name="user" size={20} color={theme.colors.primary} />
        </Pressable>
      </View>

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
        style={StyleSheet.absoluteFill}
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
                <ActivityIndicator size="large" color={theme.colors.primary} />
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
  root: { flex: 1, backgroundColor: theme.colors.background },
  safeArea: { flex: 1 },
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
  logoImage: {
    width: 168,
    height: 52,
    marginBottom: 2,
  },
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
    ...theme.shadows.card,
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
});