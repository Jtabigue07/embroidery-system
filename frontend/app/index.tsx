import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  Image,
  ImageBackground,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../constants/theme';

const AUTH = {
  buttonGradient: ['#F5A3B8', '#B79CE8'] as const,
  card: 'rgba(255, 255, 255, 0.85)',
  cardBorder: 'rgba(255, 255, 255, 0.65)',
  heading: '#1A1A1A',
  subtitle: '#777777',
  guestText: '#555555',
  fallbackBg: '#F3EADF',
};

let BG_IMAGE: number | undefined;
try {
  BG_IMAGE = require('../assets/embroidery-bg.webp');
} catch {
  BG_IMAGE = undefined;
}

let LOGO_IMAGE: number | undefined;
try {
  LOGO_IMAGE = require('../assets/logo.webp');
} catch {
  LOGO_IMAGE = undefined;
}

export default function LandingScreen() {
  const router = useRouter();

  return (
    <View style={styles.root}>
      {BG_IMAGE ? (
        <ImageBackground
          source={BG_IMAGE}
          resizeMode="cover"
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
            style={StyleSheet.absoluteFill}
          />
          <View pointerEvents="none" style={styles.fallbackBlobTop} />
          <View pointerEvents="none" style={styles.fallbackBlobBottom} />
        </>
      )}

      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.mainContent}>
          <View style={styles.card}>
            {/* Logo */}
            <View style={styles.logoWrap}>
              {LOGO_IMAGE ? (
                <Image
                  source={LOGO_IMAGE}
                  style={styles.logo}
                  resizeMode="contain"
                />
              ) : (
                <View style={styles.logoFallback}>
                  <Text style={styles.logoFallbackText}>RJC</Text>
                </View>
              )}
            </View>

            {/* System name */}
            <Text style={styles.brandTitle}>RJC Embroidery Services</Text>
            <Text style={styles.subtitle}>
              Embroidery Catalog &amp; Stitch Viewer
            </Text>

            {/* Primary action */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Login"
              onPress={() => router.push('/login')}
              style={({ pressed }) => [
                styles.primaryWrap,
                pressed && styles.pressed,
              ]}
            >
              <LinearGradient
                colors={AUTH.buttonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>Login</Text>
              </LinearGradient>
            </Pressable>

            {/* Registration is not enabled in the backend yet.
                When you add /register + signUp in AuthContext, uncomment:

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Create account"
              onPress={() => router.push('/register')}
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
            >
              <Text style={styles.secondaryButtonText}>Create Account</Text>
            </Pressable>
            */}
          </View>
        </View>

        {/* Guest link — preserves existing behavior */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Browse designs as a guest"
          onPress={() => router.push('/guest-catalog')}
          style={({ pressed }) => [
            styles.bottomContainer,
            pressed && styles.pressed,
          ]}
        >
          <Feather name="eye" size={14} color={AUTH.guestText} />
          <Text style={styles.guestText}>Browse designs as a guest</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: AUTH.fallbackBg,
  },
  bgVeil: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(255, 250, 245, 0.18)',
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

  safeArea: { flex: 1 },
  mainContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },

  card: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
    borderRadius: 32,
    backgroundColor: AUTH.card,
    borderWidth: 1,
    borderColor: AUTH.cardBorder,
    shadowColor: '#5B4B73',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.16,
    shadowRadius: 28,
    elevation: 10,
  },

  logoWrap: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    shadowColor: '#C98FB5',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 6,
    overflow: 'hidden',
  },
  logo: {
    width: 132,
    height: 132,
  },
  logoFallback: {
    width: 132,
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 240, 245, 0.9)',
    borderRadius: 28,
  },
  logoFallbackText: {
    color: theme.colors.primary,
    fontFamily: theme.fonts.extraBold,
    fontSize: 36,
    letterSpacing: 1,
  },

  brandTitle: {
    fontFamily: theme.fonts.extraBold,
    fontSize: 26,
    color: AUTH.heading,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    lineHeight: 20,
    color: AUTH.subtitle,
    textAlign: 'center',
    marginBottom: 26,
  },

  primaryWrap: {
    width: '100%',
    borderRadius: theme.radius.full,
    overflow: 'hidden',
    shadowColor: '#C98FB5',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.32,
    shadowRadius: 18,
    elevation: 8,
  },
  primaryButton: {
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.body,
  },

  // Kept for the (currently commented) Create Account button
  secondaryButton: {
    width: '100%',
    height: 52,
    marginTop: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  secondaryButtonText: {
    color: AUTH.heading,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.bodySmall,
  },

  pressed: { opacity: 0.8 },

  bottomContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingBottom: theme.spacing.xxxl,
  },
  guestText: {
    color: AUTH.guestText,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.caption,
    textDecorationLine: 'underline',
  },
});