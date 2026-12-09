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
import {
  createUser,
  type UserRole,
} from '../../../services/userService';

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
    backgroundColor: '#F5F5F5',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    padding: 20,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 7,
    elevation: 2,
  },
  title: {
    marginBottom: 22,
    color: '#222222',
    fontSize: 23,
    fontWeight: '700',
  },
  label: {
    marginBottom: 7,
    color: '#333333',
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    minHeight: 49,
    marginBottom: 17,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: '#DADADA',
    borderRadius: 9,
    color: '#222222',
    fontSize: 15,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 22,
  },
  roleButton: {
    flex: 1,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#DADADA',
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
  },
  roleButtonSelected: {
    borderColor: '#2E7D32',
    backgroundColor: '#EAF4EA',
  },
  roleText: {
    color: '#555555',
    fontWeight: '600',
  },
  roleTextSelected: {
    color: '#2E7D32',
    fontWeight: '700',
  },
  submitButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: '#2E7D32',
  },
  submitText: {
    color: '#FFFFFF',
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
