import { isAxiosError } from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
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
      <LinearGradient
        colors={[theme.colors.surfaceSoft, theme.colors.canvas]}
        style={StyleSheet.absoluteFill}
      />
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
            onPress={() => router.push('/login')}
            style={({ pressed }) => [
              styles.loginButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.loginButtonText}>Login</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  safeArea: {
    flex: 1,
  },
  gridContent: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: 120,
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
    borderColor: theme.colors.primarySoft,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.canvas,
    shadowColor: theme.colors.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  imageContainer: {
    flex: 1,
    aspectRatio: 1,
    margin: 4,
    borderRadius: 12,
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
  banner: {
    position: 'absolute',
    right: theme.spacing.md,
    bottom: theme.spacing.sm,
    left: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.canvas,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    shadowColor: theme.colors.ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 5,
  },
  bannerText: {
    flex: 1,
    color: theme.colors.ink,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.caption,
  },
  loginButton: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  loginButtonText: {
    color: theme.colors.onPrimary,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.bodySmall,
  },
});
