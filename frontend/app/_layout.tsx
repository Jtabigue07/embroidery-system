import 'react-native-gesture-handler';

import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '../context/AuthContext';

function RootNavigator() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const segments = useSegments();
  const currentGroup = segments[0];
  const inAuthGroup = currentGroup === 'login' || currentGroup === 'register';

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      if (!inAuthGroup) {
        router.replace('/login');
      }
      return;
    }

    if (user.role === 'admin' && currentGroup !== '(admin)') {
      router.replace('/(admin)/dashboard');
    } else if (user.role === 'user' && currentGroup !== '(user)') {
      router.replace('/(user)/catalog');
    }
  }, [currentGroup, inAuthGroup, isLoading, router, user]);

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#2E7D32" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="(user)" />
        <Stack.Screen name="(admin)" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
});
