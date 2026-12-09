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
import axios from 'axios';
import { useFocusEffect, useRouter } from 'expo-router';
import ChangeRoleModal from '../../../components/ChangeRoleModal';
import ResetPasswordModal from '../../../components/ResetPasswordModal';
import { useAuth } from '../../../context/AuthContext';
import {
  deleteUser,
  getUsers,
  updateUserStatus,
  type ManagedUser,
} from '../../../services/userService';

const getErrorMessage = (error: unknown) =>
  axios.isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message
    : undefined;

export default function AdminUsersScreen() {
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [passwordUser, setPasswordUser] = useState<ManagedUser | null>(null);
  const [roleUser, setRoleUser] = useState<ManagedUser | null>(null);

  const loadUsers = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');

    try {
      setUsers(await getUsers());
    } catch (requestError) {
      setError(
        getErrorMessage(requestError) || 'Unable to load users. Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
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

  const renderUser = ({ item }: { item: ManagedUser }) => {
    const isCurrentUser = item._id === currentUser?._id;
    const isBusy = busyUserId === item._id;

    return (
      <View style={styles.userCard}>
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
            <ActivityIndicator color="#2E7D32" />
          ) : null}
        </View>

        {!isCurrentUser ? (
          <View style={styles.actions}>
            <Pressable
              onPress={() => changeStatus(item)}
              disabled={isBusy}
              style={[styles.actionButton, styles.statusAction]}
            >
              <Text style={styles.statusActionText}>
                {item.isActive ? 'Deactivate' : 'Activate'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setPasswordUser(item)}
              disabled={isBusy}
              style={[styles.actionButton, styles.neutralAction]}
            >
              <Text style={styles.neutralActionText}>Reset Password</Text>
            </Pressable>
            <Pressable
              onPress={() => setRoleUser(item)}
              disabled={isBusy}
              style={[styles.actionButton, styles.neutralAction]}
            >
              <Text style={styles.neutralActionText}>Change Role</Text>
            </Pressable>
            <Pressable
              onPress={() => confirmDelete(item)}
              disabled={isBusy}
              style={[styles.actionButton, styles.deleteAction]}
            >
              <Text style={styles.deleteActionText}>Delete</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    );
  };

  if (loading && users.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text style={styles.stateText}>Loading users...</Text>
      </View>
    );
  }

  if (error && users.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable
          onPress={() => void loadUsers()}
          style={styles.retryButton}
        >
          <Text style={styles.retryText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={users}
        keyExtractor={(item) => item._id}
        renderItem={renderUser}
        contentContainerStyle={[
          styles.listContent,
          users.length === 0 && styles.emptyListContent,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadUsers(true)}
            tintColor="#2E7D32"
          />
        }
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <View>
              <Text style={styles.title}>Users</Text>
              <Text style={styles.count}>
                {users.length} {users.length === 1 ? 'account' : 'accounts'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/(admin)/users/create')}
              style={({ pressed }) => [
                styles.addButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.addButtonText}>+ Add User</Text>
            </Pressable>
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

      <ResetPasswordModal
        visible={passwordUser !== null}
        userId={passwordUser?._id || ''}
        onClose={() => setPasswordUser(null)}
        onSuccess={() => void loadUsers(true)}
      />
      <ChangeRoleModal
        visible={roleUser !== null}
        userId={roleUser?._id || ''}
        currentRole={roleUser?.role || 'user'}
        onClose={() => setRoleUser(null)}
        onSuccess={() => void loadUsers(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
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
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 17,
  },
  title: {
    color: '#222222',
    fontSize: 25,
    fontWeight: '700',
  },
  count: {
    marginTop: 3,
    color: '#666666',
    fontSize: 13,
  },
  addButton: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 9,
    backgroundColor: '#2E7D32',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  userCard: {
    marginBottom: 12,
    padding: 15,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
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
    color: '#222222',
    fontSize: 15,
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
    backgroundColor: '#E5F2E6',
  },
  adminBadgeText: {
    color: '#2E7D32',
  },
  userBadge: {
    backgroundColor: '#EEEEEE',
  },
  userBadgeText: {
    color: '#555555',
  },
  activeBadge: {
    backgroundColor: '#E5F2E6',
  },
  activeBadgeText: {
    color: '#2E7D32',
  },
  inactiveBadge: {
    backgroundColor: '#FCE8E6',
  },
  inactiveBadgeText: {
    color: '#B3261E',
  },
  youBadge: {
    backgroundColor: '#E8EAF6',
  },
  youBadgeText: {
    color: '#3949AB',
    textTransform: 'none',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E5E5',
  },
  actionButton: {
    minHeight: 35,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  statusAction: {
    backgroundColor: '#E5F2E6',
  },
  statusActionText: {
    color: '#2E7D32',
    fontSize: 12,
    fontWeight: '700',
  },
  neutralAction: {
    backgroundColor: '#F0F0F0',
  },
  neutralActionText: {
    color: '#444444',
    fontSize: 12,
    fontWeight: '600',
  },
  deleteAction: {
    backgroundColor: '#FCE8E6',
  },
  deleteActionText: {
    color: '#B3261E',
    fontSize: 12,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#FFFFFF',
  },
  stateText: {
    marginTop: 12,
    color: '#666666',
  },
  errorText: {
    color: '#B3261E',
    fontSize: 15,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: '#2E7D32',
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  emptyTitle: {
    color: '#222222',
    fontSize: 18,
    fontWeight: '700',
  },
  emptyText: {
    marginTop: 7,
    color: '#666666',
    fontSize: 14,
    textAlign: 'center',
  },
  inlineError: {
    paddingVertical: 10,
    color: '#B3261E',
    textAlign: 'center',
  },
});
