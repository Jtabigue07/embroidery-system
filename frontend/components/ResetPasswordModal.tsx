import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import axios from 'axios';
import { resetUserPassword } from '../services/userService';
import { theme } from '../constants/theme';

type ResetPasswordModalProps = {
  visible: boolean;
  onClose: () => void;
  userId: string;
  onSuccess: () => void;
};

export default function ResetPasswordModal({
  visible,
  onClose,
  userId,
  onSuccess,
}: ResetPasswordModalProps) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible) {
      setNewPassword('');
      setConfirmPassword('');
    }
  }, [visible, userId]);

  const submit = async () => {
    if (newPassword.length < 6) {
      Alert.alert('Invalid password', 'Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Passwords do not match', 'Please confirm the new password.');
      return;
    }

    setLoading(true);
    try {
      await resetUserPassword(userId, newPassword);
      onSuccess();
      onClose();
      Alert.alert('Password reset', 'The user password was reset successfully.');
    } catch (error) {
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      Alert.alert(
        'Unable to reset password',
        message || 'Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Reset Password</Text>
          <TextInput
            style={styles.input}
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="New password (min 6 characters)"
            secureTextEntry
            autoCapitalize="none"
            editable={!loading}
          />
          <TextInput
            style={styles.input}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Confirm new password"
            secureTextEntry
            autoCapitalize="none"
            editable={!loading}
          />
          <View style={styles.actions}>
            <Pressable
              onPress={onClose}
              disabled={loading}
              style={[styles.button, styles.cancelButton]}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => void submit()}
              disabled={loading}
              style={[styles.button, styles.primaryButton]}
            >
              {loading ? (
                <ActivityIndicator color={theme.colors.onPrimary} />
              ) : (
                <Text style={styles.primaryText}>Reset</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 22,
    backgroundColor: 'rgba(26,26,26,0.45)',
  },
  card: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: theme.colors.canvas,
  },
  title: {
    marginBottom: 17,
    color: theme.colors.ink,
    fontSize: 20,
    fontWeight: '700',
  },
  input: {
    minHeight: 48,
    marginBottom: 12,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    color: theme.colors.ink,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },
  button: {
    minWidth: 88,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: theme.radius.full,
  },
  cancelButton: {
    backgroundColor: theme.colors.surface,
  },
  cancelText: {
    color: theme.colors.charcoal,
    fontWeight: '600',
  },
  primaryButton: {
    backgroundColor: theme.colors.primary,
  },
  primaryText: {
    color: theme.colors.onPrimary,
    fontWeight: '700',
  },
});
