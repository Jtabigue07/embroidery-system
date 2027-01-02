import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  FadeInDown,
  Layout,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import DesignCard from '../../../components/DesignCard';
import { SkeletonCard } from '../../../components/Skeleton';
import { useAuth } from '../../../context/AuthContext';
import { getAllDesigns, type Design } from '../../../services/designService';
import { theme } from '../../../constants/theme';

export default function FavoritesScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [favorites, setFavorites] = useState<Design[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // Combined animation key: focusKey (tab taps) + listKey (data reloads)
  const [listKey, setListKey] = useState(0);
  const [focusKey, setFocusKey] = useState(0);
  const animKey = listKey + focusKey;
  const favoritesKey = (user?.favorites || []).join(',');

  const loadFavorites = useCallback(async () => {
    const ids = favoritesKey ? favoritesKey.split(',') : [];
    if (ids.length === 0) {
      setFavorites([]);
      setError('');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const all = await getAllDesigns();
      const idSet = new Set(ids);
      setFavorites(all.filter((d) => idSet.has(d._id)));
      setListKey((k) => k + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load favorites.');
    } finally {
      setLoading(false);
    }
  }, [favoritesKey]);

  useFocusEffect(
    useCallback(() => {
      setFocusKey((k) => k + 1);
      void loadFavorites();
    }, [loadFavorites])
  );

  const renderFavorite = ({
    item,
    index,
  }: {
    item: Design;
    index: number;
  }) => {
    const delay = Math.min(index, 12) * 50;
    return (
      <Animated.View
        key={`${item._id}-${animKey}`}
        entering={FadeInDown.delay(delay)
          .duration(220)
          .springify()
          .damping(18)}
        layout={Layout.springify().damping(18)}
      >
        <DesignCard
          design={item}
          onPress={() => router.push(`/(user)/design/${item._id}`)}
        />
      </Animated.View>
    );
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={theme.gradients.page}
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: 0.2 }]}
      />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <Text style={styles.heading}>Favorites</Text>
          <Text style={styles.subtitle}>Designs you loved</Text>
        </View>

        {loading ? (
          <View style={styles.loadingList}>
            {[0, 1, 2].map((item) => (
              <SkeletonCard key={item} />
            ))}
          </View>
        ) : error ? (
          <View style={styles.state}>
            <Text style={styles.error}>{error}</Text>
          </View>
        ) : (
          <FlatList
            data={favorites}
            extraData={animKey}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.listContent}
            renderItem={renderFavorite}
            ListEmptyComponent={
              <View style={styles.state}>
                <Feather name="heart" size={36} color={theme.colors.primary} />
                <Text style={styles.emptyTitle}>No favorites yet</Text>
                <Text style={styles.emptyMsg}>
                  Tap the heart on any design to save it here.
                </Text>
              </View>
            }
          />
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'transparent' },
  safeArea: { flex: 1, zIndex: 2 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  heading: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.extraBold,
    fontSize: theme.fontSizes.heading3,
  },
  subtitle: {
    marginTop: 4,
    color: theme.colors.stone,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  loadingList: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  state: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  error: {
    color: theme.colors.brandError,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    textAlign: 'center',
  },
  emptyTitle: {
    marginTop: 14,
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.body,
  },
  emptyMsg: {
    marginTop: 6,
    color: theme.colors.stone,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    textAlign: 'center',
  },
});