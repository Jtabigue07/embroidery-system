import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import axios from 'axios';
import AdminHeader from '../../../components/AdminHeader';
import {
  createUser,
  type UserRole,
} from '../../../services/userService';
import { theme } from '../../../constants/theme';

export default function CreateUserScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('user');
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
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AdminHeader title="Create User" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <Text style={styles.title}>Create User</Text>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="name@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            editable={!loading}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="At least 6 characters"
            secureTextEntry
            autoCapitalize="none"
            editable={!loading}
          />

          <Text style={styles.label}>Role</Text>
          <View style={styles.roleRow}>
            {(['user', 'admin'] as const).map((option) => (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ selected: role === option }}
                onPress={() => setRole(option)}
                disabled={loading}
                style={[
                  styles.roleButton,
                  role === option && styles.roleButtonSelected,
                ]}
              >
                <Text
                  style={[
                    styles.roleText,
                    role === option && styles.roleTextSelected,
                  ]}
                >
                  {option === 'admin' ? 'Admin' : 'User'}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => void submit()}
            disabled={loading}
            style={({ pressed }) => [
              styles.submitButton,
              pressed && styles.pressed,
              loading && styles.disabled,
            ]}
          >
            <Text style={styles.submitText}>
              {loading ? 'Creating...' : 'Create User'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surfaceSoft,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  card: {
    padding: theme.spacing.xl,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.canvas,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 7,
    elevation: 2,
  },
  title: {
    marginBottom: theme.spacing.xl,
    color: theme.colors.ink,
    fontSize: theme.fontSizes.heading4,
    fontFamily: theme.fonts.semiBold,
  },
  label: {
    marginBottom: 7,
    color: theme.colors.charcoal,
    fontSize: theme.fontSizes.bodySmall,
    fontFamily: theme.fonts.medium,
  },
  input: {
    minHeight: 49,
    marginBottom: 17,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    color: theme.colors.ink,
    fontSize: theme.fontSizes.bodySmall,
  },
  roleRow: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.xl,
  },
  roleButton: {
    flex: 1,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.canvas,
  },
  roleButtonSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surface,
  },
  roleText: {
    color: theme.colors.slate,
    fontWeight: '600',
  },
  roleTextSelected: {
    color: theme.colors.primary,
    fontWeight: '700',
  },
  submitButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  submitText: {
    color: theme.colors.onPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
  disabled: {
    opacity: 0.7,
  },
});
