import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import axios from 'axios';
import AdminHeader from '../../../components/AdminHeader';
import DesignCard from '../../../components/DesignCard';
import { SkeletonCard } from '../../../components/Skeleton';
import {
  deleteDesign,
  getAllDesigns,
  type Design,
} from '../../../services/designService';
import { theme } from '../../../constants/theme';

export default function AdminDesignsScreen() {
  const router = useRouter();
  const [designs, setDesigns] = useState<Design[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadDesigns = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');

    try {
      setDesigns(await getAllDesigns());
    } catch (requestError) {
      const message = axios.isAxiosError<{ message?: string }>(requestError)
        ? requestError.response?.data?.message
        : undefined;
      setError(message || 'Unable to load designs. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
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

  const renderDesign = ({ item }: { item: Design }) => (
    <View style={styles.designItem}>
      <DesignCard design={item} onPress={() => openEdit(item._id)} />
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => openEdit(item._id)}
          style={({ pressed }) => [
            styles.actionButton,
            styles.editButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.editText}>Edit</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => confirmDelete(item)}
          disabled={deletingId === item._id}
          style={({ pressed }) => [
            styles.actionButton,
            styles.deleteButton,
            pressed && styles.pressed,
          ]}
        >
          {deletingId === item._id ? (
            <ActivityIndicator size="small" color={theme.colors.brandError} />
          ) : (
            <Text style={styles.deleteText}>Delete</Text>
          )}
        </Pressable>
      </View>
    </View>
  );

  if (loading && designs.length === 0) {
    return (
      <View style={styles.container}>
        <AdminHeader title="Designs" />
        <View style={styles.skeletonList}>
          {[0, 1, 2].map((item) => (
            <SkeletonCard key={item} />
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
          <Pressable style={styles.retryButton} onPress={() => void loadDesigns()}>
            <Text style={styles.retryText}>Try Again</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AdminHeader title="Designs" />
      <FlatList
        data={designs}
        keyExtractor={(item) => item._id}
        renderItem={renderDesign}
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
          <View style={styles.listHeader}>
            <Text style={styles.count}>
              {designs.length} {designs.length === 1 ? 'design' : 'designs'}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={openCreate}
              style={({ pressed }) => [
                styles.addButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.addButtonText}>+ Add Design</Text>
            </Pressable>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🧵</Text>
            <Text style={styles.emptyTitle}>No designs yet</Text>
            <Text style={styles.emptyText}>
              Add your first embroidery design to get started.
            </Text>
          </View>
        }
        ListFooterComponent={
          error ? <Text style={styles.inlineError}>{error}</Text> : undefined
        }
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add design"
        onPress={openCreate}
        style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surfaceSoft,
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
  pressed: {
    opacity: 0.75,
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: theme.colors.surfaceSoft,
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
  inlineError: {
    paddingVertical: 10,
    color: theme.colors.brandError,
    textAlign: 'center',
  },
});
