import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Link } from 'expo-router';
import { theme } from '../frontend/constants/theme';

export default function LandingScreen() {
  const { width } = useWindowDimensions();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Logo Placeholder */}
      <View style={styles.logoContainer}>
        <View style={styles.logoCircle} />
      </View>

      {/* Title and Subtitle */}
      <View style={styles.contentContainer}>
        <Text style={[styles.title, { color: theme.colors.primary }]}>
          EmbroideryPro
        </Text>
        <Text
          style={[
            styles.subtitle,
            { color: theme.colors.steel, maxWidth: width * 0.8 },
          ]}
        >
          Manage your designs and operators seamlessly
        </Text>
      </View>

      {/* Buttons */}
      <View style={styles.buttonsContainer}>
        <Link href="/login" asChild>
          <TouchableOpacity style={[styles.button, styles.loginButton]}>
            <Text style={styles.buttonText}>Login</Text>
          </TouchableOpacity>
        </Link>
        <Link href="/guest-catalog" asChild>
          <TouchableOpacity style={styles.guestLink}>
            <Text style={styles.guestText}>Browse designs as a guest</Text>
          </TouchableOpacity>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    marginBottom: 40,
  },
  logoCircle: {
    width: 80,
    height: 80,
    backgroundColor: theme.colors.primary,
    borderRadius: 40,
  },
  contentContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
    textAlign: 'center',
  },
  buttonsContainer: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  button: {
    width: '100%',
    padding: 16,
    borderRadius: 12,
    marginVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButton: {
    backgroundColor: theme.colors.primary,
  },
  buttonText: {
    color: theme.colors.onPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  guestLink: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  guestText: {
    color: theme.colors.steel,
    fontSize: 14,
  },
});