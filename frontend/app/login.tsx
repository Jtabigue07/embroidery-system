import { Feather } from '@expo/vector-icons';
import { isAxiosError } from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { theme } from '../constants/theme';

const AUTH = {
  buttonGradient: ['#F5A3B8', '#B79CE8'] as const,
  card: 'rgba(255, 255, 255, 0.85)',
  cardBorder: 'rgba(255, 255, 255, 0.65)',
  heading: '#1A1A1A',
  subtitle: '#777777',
  backText: '#333333',
  inputBg: '#FFFFFF',
  inputBorder: '#EAE3EE',
  placeholder: '#A8A0B2',
  iconMuted: '#8B8596',
  fallbackBg: '#F3EADF',
};

let BG_IMAGE: number | undefined;
try {
  BG_IMAGE = require('../assets/embroidery-bg.webp');
} catch {
  BG_IMAGE = undefined;
}

export default function LoginScreen() {
  const { signIn } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // Track keyboard height so we can reserve bottom scroll space on Android
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const onHide = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      onShow.remove();
      onHide.remove();
    };
  }, []);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleLogin = async () => {
    if (isSubmitting) return;
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      await signIn(email.trim(), password);
    } catch (error) {
      if (isAxiosError<{ message?: string }>(error)) {
        setErrorMessage(
          error.response?.data?.message || 'Unable to log in. Try again.'
        );
      } else {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Unable to log in. Try again.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAndroid = Platform.OS === 'android';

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

      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <KeyboardAvoidingView
          style={styles.keyboardView}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        >
          {/* Back button — pinned at top */}
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={handleBack}
              disabled={isSubmitting}
              hitSlop={12}
              style={({ pressed }) => [styles.back, pressed && styles.pressed]}
            >
              <Feather name="chevron-left" size={20} color={AUTH.backText} />
              <Text style={styles.backText}>Back</Text>
            </Pressable>
          </View>

          {/* Scrollable card area */}
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              {
                // Extra bottom padding when keyboard is open so Password + Login
                // can be scrolled above the keyboard on Android
                paddingBottom: isAndroid
                  ? Math.max(16, keyboardHeight + 24)
                  : 16,
              },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.centerWrap}>
              <View style={styles.card}>
                <Text style={styles.title}>Welcome Back</Text>
                <Text style={styles.subtitle}>
                  Ready to continue your embroidery journey?{'\n'}
                  Your work is waiting inside.
                </Text>

                {/* Email */}
                <View style={styles.inputWrapper}>
                  <Feather
                    name="mail"
                    size={19}
                    color={AUTH.iconMuted}
                    style={styles.leftIcon}
                  />
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    placeholder="Email address"
                    placeholderTextColor={AUTH.placeholder}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    textContentType="emailAddress"
                    editable={!isSubmitting}
                    returnKeyType="next"
                  />
                </View>

                {/* Password */}
                <View style={styles.inputWrapper}>
                  <Feather
                    name="lock"
                    size={19}
                    color={AUTH.iconMuted}
                    style={styles.leftIcon}
                  />
                  <TextInput
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Password"
                    placeholderTextColor={AUTH.placeholder}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoComplete="password"
                    textContentType="password"
                    editable={!isSubmitting}
                    onSubmitEditing={() => void handleLogin()}
                    returnKeyType="go"
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={10}
                    style={styles.eyeButton}
                  >
                    <Feather
                      name={showPassword ? 'eye-off' : 'eye'}
                      size={19}
                      color={AUTH.iconMuted}
                    />
                  </Pressable>
                </View>

                {/* Error */}
                {errorMessage ? (
                  <Text accessibilityRole="alert" style={styles.error}>
                    {errorMessage}
                  </Text>
                ) : null}

                {/* Primary button */}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Login"
                  onPress={() => void handleLogin()}
                  disabled={isSubmitting}
                  style={({ pressed }) => [
                    styles.buttonWrap,
                    (pressed || isSubmitting) && styles.pressed,
                  ]}
                >
                  <LinearGradient
                    colors={AUTH.buttonGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.button}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.buttonText}>Login</Text>
                    )}
                  </LinearGradient>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  backgroundImage: {
    opacity: 0.42,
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

  safeArea: { flex: 1, zIndex: 2 },
  keyboardView: { flex: 1 },

  topBar: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
    paddingVertical: 8,
    paddingHorizontal: 2,
  },
  backText: {
    color: AUTH.backText,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.bodySmall,
  },
  pressed: { opacity: 0.75 },

  // Scrollable area — no justifyContent: 'center' here (see centerWrap)
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  // Inner wrapper centers the card when there's room, scrolls when not
  centerWrap: {
    flex: 1,
    justifyContent: 'center',
  },

  card: {
    padding: 24,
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

  title: {
    color: AUTH.heading,
    fontFamily: theme.fonts.extraBold,
    fontSize: 30,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 10,
  },
  subtitle: {
    color: AUTH.subtitle,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 26,
  },

  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    paddingHorizontal: 18,
    marginBottom: 14,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: AUTH.inputBorder,
    backgroundColor: AUTH.inputBg,
  },
  leftIcon: { marginRight: 10 },
  input: {
    flex: 1,
    height: '100%',
    color: AUTH.heading,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
  },
  eyeButton: {
    marginLeft: 6,
    padding: 4,
  },

  error: {
    marginTop: -4,
    marginBottom: 12,
    color: theme.colors.brandError,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.caption,
    textAlign: 'center',
  },

  buttonWrap: {
    marginTop: 10,
    borderRadius: theme.radius.full,
    overflow: 'hidden',
    shadowColor: '#C98FB5',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.32,
    shadowRadius: 18,
    elevation: 8,
  },
  button: {
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
  },
  buttonText: {
    color: '#FFFFFF',
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.body,
  },
});