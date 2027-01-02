import { Feather } from '@expo/vector-icons';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import axios from 'axios';
import Animated, { FadeInDown } from 'react-native-reanimated';
import AdminGlassCard from '../../../components/AdminGlassCard';
import AdminHeader from '../../../components/AdminHeader';
import AdminPressable from '../../../components/AdminPressable';
import DesignCard from '../../../components/DesignCard';
import { Skeleton } from '../../../components/Skeleton';
import {
  deleteDesign,
  getAllDesigns,
  type Design,
} from '../../../services/designService';
import { filterDesigns } from '../../../utils/adminSearch';
import { theme } from '../../../constants/theme';

export default function AdminDesignsScreen() {
  const router = useRouter();
  const [designs, setDesigns] = useState<Design[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const initialLoadCompleteRef = useRef(false);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [focusCycle, setFocusCycle] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const filteredDesigns = useMemo(
    () => filterDesigns(designs, searchQuery),
    [designs, searchQuery]
  );

  const loadDesigns = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else if (!initialLoadCompleteRef.current) {
      setIsLoading(true);
    }
    setError('');

    try {
      setDesigns(await getAllDesigns());
      initialLoadCompleteRef.current = true;
    } catch (requestError) {
      const message = axios.isAxiosError<{ message?: string }>(requestError)
        ? requestError.response?.data?.message
        : undefined;
      setError(message || 'Unable to load designs. Please try again.');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setFocusCycle((cycle) => cycle + 1);
      void loadDesigns();
    }, [loadDesigns])
  );

  const openCreate = () => router.push('/(admin)/designs/create');
  const openEdit = (id: string) =>
    router.push(`/(admin)/designs/${encodeURIComponent(id)}/edit`);

  const confirmDelete = (design: Design) => {
    Alert.alert(
      'Delete design',
      `Are you sure you want to delete "${design.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => void performDelete(design),
        },
      ]
    );
  };

  const performDelete = async (design: Design) => {
    setDeletingId(design._id);
    try {
      await deleteDesign(design._id);
      await loadDesigns(true);
    } catch (requestError) {
      const message = axios.isAxiosError<{ message?: string }>(requestError)
        ? requestError.response?.data?.message
        : undefined;
      Alert.alert(
        'Delete failed',
        message || 'Unable to delete this design. Please try again.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const renderDesign = ({ item, index }: { item: Design; index: number }) => (
    <Animated.View
      key={`${item._id}-${focusCycle}`}
      entering={FadeInDown.delay(Math.min(index, 10) * 50).duration(230)}
    >
      <View style={styles.designItem}>
        <DesignCard
          design={item}
          onPress={() => openEdit(item._id)}
          glass
          showFavorite={false}
        />
        <View style={styles.actions}>
          <AdminPressable
            accessibilityRole="button"
            onPress={() => openEdit(item._id)}
            style={[styles.actionButton, styles.editButton]}
          >
            <Text style={styles.editText}>Edit</Text>
          </AdminPressable>
          <AdminPressable
            accessibilityRole="button"
            onPress={() => confirmDelete(item)}
            disabled={deletingId === item._id}
            style={[styles.actionButton, styles.deleteButton]}
          >
            {deletingId === item._id ? (
              <ActivityIndicator size="small" color={theme.colors.brandError} />
            ) : (
              <Text style={styles.deleteText}>Delete</Text>
            )}
          </AdminPressable>
        </View>
      </View>
    </Animated.View>
  );

  if (isLoading) {
    return (
      <View style={styles.container}>
        <AdminHeader title="Designs" />
        <View style={styles.skeletonList}>
          {[0, 1, 2, 3].map((item) => (
            <AdminGlassCard
              key={item}
              style={styles.skeletonCard}
              contentStyle={styles.skeletonContent}
            >
              <Skeleton width={84} height={84} borderRadius={14} />
              <View style={styles.skeletonInfo}>
                <Skeleton width="72%" height={16} borderRadius={6} />
                <Skeleton width="48%" height={11} borderRadius={6} />
                <Skeleton width="35%" height={11} borderRadius={6} />
              </View>
            </AdminGlassCard>
          ))}
        </View>
      </View>
    );
  }

  if (error && designs.length === 0) {
    return (
      <View style={styles.container}>
        <AdminHeader title="Designs" />
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <AdminPressable
            style={styles.retryButton}
            onPress={() => void loadDesigns()}
          >
            <Text style={styles.retryText}>Try Again</Text>
          </AdminPressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AdminHeader title="Designs" />
      <View style={styles.searchWrap}>
        <AdminGlassCard contentStyle={styles.searchContent}>
          <Feather name="search" size={18} color={theme.colors.stone} />
          <TextInput
            accessibilityLabel="Search designs"
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search title, notes, colors..."
            placeholderTextColor={theme.colors.muted}
            returnKeyType="search"
            style={styles.searchInput}
          />
          {searchQuery ? (
            <AdminPressable
              accessibilityRole="button"
              accessibilityLabel="Clear design search"
              onPress={() => setSearchQuery('')}
              hitSlop={8}
              style={styles.clearSearchButton}
            >
              <Feather name="x" size={17} color={theme.colors.stone} />
            </AdminPressable>
          ) : null}
        </AdminGlassCard>
      </View>
      <FlatList
        data={filteredDesigns}
        keyExtractor={(item) => item._id}
        renderItem={renderDesign}
        extraData={focusCycle}
        contentContainerStyle={[
          styles.listContent,
          designs.length === 0 && styles.emptyListContent,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadDesigns(true)}
            tintColor={theme.colors.primary}
          />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.listHeader}>
              <Text style={styles.count}>
                {searchQuery.trim()
                  ? `${filteredDesigns.length} of ${designs.length} designs`
                  : `${designs.length} ${designs.length === 1 ? 'design' : 'designs'}`}
              </Text>
              <AdminPressable
                accessibilityRole="button"
                onPress={openCreate}
                style={styles.addButton}
              >
                <Text style={styles.addButtonText}>+ Add Design</Text>
              </AdminPressable>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            {searchQuery.trim() ? (
              <>
                <Text style={styles.emptyTitle}>No matching designs</Text>
                <Text style={styles.emptyText}>
                  Try another title, note, color, or measurement.
                </Text>
                <AdminPressable
                  onPress={() => setSearchQuery('')}
                  style={styles.clearSearchResult}
                >
                  <Text style={styles.clearSearchText}>Clear search</Text>
                </AdminPressable>
              </>
            ) : (
              <>
                <Text style={styles.emptyIcon}>🧵</Text>
                <Text style={styles.emptyTitle}>No designs yet</Text>
                <Text style={styles.emptyText}>
                  Add your first embroidery design to get started.
                </Text>
              </>
            )}
          </View>
        }
        ListFooterComponent={
          error ? <Text style={styles.inlineError}>{error}</Text> : undefined
        }
      />
      <AdminPressable
        accessibilityRole="button"
        accessibilityLabel="Add design"
        onPress={openCreate}
        style={styles.fab}
      >
        <Text style={styles.fabText}>+</Text>
      </AdminPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  searchWrap: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.xs,
    backgroundColor: 'rgba(255, 245, 248, 0.42)',
  },
  searchContent: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 0,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: theme.colors.ink,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
  },
  clearSearchButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
  },
  listContent: {
    padding: theme.spacing.md,
    paddingBottom: 92,
  },
  emptyListContent: {
    flexGrow: 1,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
  },
  count: {
    marginTop: 3,
    color: theme.colors.steel,
    fontSize: theme.fontSizes.caption,
  },
  addButton: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  addButtonText: {
    color: theme.colors.onPrimary,
    fontSize: theme.fontSizes.caption,
    fontWeight: '700',
  },
  designItem: {
    marginBottom: 8,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 9,
    marginTop: -5,
    marginBottom: 7,
    paddingHorizontal: 8,
  },
  actionButton: {
    minWidth: 76,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderRadius: theme.radius.md,
  },
  editButton: {
    backgroundColor: theme.colors.surface,
  },
  editText: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  deleteButton: {
    backgroundColor: theme.colors.surface,
  },
  deleteText: {
    color: theme.colors.brandError,
    fontSize: 13,
    fontWeight: '700',
  },
  fab: {
    position: 'absolute',
    right: 22,
    bottom: 24,
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 29,
    backgroundColor: theme.colors.primary,
    elevation: 5,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  fabText: {
    marginTop: -3,
    color: theme.colors.onPrimary,
    fontSize: 36,
    lineHeight: 40,
  },
  skeletonList: {
    flex: 1,
    padding: theme.spacing.md,
  },
  skeletonCard: {
    marginBottom: theme.spacing.sm,
  },
  skeletonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  skeletonInfo: {
    flex: 1,
    gap: 8,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'transparent',
  },
  errorText: {
    color: theme.colors.brandError,
    fontSize: 15,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: theme.colors.primary,
  },
  retryText: {
    color: theme.colors.onPrimary,
    fontWeight: '700',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  emptyIcon: {
    fontSize: 42,
  },
  emptyTitle: {
    marginTop: 10,
    color: theme.colors.ink,
    fontSize: 18,
    fontWeight: '700',
  },
  emptyText: {
    marginTop: 7,
    color: theme.colors.steel,
    fontSize: 14,
    textAlign: 'center',
  },
  clearSearchResult: {
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
  },
  clearSearchText: {
    color: theme.colors.primary,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.caption,
  },
  inlineError: {
    paddingVertical: 10,
    color: theme.colors.brandError,
    textAlign: 'center',
  },
});
