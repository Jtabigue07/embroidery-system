import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import axios from 'axios';
import { useFocusEffect, useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import AdminGlassCard from '../../../components/AdminGlassCard';
import AdminHeader from '../../../components/AdminHeader';
import AdminPressable from '../../../components/AdminPressable';
import ChangeRoleModal from '../../../components/ChangeRoleModal';
import ResetPasswordModal from '../../../components/ResetPasswordModal';
import { useAuth } from '../../../context/AuthContext';
import {
  deleteUser,
  getUsers,
  updateUserStatus,
  type ManagedUser,
} from '../../../services/userService';
import { theme } from '../../../constants/theme';
import { Skeleton } from '../../../components/Skeleton';

const getErrorMessage = (error: unknown) =>
  axios.isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message
    : undefined;

export default function AdminUsersScreen() {
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const initialLoadCompleteRef = useRef(false);
  const [error, setError] = useState('');
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [passwordUser, setPasswordUser] = useState<ManagedUser | null>(null);
  const [roleUser, setRoleUser] = useState<ManagedUser | null>(null);
  const [focusCycle, setFocusCycle] = useState(0);

  const loadUsers = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else if (!initialLoadCompleteRef.current) {
      setIsLoading(true);
    }
    setError('');

    try {
      setUsers(await getUsers());
      initialLoadCompleteRef.current = true;
    } catch (requestError) {
      setError(
        getErrorMessage(requestError) || 'Unable to load users. Please try again.'
      );
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setFocusCycle((cycle) => cycle + 1);
      void loadUsers();
    }, [loadUsers])
  );

  const changeStatus = (target: ManagedUser) => {
    const nextIsActive = !target.isActive;
    Alert.alert(
      `${nextIsActive ? 'Activate' : 'Deactivate'} user`,
      `Are you sure you want to ${nextIsActive ? 'activate' : 'deactivate'} ${target.email}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: nextIsActive ? 'Activate' : 'Deactivate',
          style: nextIsActive ? 'default' : 'destructive',
          onPress: () => void saveStatus(target, nextIsActive),
        },
      ]
    );
  };

  const saveStatus = async (target: ManagedUser, isActive: boolean) => {
    setBusyUserId(target._id);
    try {
      await updateUserStatus(target._id, isActive);
      await loadUsers(true);
    } catch (requestError) {
      Alert.alert(
        'Unable to update status',
        getErrorMessage(requestError) || 'Please try again.'
      );
    } finally {
      setBusyUserId(null);
    }
  };

  const confirmDelete = (target: ManagedUser) => {
    Alert.alert(
      'Delete user',
      `Permanently delete ${target.email}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => void performDelete(target),
        },
      ]
    );
  };

  const performDelete = async (target: ManagedUser) => {
    setBusyUserId(target._id);
    try {
      await deleteUser(target._id);
      await loadUsers(true);
      Alert.alert('User deleted', `${target.email} was removed.`);
    } catch (requestError) {
      Alert.alert(
        'Unable to delete user',
        getErrorMessage(requestError) || 'Please try again.'
      );
    } finally {
      setBusyUserId(null);
    }
  };

  const renderUser = ({
    item,
    index,
  }: {
    item: ManagedUser;
    index: number;
  }) => {
    const isCurrentUser = item._id === currentUser?._id;
    const isBusy = busyUserId === item._id;

    return (
      <Animated.View
        key={`${item._id}-${focusCycle}`}
        entering={FadeInDown.delay(Math.min(index, 10) * 50).duration(230)}
      >
        <AdminGlassCard
          style={styles.userCard}
          contentStyle={styles.userCardContent}
        >
        <View style={styles.userHeader}>
          <View style={styles.userDetails}>
            <Text style={styles.email} numberOfLines={2}>
              {item.email}
            </Text>
            <View style={styles.badges}>
              <View
                style={[
                  styles.badge,
                  item.role === 'admin' ? styles.adminBadge : styles.userBadge,
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    item.role === 'admin'
                      ? styles.adminBadgeText
                      : styles.userBadgeText,
                  ]}
                >
                  {item.role}
                </Text>
              </View>
              <View
                style={[
                  styles.badge,
                  item.isActive ? styles.activeBadge : styles.inactiveBadge,
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    item.isActive
                      ? styles.activeBadgeText
                      : styles.inactiveBadgeText,
                  ]}
                >
                  {item.isActive ? 'Active' : 'Inactive'}
                </Text>
              </View>
              {isCurrentUser ? (
                <View style={[styles.badge, styles.youBadge]}>
                  <Text style={[styles.badgeText, styles.youBadgeText]}>
                    You
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
          {isBusy ? (
            <ActivityIndicator color={theme.colors.primary} />
          ) : null}
        </View>

        {!isCurrentUser ? (
          <View style={styles.actions}>
            <AdminPressable
              onPress={() => changeStatus(item)}
              disabled={isBusy}
              style={[styles.actionButton, styles.statusAction]}
            >
              <Text style={styles.statusActionText}>
                {item.isActive ? 'Deactivate' : 'Activate'}
              </Text>
            </AdminPressable>
            <AdminPressable
              onPress={() => setPasswordUser(item)}
              disabled={isBusy}
              style={[styles.actionButton, styles.neutralAction]}
            >
              <Text style={styles.neutralActionText}>Reset Password</Text>
            </AdminPressable>
            <AdminPressable
              onPress={() => setRoleUser(item)}
              disabled={isBusy}
              style={[styles.actionButton, styles.neutralAction]}
            >
              <Text style={styles.neutralActionText}>Change Role</Text>
            </AdminPressable>
            <AdminPressable
              onPress={() => confirmDelete(item)}
              disabled={isBusy}
              style={[styles.actionButton, styles.deleteAction]}
            >
              <Text style={styles.deleteActionText}>Delete</Text>
            </AdminPressable>
          </View>
        ) : null}
        </AdminGlassCard>
      </Animated.View>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <AdminHeader title="Users" />
        <View style={styles.skeletonList}>
          {[0, 1, 2, 3].map((item) => (
            <AdminGlassCard
              key={item}
              style={styles.userCard}
              contentStyle={styles.userCardContent}
            >
              <Skeleton width="68%" height={16} borderRadius={6} />
              <View style={styles.skeletonBadges}>
                <Skeleton width={54} height={24} borderRadius={12} />
                <Skeleton width={58} height={24} borderRadius={12} />
              </View>
              <View style={styles.skeletonActions}>
                {[0, 1, 2, 3].map((action) => (
                  <Skeleton
                    key={action}
                    width={88}
                    height={35}
                    borderRadius={theme.radius.full}
                  />
                ))}
              </View>
            </AdminGlassCard>
          ))}
        </View>
      </View>
    );
  }

  if (error && users.length === 0) {
    return (
      <View style={styles.container}>
        <AdminHeader title="Users" />
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <AdminPressable
            onPress={() => void loadUsers()}
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>Try Again</Text>
          </AdminPressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AdminHeader title="Users" />
      <FlatList
        data={users}
        keyExtractor={(item) => item._id}
        renderItem={renderUser}
        extraData={focusCycle}
        contentContainerStyle={[
          styles.listContent,
          users.length === 0 && styles.emptyListContent,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadUsers(true)}
            tintColor={theme.colors.primary}
          />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.listHeader}>
              <Text style={styles.count}>
                {users.length} {users.length === 1 ? 'account' : 'accounts'}
              </Text>
              <AdminPressable
                accessibilityRole="button"
                onPress={() => router.push('/(admin)/users/create')}
                style={styles.addButton}
              >
                <Text style={styles.addButtonText}>+ Add User</Text>
              </AdminPressable>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No users found</Text>
            <Text style={styles.emptyText}>
              Create an account to add a user to the system.
            </Text>
          </View>
        }
        ListFooterComponent={
          error ? <Text style={styles.inlineError}>{error}</Text> : undefined
        }
      />

      {passwordUser ? (
        <ResetPasswordModal
          visible
          userId={passwordUser._id}
          onClose={() => setPasswordUser(null)}
          onSuccess={() => void loadUsers(true)}
        />
      ) : null}
      {roleUser ? (
        <ChangeRoleModal
          visible
          userId={roleUser._id}
          currentRole={roleUser.role}
          onClose={() => setRoleUser(null)}
          onSuccess={() => void loadUsers(true)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  listContent: {
    padding: theme.spacing.md,
    paddingBottom: 28,
  },
  emptyListContent: {
    flexGrow: 1,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 17,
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
  userCard: {
    marginBottom: 12,
  },
  userCardContent: {
    padding: theme.spacing.md,
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  userDetails: {
    flex: 1,
    paddingRight: 8,
  },
  email: {
    color: theme.colors.ink,
    fontSize: theme.fontSizes.bodySmall,
    fontWeight: '700',
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 10,
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  adminBadge: {
    backgroundColor: theme.colors.surface,
  },
  adminBadgeText: {
    color: theme.colors.primary,
  },
  userBadge: {
    backgroundColor: theme.colors.surface,
  },
  userBadgeText: {
    color: theme.colors.slate,
  },
  activeBadge: {
    backgroundColor: theme.colors.surface,
  },
  activeBadgeText: {
    color: theme.colors.primary,
  },
  inactiveBadge: {
    backgroundColor: theme.colors.surface,
  },
  inactiveBadgeText: {
    color: theme.colors.brandError,
  },
  youBadge: {
    backgroundColor: theme.colors.primarySoft,
  },
  youBadgeText: {
    color: theme.colors.primary,
    textTransform: 'none',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.hairline,
  },
  actionButton: {
    minHeight: 35,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRadius: theme.radius.full,
  },
  statusAction: {
    backgroundColor: theme.colors.surface,
  },
  statusActionText: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  neutralAction: {
    backgroundColor: theme.colors.surface,
  },
  neutralActionText: {
    color: theme.colors.charcoal,
    fontSize: 12,
    fontWeight: '600',
  },
  deleteAction: {
    backgroundColor: theme.colors.surface,
  },
  deleteActionText: {
    color: theme.colors.brandError,
    fontSize: 12,
    fontWeight: '700',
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
    backgroundColor: 'transparent',
  },
  skeletonBadges: {
    flexDirection: 'row',
    gap: 7,
    marginTop: 10,
  },
  skeletonActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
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
  emptyTitle: {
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
