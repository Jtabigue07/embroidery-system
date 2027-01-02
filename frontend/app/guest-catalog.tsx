import { isAxiosError } from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  ImageBackground,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../constants/theme';
import {
  getGuestDesigns,
  type GuestDesign,
} from '../services/designService';

const AUTH = {
  buttonGradient: ['#F5A3B8', '#B79CE8'] as const,
  card: 'rgba(255, 255, 255, 0.85)',
  cardBorder: 'rgba(255, 255, 255, 0.65)',
  heading: '#1A1A1A',
  subtitle: '#777777',
  fallbackBg: '#F3EADF',
};

let BG_IMAGE: number | undefined;
try {
  BG_IMAGE = require('../assets/embroidery-bg.webp');
} catch {
  BG_IMAGE = undefined;
}

const getErrorMessage = (error: unknown) =>
  isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message ||
      'Unable to load designs. Check your connection and try again.'
    : error instanceof Error
      ? error.message
      : 'Unable to load designs. Please try again.';

export default function GuestCatalogScreen() {
  const router = useRouter();
  const { width: viewportWidth } = useWindowDimensions();
  const tileWidth = Math.floor(
    (viewportWidth - theme.spacing.md * 2 - theme.spacing.xs) / 2
  );
  const [designs, setDesigns] = useState<GuestDesign[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const requestId = useRef(0);

  const loadDesigns = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setIsLoading(true);
    setErrorMessage('');

    try {
      const results = await getGuestDesigns();
      if (requestId.current === currentRequestId) {
        setDesigns(results);
      }
    } catch (error) {
      if (requestId.current === currentRequestId) {
        setErrorMessage(getErrorMessage(error));
      }
    } finally {
      if (requestId.current === currentRequestId) {
        setIsLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadDesigns();
      return () => {
        requestId.current += 1;
      };
    }, [loadDesigns])
  );

  const showSignInAlert = () => {
    Alert.alert('Please sign in to view design details.');
  };

  const renderDesign = ({ item }: { item: GuestDesign }) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Embroidery design preview"
      onPress={showSignInAlert}
      style={({ pressed }) => [
        styles.imageItem,
        { width: tileWidth, height: tileWidth },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.imageContainer}>
        {item.imageUrl ? (
          <Image
            source={{ uri: item.imageUrl }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : null}
      </View>
    </Pressable>
  );

  return (
    <View style={styles.root}>
      {BG_IMAGE ? (
        <ImageBackground
          source={BG_IMAGE}
          resizeMode="cover"
          imageStyle={styles.backgroundImage}
          style={StyleSheet.absoluteFill}
        >
          <View style={styles.bgVeil} />
        </ImageBackground>
      ) : (
        <>
          <LinearGradient
            colors={['#F7EFE5', '#F3E6DD', '#F2E3EA']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFill, { opacity: 0.22 }]}
          />
          <View pointerEvents="none" style={styles.fallbackBlobTop} />
          <View pointerEvents="none" style={styles.fallbackBlobBottom} />
        </>
      )}

      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        {isLoading ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : errorMessage ? (
          <View style={styles.stateContainer}>
            <Text style={styles.stateText}>{errorMessage}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void loadDesigns()}
              style={({ pressed }) => [
                styles.retryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={designs}
            keyExtractor={(item) => item._id}
            renderItem={renderDesign}
            numColumns={2}
            columnWrapperStyle={styles.row}
            contentContainerStyle={[
              styles.gridContent,
              designs.length === 0 && styles.emptyGrid,
            ]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <Text style={styles.stateText}>No designs are available yet.</Text>
            }
          />
        )}

        <View style={styles.banner}>
          <Text style={styles.bannerText}>
            Sign in to view details and download PDFs
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Login"
            onPress={() => router.push('/login')}
            style={({ pressed }) => [
              styles.loginButtonWrap,
              pressed && styles.pressed,
            ]}
          >
            <LinearGradient
              colors={AUTH.buttonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.loginButton}
            >
              <Text style={styles.loginButtonText}>Login</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  backgroundImage: { opacity: 0.42 },

  /* ---- Background fallback (only shown when BG_IMAGE is undefined) ---- */
  bgVeil: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(255, 250, 245, 0.35)',
  },
  fallbackBlobTop: {
    position: 'absolute',
    top: -90,
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(245, 163, 184, 0.30)',
  },
  fallbackBlobBottom: {
    position: 'absolute',
    bottom: -110,
    left: -80,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(183, 156, 232, 0.25)',
  },

  safeArea: {
    flex: 1,
    zIndex: 2,
  },
  gridContent: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: 140,
  },
  emptyGrid: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  row: {
    gap: theme.spacing.xs,
  },
  imageItem: {
    marginBottom: theme.spacing.xs,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.canvas,
    shadowColor: '#5B4B73',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 5,
    overflow: 'hidden',
  },
  imageContainer: {
    flex: 1,
    aspectRatio: 1,
    margin: 4,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#F0F0F0',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  pressed: {
    opacity: 0.82,
  },
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
  },
  stateText: {
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  retryText: {
    color: theme.colors.onPrimary,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.bodySmall,
  },

  /* ---- Glass banner (matches Landing card) ---- */
  banner: {
    position: 'absolute',
    right: theme.spacing.md,
    bottom: theme.spacing.sm,
    left: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: 24,
    backgroundColor: AUTH.card,
    borderWidth: 1,
    borderColor: AUTH.cardBorder,
    shadowColor: '#5B4B73',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.16,
    shadowRadius: 28,
    elevation: 10,
  },
  bannerText: {
    flex: 1,
    color: AUTH.heading,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.caption,
  },
  loginButtonWrap: {
    borderRadius: theme.radius.full,
    overflow: 'hidden',
    shadowColor: '#C98FB5',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 6,
  },
  loginButton: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.bodySmall,
  },
});