import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../../context/AuthContext';

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogout = async () => {
    setErrorMessage('');
    try {
      await signOut();
      router.replace('/login');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to log out.'
      );
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user?.email.charAt(0).toUpperCase() || '?'}
          </Text>
        </View>
        <Text style={styles.heading}>Profile</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{user?.role || 'user'}</Text>
        </View>
      </View>

      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed,
        ]}
        onPress={handleLogout}
      >
        <Text style={styles.buttonText}>Logout</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F5F5F5',
  },
  profileCard: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    padding: 28,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  avatar: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderRadius: 36,
    backgroundColor: '#E5F2E6',
  },
  avatarText: {
    color: '#2E7D32',
    fontSize: 28,
    fontWeight: '700',
  },
  heading: {
    marginBottom: 8,
    color: '#222222',
    fontSize: 22,
    fontWeight: '700',
  },
  email: {
    marginBottom: 14,
    color: '#555555',
    fontSize: 15,
  },
  roleBadge: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#E5F2E6',
  },
  roleText: {
    color: '#2E7D32',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  error: {
    marginTop: 16,
    color: '#B3261E',
    textAlign: 'center',
  },
  button: {
    minWidth: 160,
    alignItems: 'center',
    marginTop: 24,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 9,
    backgroundColor: '#2E7D32',
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
