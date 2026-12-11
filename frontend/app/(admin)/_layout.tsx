import { Drawer } from 'expo-router/drawer';
import AdminDrawer from '../../components/AdminDrawer';
import { theme } from '../../constants/theme';

export default function AdminLayout() {
  return (
    <Drawer
      drawerContent={(props) => <AdminDrawer {...props} />}
      screenOptions={{
        headerShown: false,
        drawerActiveTintColor: theme.colors.primary,
        drawerActiveBackgroundColor: theme.colors.surface,
        drawerInactiveTintColor: theme.colors.steel,
        drawerStyle: {
          width: 292,
          backgroundColor: theme.colors.canvas,
        },
        sceneStyle: {
          backgroundColor: theme.colors.canvas,
        },
      }}
    >
      <Drawer.Screen name="index" options={{ title: 'Dashboard' }} />
      <Drawer.Screen name="designs/index" options={{ title: 'Designs' }} />
      <Drawer.Screen name="users/index" options={{ title: 'Users' }} />

      <Drawer.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          drawerItemStyle: { display: 'none' },
        }}
      />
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
