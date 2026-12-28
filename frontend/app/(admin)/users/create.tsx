import { Feather } from '@expo/vector-icons';
import axios from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AdminHeader from '../../../components/AdminHeader';
import {
  createUser,
  type UserRole,
} from '../../../services/userService';
import { theme } from '../../../constants/theme';

const AUTH = {
  buttonGradient: ['#F5A3B8', '#B79CE8'] as const,
  card: 'rgba(255, 255, 255, 0.88)',
  cardBorder: 'rgba(255, 255, 255, 0.65)',
  heading: '#1A1A1A',
  subtitle: '#777777',
  inputBg: '#FFFFFF',
  inputBorder: '#EAE3EE',
  placeholder: '#A8A0B2',
  iconMuted: '#8B8596',
  fallbackBg: '#F3EADF',
  pillBg: '#F5EEF8',
  pillActiveBg: '#FFE4EE',
  pillText: '#777777',
  pillActiveText: '#FF4D8D',
};

let BG_IMAGE: number | undefined;
try {
  BG_IMAGE = require('../../../assets/embroidery-bg.webp');
} catch {
  BG_IMAGE = undefined;
}

export default function CreateUserScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('user');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      Alert.alert('Required fields', 'Enter an email and password.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      Alert.alert('Invalid email', 'Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Invalid password', 'Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await createUser({ email: normalizedEmail, password, role });
      Alert.alert('User created', 'The user account was created.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error) {
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      Alert.alert('Unable to create user', message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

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

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <AdminHeader title="Create User" />

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <View style={styles.iconBadge}>
              <Feather
                name="user-plus"
                size={28}
                color={theme.colors.primary}
              />
            </View>

            <Text style={styles.title}>Create User</Text>
            <Text style={styles.subtitle}>
              Add a new account for an operator or administrator.
            </Text>

            <Text style={styles.label}>Email</Text>
            <View style={styles.inputWrapper}>
              <Feather
                name="mail"
                size={18}
                color={AUTH.iconMuted}
                style={styles.leftIcon}
              />
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="name@example.com"
                placeholderTextColor={AUTH.placeholder}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                editable={!loading}
              />
            </View>

            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrapper}>
              <Feather
                name="lock"
                size={18}
                color={AUTH.iconMuted}
                style={styles.leftIcon}
              />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="At least 6 characters"
                placeholderTextColor={AUTH.placeholder}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                editable={!loading}
                onSubmitEditing={() => void submit()}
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
                  size={18}
                  color={AUTH.iconMuted}
                />
              </Pressable>
            </View>

            <Text style={styles.label}>Role</Text>
            <View style={styles.roleRow}>
              {(['user', 'admin'] as const).map((option) => {
                const active = role === option;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    onPress={() => setRole(option)}
                    disabled={loading}
                    style={[
                      styles.roleButton,
                      active && styles.roleButtonSelected,
                    ]}
                  >
                    <Feather
                      name={option === 'admin' ? 'shield' : 'user'}
                      size={15}
                      color={active ? AUTH.pillActiveText : AUTH.pillText}
                    />
                    <Text
                      style={[
                        styles.roleText,
                        active && styles.roleTextSelected,
                      ]}
                    >
                      {option === 'admin' ? 'Admin' : 'User'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => void submit()}
              disabled={loading}
              style={({ pressed }) => [
                styles.buttonWrap,
                (pressed || loading) && styles.pressed,
              ]}
            >
              <LinearGradient
                colors={AUTH.buttonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.submitButton}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitText}>Create User</Text>
                )}
              </LinearGradient>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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

  keyboardView: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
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
  iconBadge: {
    alignSelf: 'center',
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 240, 245, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.7)',
    marginBottom: 14,
  },
  title: {
    color: AUTH.heading,
    fontFamily: theme.fonts.extraBold,
    fontSize: 26,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    color: AUTH.subtitle,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.caption,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 22,
  },

  label: {
    marginBottom: 7,
    color: AUTH.heading,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.caption,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    paddingHorizontal: 16,
    marginBottom: 16,
    borderRadius: 24,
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

  roleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 22,
  },
  roleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: AUTH.inputBorder,
    backgroundColor: AUTH.pillBg,
  },
  roleButtonSelected: {
    borderColor: '#FFB6D0',
    backgroundColor: AUTH.pillActiveBg,
  },
  roleText: {
    color: AUTH.pillText,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.caption,
  },
  roleTextSelected: {
    color: AUTH.pillActiveText,
    fontFamily: theme.fonts.bold,
  },

  buttonWrap: {
    marginTop: 4,
    borderRadius: theme.radius.full,
    overflow: 'hidden',
    shadowColor: '#C98FB5',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.32,
    shadowRadius: 18,
    elevation: 8,
  },
  submitButton: {
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
  },
  submitText: {
    color: '#FFFFFF',
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.body,
  },
  pressed: { opacity: 0.78 },
});