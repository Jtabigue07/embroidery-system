import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { isAxiosError } from 'axios';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import DesignCard from '../../../components/DesignCard';
import FilterModal from '../../../components/FilterModal';
import { SkeletonCard } from '../../../components/Skeleton';
import {
  getAllDesigns,
  type Design,
  type DesignFilters,
} from '../../../services/designService';
import { theme } from '../../../constants/theme';

const SEARCH_HISTORY_KEY = '@embroidery/search-history';

const parseSearchHistory = (storedValue: string | null): string[] => {
  if (!storedValue) return [];
  try {
    const parsed: unknown = JSON.parse(storedValue);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (query): query is string =>
          typeof query === 'string' && query.trim().length > 0
      )
      .slice(0, 5);
  } catch (error) {
    console.warn('Unable to parse saved search history:', error);
    return [];
  }
};

export default function SearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [color, setColor] = useState('');
  const [sort, setSort] = useState<DesignFilters['sort']>();
  const [designs, setDesigns] = useState<Design[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isFilterVisible, setIsFilterVisible] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [searchHistoryError, setSearchHistoryError] = useState('');
  // Animation key: bumped on every tab focus (focusKey) AND on new results (searchKey)
  const [searchKey, setSearchKey] = useState(0);
  const [focusKey, setFocusKey] = useState(0);
  const animKey = searchKey + focusKey;
  const requestId = useRef(0);

  useFocusEffect(
    useCallback(() => {
      setFocusKey((k) => k + 1);
      let isActive = true;
      AsyncStorage.getItem(SEARCH_HISTORY_KEY)
        .then((storedValue) => {
          if (isActive) {
            setSearchHistory(parseSearchHistory(storedValue));
          }
        })
        .catch((error: unknown) => {
          console.warn('Unable to load saved search history:', error);
          if (isActive) {
            setSearchHistoryError('Unable to load recent searches.');
          }
        });
      return () => {
        isActive = false;
      };
    }, [])
  );

  const saveSearchQuery = async (searchQuery: string) => {
    const normalizedQuery = searchQuery.trim();
    if (!normalizedQuery) return;
    try {
      const storedValue = await AsyncStorage.getItem(SEARCH_HISTORY_KEY);
      const existingQueries = parseSearchHistory(storedValue);
      const nextHistory = [
        normalizedQuery,
        ...existingQueries.filter(
          (existingQuery) =>
            existingQuery.toLocaleLowerCase() !==
            normalizedQuery.toLocaleLowerCase()
        ),
      ].slice(0, 5);
      await AsyncStorage.setItem(
        SEARCH_HISTORY_KEY,
        JSON.stringify(nextHistory)
      );
      setSearchHistory(nextHistory);
      setSearchHistoryError('');
    } catch (error) {
      console.warn('Unable to save search history:', error);
      setSearchHistoryError('Unable to save this search.');
    }
  };

  const runSearch = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setIsLoading(true);
    setErrorMessage('');

    try {
      const results = await getAllDesigns({
        search: query.trim() || undefined,
        color: color.trim() || undefined,
        sort,
      });
      if (requestId.current === currentRequestId) {
        setDesigns(results);
        setSearchKey((k) => k + 1);
      }
    } catch (error) {
      if (requestId.current !== currentRequestId) return;
      const message = isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      setErrorMessage(
        message ||
          'Unable to search designs. Check your connection and try again.'
      );
    } finally {
      if (requestId.current === currentRequestId) {
        setIsLoading(false);
      }
    }
  }, [color, query, sort]);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const timeout = setTimeout(async () => {
        if (isActive) {
          await runSearch();
        }
      }, 250);
      return () => {
        isActive = false;
        clearTimeout(timeout);
        requestId.current += 1;
      };
    }, [runSearch])
  );

  const toggleSort = () => {
    setSort((currentSort) =>
      currentSort === 'desc' ? 'asc' : 'desc'
    );
  };

  const applyFilters = (filters: DesignFilters) => {
    setColor(filters.color || '');
    setSort(filters.sort);
  };

  const openDesign = (design: Design) => {
    router.push(`/(user)/design/${design._id}`);
  };

  // ---------- Staggered entry animation (replays on tab focus + new results) ----------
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
        key={`${item._id}-${animKey}`}
        entering={FadeInDown.delay(delay)
          .duration(220)
          .springify()
          .damping(18)}
      >
        <DesignCard design={item} onPress={() => openDesign(item)} />
      </Animated.View>
    );
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[theme.colors.surface, theme.colors.canvas]}
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: 0.2 }]}
      />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <Text style={styles.heading}>Search</Text>
          <Text style={styles.subtitle}>Find your next embroidery design</Text>
        </View>

        <View style={styles.searchBar}>
          <Feather name="search" size={19} color={theme.colors.primary} />
          <TextInput
            style={styles.input}
            value={query}
            onChangeText={setQuery}
            placeholder="Search designs or stitch count"
            placeholderTextColor={theme.colors.stone}
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel="Search designs"
            onSubmitEditing={() => void saveSearchQuery(query)}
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

        {searchHistory.length > 0 ? (
          <View style={styles.historySection}>
            <Text style={styles.historyHeading}>Recent searches</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.historyList}
              keyboardShouldPersistTaps="handled"
            >
              {searchHistory.map((historyQuery) => (
                <Pressable
                  key={historyQuery}
                  accessibilityRole="button"
                  accessibilityLabel={`Search for ${historyQuery}`}
                  onPress={() => setQuery(historyQuery)}
                  style={({ pressed }) => [
                    styles.historyPill,
                    pressed && styles.historyPillPressed,
                  ]}
                >
                  <Text style={styles.historyPillText} numberOfLines={1}>
                    {historyQuery}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}
        {searchHistoryError ? (
          <Text style={styles.historyError}>{searchHistoryError}</Text>
        ) : null}

        <View style={styles.filters}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: Boolean(color) }}
            onPress={() => setIsFilterVisible(true)}
            style={[
              styles.filterButton,
              color ? styles.filterButtonActive : null,
            ]}
          >
            <Feather name="sliders" size={15} color={theme.colors.primary} />
            <Text style={styles.filterText}>
              {color ? `By Color: ${color}` : 'By Color'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: Boolean(sort) }}
            onPress={toggleSort}
            style={[
              styles.filterButton,
              sort ? styles.filterButtonActive : null,
            ]}
          >
            <Feather
              name="bar-chart-2"
              size={15}
              color={theme.colors.primary}
            />
            <Text style={styles.filterText}>
              {sort
                ? `Sort by Stitches ${sort === 'asc' ? '↑' : '↓'}`
                : 'Sort by Stitches'}
            </Text>
          </Pressable>
        </View>

        {isLoading ? (
          <View style={styles.loadingResults}>
            {[0, 1, 2].map((item) => (
              <SkeletonCard key={item} />
            ))}
          </View>
        ) : errorMessage ? (
          <View style={styles.stateContainer}>
            <Text style={styles.errorText}>{errorMessage}</Text>
            <Pressable
              accessibilityRole="button"
              style={styles.retryButton}
              onPress={() => void runSearch()}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            style={styles.results}
            contentContainerStyle={[
              styles.resultsContent,
              designs.length === 0 && styles.emptyResults,
            ]}
            data={designs}
            extraData={animKey}
            keyExtractor={(item) => item._id}
            renderItem={renderDesign}
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={
              designs.length > 0 ? (
                <Text style={styles.resultCount}>
                  {designs.length}{' '}
                  {designs.length === 1 ? 'design' : 'designs'}
                </Text>
              ) : undefined
            }
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Feather name="search" size={30} color={theme.colors.primary} />
                <Text style={styles.emptyText}>
                  {query.trim()
                    ? `No designs found for "${query.trim()}".`
                    : 'No designs found.'}
                </Text>
              </View>
            }
          />
        )}
      </SafeAreaView>

      {isFilterVisible ? (
        <FilterModal
          visible
          onClose={() => setIsFilterVisible(false)}
          onApply={applyFilters}
          initialFilters={{ color, sort }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'transparent' },
  safeArea: { flex: 1, zIndex: 2 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
  },
  heading: {
    color: theme.colors.ink,
    fontSize: theme.fontSizes.heading3,
    fontFamily: theme.fonts.extraBold,
  },
  subtitle: {
    marginTop: 5,
    color: theme.colors.stone,
    fontSize: theme.fontSizes.bodySmall,
  },
  searchBar: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    paddingHorizontal: 14,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.canvas,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  historySection: { marginTop: theme.spacing.sm },
  historyHeading: {
    marginHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.xs,
    color: theme.colors.steel,
    fontSize: theme.fontSizes.micro,
    fontFamily: theme.fonts.semiBold,
  },
  historyList: {
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
  },
  historyPill: {
    maxWidth: 180,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
  },
  historyPillPressed: { opacity: 0.75 },
  historyPillText: {
    color: theme.colors.primary,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.micro,
  },
  historyError: {
    marginHorizontal: theme.spacing.md,
    marginTop: theme.spacing.xs,
    color: theme.colors.brandError,
    fontSize: theme.fontSizes.micro,
  },
  input: {
    flex: 1,
    minHeight: 48,
    color: theme.colors.ink,
    fontSize: theme.fontSizes.bodySmall,
  },
  filters: {
    flexDirection: 'row',
    gap: 9,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
  },
  filterButton: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.canvas,
  },
  filterButtonActive: {
    backgroundColor: theme.colors.surface,
  },
  filterText: {
    color: theme.colors.primary,
    fontSize: theme.fontSizes.micro,
    fontFamily: theme.fonts.bold,
  },
  results: { flex: 1 },
  resultsContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 112,
  },
  emptyResults: { flexGrow: 1 },
  resultCount: {
    marginBottom: 12,
    color: theme.colors.stone,
    fontSize: theme.fontSizes.caption,
  },
  loadingResults: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  errorText: {
    color: theme.colors.brandError,
    fontSize: theme.fontSizes.bodySmall,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: theme.colors.primary,
  },
  retryText: {
    color: theme.colors.onPrimary,
    fontFamily: theme.fonts.bold,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyText: {
    marginTop: 12,
    color: theme.colors.stone,
    fontSize: theme.fontSizes.bodySmall,
    textAlign: 'center',
  },
});