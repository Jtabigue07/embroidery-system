import axios from 'axios';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import DesignCard from '../../../components/DesignCard';
import FilterModal from '../../../components/FilterModal';
import {
  Design,
  DesignFilters,
  getDesigns,
} from '../../../services/designService';

export default function CatalogScreen() {
  const router = useRouter();
  const [designs, setDesigns] = useState<Design[]>([]);
  const [color, setColor] = useState('');
  const [sort, setSort] = useState<DesignFilters['sort']>();
  const [isFilterVisible, setIsFilterVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const requestId = useRef(0);

  const loadDesigns = useCallback(async (refresh = false) => {
    const currentRequestId = ++requestId.current;
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setErrorMessage('');

    try {
      const results = await getDesigns({
        color: color.trim() || undefined,
        sort,
      });
      if (currentRequestId === requestId.current) {
        setDesigns(results);
      }
    } catch (error) {
      if (currentRequestId !== requestId.current) return;

      if (axios.isAxiosError<{ message?: string }>(error)) {
        setErrorMessage(
          error.response?.data?.message ||
            'Unable to load designs. Check your connection and try again.'
        );
      } else {
        setErrorMessage(
          error instanceof Error ? error.message : 'Unable to load designs.'
        );
      }
    } finally {
      if (currentRequestId === requestId.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [color, sort]);

  useEffect(() => {
    void loadDesigns();
  }, [loadDesigns]);

  const openDesign = (design: Design) => {
    router.push(`/(user)/design/${design._id}`);
  };

  const applyFilters = (filters: DesignFilters) => {
    setColor(filters.color || '');
    setSort(filters.sort);
  };

  const toggleSort = () => {
    setSort((currentSort) =>
      currentSort === 'asc' ? 'desc' : 'asc'
    );
  };

  const removeColor = () => setColor('');
  const removeSort = () => setSort(undefined);
  const hasActiveFilters = Boolean(color || sort);

  if (isLoading) {
    return (
      <View style={styles.stateContainer}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text style={styles.stateText}>Loading designs...</Text>
      </View>
    );
  }

  if (errorMessage && designs.length === 0) {
    return (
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
    );
  }

  return (
    <>
      <FlatList
        style={styles.list}
        contentContainerStyle={[
          styles.listContent,
          designs.length === 0 && styles.emptyListContent,
        ]}
        data={designs}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <DesignCard design={item} onPress={() => openDesign(item)} />
        )}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void loadDesigns(true)}
            tintColor="#2E7D32"
            colors={['#2E7D32']}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.headerRow}>
              <View style={styles.headerText}>
                <Text style={styles.heading}>Embroidery Designs</Text>
                <Text style={styles.subtitle}>Browse the design collection</Text>
              </View>
              <View style={styles.countBadge}>
                <Text style={styles.countText}>{designs.length}</Text>
              </View>
            </View>

            <View style={styles.actionsRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open filters"
                onPress={() => setIsFilterVisible(true)}
                style={styles.actionButton}
              >
                <Text style={styles.actionButtonText}>Filter</Text>
                {hasActiveFilters ? <View style={styles.activeDot} /> : null}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  sort === 'asc'
                    ? 'Sort by stitch count low to high'
                    : sort === 'desc'
                      ? 'Sort by stitch count high to low'
                      : 'Sort by stitch count'
                }
                onPress={toggleSort}
                style={styles.actionButton}
              >
                <Text style={styles.actionButtonText}>
                  Sort {sort === 'asc' ? '↑' : sort === 'desc' ? '↓' : '↕'}
                </Text>
              </Pressable>
            </View>

            {color || sort ? (
              <View style={styles.chipsRow}>
                {color ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove color filter ${color}`}
                    onPress={removeColor}
                    style={styles.chip}
                  >
                    <Text style={styles.chipText}>Color: {color}</Text>
                    <Text style={styles.chipRemove}>×</Text>
                  </Pressable>
                ) : null}
                {sort ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Remove sort"
                    onPress={removeSort}
                    style={styles.chip}
                  >
                    <Text style={styles.chipText}>
                      Sort: {sort === 'asc' ? 'Asc' : 'Desc'}
                    </Text>
                    <Text style={styles.chipRemove}>×</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {errorMessage ? (
              <Text style={styles.refreshError}>{errorMessage}</Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🧵</Text>
            <Text style={styles.emptyTitle}>
              {hasActiveFilters ? 'No matching designs' : 'No designs yet'}
            </Text>
            <Text style={styles.emptyMessage}>
              {hasActiveFilters
                ? 'Try removing a filter to see more designs.'
                : 'New embroidery designs will appear here.'}
            </Text>
          </View>
        }
      />

      <FilterModal
        visible={isFilterVisible}
        onClose={() => setIsFilterVisible(false)}
        onApply={applyFilters}
        initialFilters={{ color, sort }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  listContent: {
    padding: 16,
    paddingBottom: 28,
  },
  emptyListContent: {
    flexGrow: 1,
  },
  header: {
    marginBottom: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
  },
  heading: {
    color: '#222222',
    fontSize: 23,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 5,
    color: '#6A6A6A',
    fontSize: 14,
  },
  countBadge: {
    minWidth: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
    borderRadius: 19,
    backgroundColor: '#E5F2E6',
  },
  countText: {
    color: '#2E7D32',
    fontSize: 15,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  actionButton: {
    minWidth: 104,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#DADADA',
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
  },
  actionButtonText: {
    color: '#2E7D32',
    fontSize: 14,
    fontWeight: '700',
  },
  activeDot: {
    width: 7,
    height: 7,
    marginLeft: 7,
    borderRadius: 4,
    backgroundColor: '#2E7D32',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 11,
    paddingRight: 8,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#E5F2E6',
  },
  chipText: {
    color: '#2E7D32',
    fontSize: 12,
    fontWeight: '600',
  },
  chipRemove: {
    marginLeft: 7,
    color: '#2E7D32',
    fontSize: 17,
    lineHeight: 18,
  },
  refreshError: {
    marginTop: 12,
    color: '#B3261E',
    fontSize: 13,
  },
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: '#F5F5F5',
  },
  stateText: {
    marginTop: 12,
    color: '#555555',
    fontSize: 15,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 18,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: '#2E7D32',
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyIcon: {
    marginBottom: 12,
    fontSize: 42,
  },
  emptyTitle: {
    color: '#333333',
    fontSize: 18,
    fontWeight: '700',
  },
  emptyMessage: {
    marginTop: 7,
    color: '#6A6A6A',
    fontSize: 14,
    textAlign: 'center',
  },
});
