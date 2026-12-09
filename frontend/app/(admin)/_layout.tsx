import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import {
  Drawer,
  DrawerContentScrollView,
  DrawerItem,
  DrawerItemList,
  type DrawerContentComponentProps,
} from 'expo-router/drawer';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';

function AdminDrawerContent(props: DrawerContentComponentProps) {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    try {
      await signOut();
      router.replace('/login');
    } catch (error) {
      Alert.alert(
        'Unable to log out',
        error instanceof Error ? error.message : 'Please try again.'
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={styles.drawerContent}
    >
      <View style={styles.account}>
        <Text style={styles.accountLabel}>Signed in as</Text>
        <Text style={styles.accountEmail} numberOfLines={1}>
          {user?.email || 'Admin'}
        </Text>
      </View>
      <DrawerItemList {...props} />
      <View style={styles.logout}>
        <DrawerItem
          label={isLoggingOut ? 'Logging out...' : 'Logout'}
          onPress={() => void handleLogout()}
          labelStyle={styles.logoutLabel}
          style={styles.logoutItem}
        />
      </View>
    </DrawerContentScrollView>
  );
}

export default function AdminLayout() {
  return (
    <Drawer
      drawerContent={(props) => <AdminDrawerContent {...props} />}
      screenOptions={{
        headerTintColor: '#2E7D32',
        drawerActiveTintColor: '#2E7D32',
      }}
    >
      <Drawer.Screen name="dashboard" options={{ title: 'Dashboard' }} />
      <Drawer.Screen name="designs/index" options={{ title: 'Designs' }} />
      <Drawer.Screen name="users/index" options={{ title: 'Users' }} />
      <Drawer.Screen
        name="designs/create"
        options={{
          title: 'Create Design',
          drawerItemStyle: { display: 'none' },
        }}
      />
      <Drawer.Screen
        name="designs/[id]/edit"
        options={{
          title: 'Edit Design',
          drawerItemStyle: { display: 'none' },
        }}
      />
      <Drawer.Screen
        name="users/create"
        options={{
          title: 'Create User',
          drawerItemStyle: { display: 'none' },
        }}
      />
    </Drawer>
  );
}

const styles = StyleSheet.create({
  drawerContent: {
    flexGrow: 1,
  },
  account: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#F1F8F1',
  },
  accountLabel: {
    color: '#666666',
    fontSize: 12,
  },
  accountEmail: {
    marginTop: 4,
    color: '#222222',
    fontSize: 14,
    fontWeight: '700',
  },
  logout: {
    marginTop: 'auto',
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E5E5',
  },
  logoutItem: {
    borderRadius: 8,
    backgroundColor: '#FCE8E6',
  },
  logoutLabel: {
    color: '#B3261E',
    fontWeight: '700',
  },
});
