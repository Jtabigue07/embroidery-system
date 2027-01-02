import { GestureHandlerRootView } from 'react-native-gesture-handler';

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/inter';
import { GeistMono_400Regular } from '@expo-google-fonts/geist-mono';
import { useCallback, useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
} from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import ParticleRaysBackground, {
  type ParticleRaysBackgroundHandle,
} from '../components/ParticleRaysBackground';

function RootNavigator() {
  const { user, isLoading } = useAuth();
  const { colors, isDark } = useTheme();
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    GeistMono_400Regular,
  });
  const router = useRouter();
  const segments = useSegments();
  const currentSegment = segments[0];
  const isPublicRoute =
    currentSegment === undefined ||
    currentSegment === 'index' ||
    currentSegment === 'login' ||
    currentSegment === 'guest-catalog';

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      if (!isPublicRoute) {
        router.replace('/');
      }
      return;
    }

    if (user.role === 'admin' && currentSegment !== '(admin)') {
      router.replace('/(admin)');
    } else if (user.role === 'user' && currentSegment !== '(user)') {
      router.replace('/(user)/catalog');
    }
  }, [currentSegment, isLoading, isPublicRoute, router, user]);

  if (fontError) {
    throw fontError;
  }

  if (isLoading || !fontsLoaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: 'transparent' },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="guest-catalog" />
        <Stack.Screen name="(user)" />
        <Stack.Screen name="(admin)" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const particleRaysRef = useRef<ParticleRaysBackgroundHandle>(null);
  const { width, height } = useWindowDimensions();
  const handleTouchStart = useCallback(
    (event: GestureResponderEvent) => {
      if (width <= 0 || height <= 0) return;
      particleRaysRef.current?.interactAt(
        event.nativeEvent.pageX / width,
        event.nativeEvent.pageY / height
      );
    },
    [height, width]
  );

  return (
    <GestureHandlerRootView style={styles.gestureRoot}>
      <View style={styles.appRoot} onTouchStart={handleTouchStart}>
        <ParticleRaysBackground ref={particleRaysRef} />
        <View style={styles.navigatorHost}>
          <ThemeProvider>
            <AuthProvider>
              <RootNavigator />
            </AuthProvider>
          </ThemeProvider>
        </View>
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  gestureRoot: {
    flex: 1,
  },
  appRoot: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  navigatorHost: {
    flex: 1,
    zIndex: 2,
    backgroundColor: 'transparent',
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
});
