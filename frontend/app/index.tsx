import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../constants/theme';

export default function LandingScreen() {
  const router = useRouter();

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[theme.colors.surfaceSoft, theme.colors.canvas]}
        style={StyleSheet.absoluteFill}
      />

      <View pointerEvents="none" style={styles.dashedCircle} />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.mainContent}>
          <View style={styles.logoContainer}>
            <MaterialCommunityIcons
              name="needle"
              size={40}
              color={theme.colors.primary}
            />
          </View>

          <View style={styles.textSection}>
            <Text style={styles.welcomeText}>Welcome to</Text>
            <Text style={styles.brandTitle}>EmbroideryPro</Text>
            <Text style={styles.subtitle}>
              Your catalog of embroidery designs
            </Text>
          </View>

          <View style={styles.buttonsContainer}>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.loginButton,
                pressed && styles.buttonPressed,
              ]}
              onPress={() => router.push('/login')}
            >
              <Text style={styles.loginButtonText}>Login</Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Browse designs as a guest"
          onPress={() => router.push('/guest-catalog')}
          style={({ pressed }) => [
            styles.bottomContainer,
            pressed && styles.buttonPressed,
          ]}
        >
          <Text style={styles.guestText}>Browse designs as a guest</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
  },
  dashedCircle: {
    position: 'absolute',
    width: 340,
    height: 340,
    bottom: -140,
    right: -110,
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: theme.colors.primarySoft,
    borderRadius: theme.radius.full,
  },
  safeArea: {
    flex: 1,
  },
  mainContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    width: 88,
    height: 88,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.xxl,
    shadowColor: theme.colors.ink,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 5,
  },
  textSection: {
    alignItems: 'center',
    paddingHorizontal: 32,
    marginBottom: theme.spacing.xxxl,
  },
  welcomeText: {
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.subtitle,
    fontWeight: '400',
    color: theme.colors.stone,
    textAlign: 'center',
    marginBottom: 4,
  },
  brandTitle: {
    fontFamily: theme.fonts.extraBold,
    fontSize: theme.fontSizes.heading3,
    color: theme.colors.ink,
    textAlign: 'center',
    marginBottom: theme.spacing.xs,
  },
  subtitle: {
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    color: theme.colors.steel,
    textAlign: 'center',
  },
  buttonsContainer: {
    width: '100%',
    paddingHorizontal: theme.spacing.xxl,
    gap: theme.spacing.sm,
  },
  loginButton: {
    width: '100%',
    minHeight: 48,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButtonText: {
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.bodySmall,
    color: theme.colors.onPrimary,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  bottomContainer: {
    alignItems: 'center',
    paddingBottom: theme.spacing.xxxl,
  },
  guestText: {
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    color: theme.colors.steel,
    textAlign: 'center',
  },
});
