import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import axios from 'axios';
import {
  updateUserRole,
  type UserRole,
} from '../services/userService';

type ChangeRoleModalProps = {
  visible: boolean;
  onClose: () => void;
  userId: string;
  currentRole: UserRole;
  onSuccess: () => void;
};

export default function ChangeRoleModal({
  visible,
  onClose,
  userId,
  currentRole,
  onSuccess,
}: ChangeRoleModalProps) {
  const [role, setRole] = useState<UserRole>(currentRole);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible) setRole(currentRole);
  }, [visible, currentRole, userId]);

  const save = async () => {
    if (role === currentRole) {
      onClose();
      return;
    }

    setLoading(true);
    try {
      await updateUserRole(userId, role);
      onSuccess();
      onClose();
      Alert.alert('Role updated', `The user is now ${role}.`);
    } catch (error) {
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      Alert.alert('Unable to change role', message || 'Please try again.');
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
          <Text style={styles.title}>Change Role</Text>
          <Text style={styles.description}>Choose the account role.</Text>
          <View style={styles.options}>
            {(['user', 'admin'] as const).map((option) => (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ selected: role === option }}
                onPress={() => setRole(option)}
                disabled={loading}
                style={[
                  styles.option,
                  role === option && styles.selectedOption,
                ]}
              >
                <View
                  style={[
                    styles.radio,
                    role === option && styles.radioSelected,
                  ]}
                >
                  {role === option ? <View style={styles.radioDot} /> : null}
                </View>
                <Text
                  style={[
                    styles.optionText,
                    role === option && styles.selectedOptionText,
                  ]}
                >
                  {option === 'admin' ? 'Admin' : 'User'}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.actions}>
            <Pressable
              onPress={onClose}
              disabled={loading}
              style={[styles.button, styles.cancelButton]}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => void save()}
              disabled={loading}
              style={[styles.button, styles.primaryButton]}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryText}>Save</Text>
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
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  card: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  title: {
    color: '#222222',
    fontSize: 20,
    fontWeight: '700',
  },
  description: {
    marginTop: 5,
    color: '#666666',
    fontSize: 14,
  },
  options: {
    gap: 10,
    marginTop: 18,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderWidth: 1,
    borderColor: '#DADADA',
    borderRadius: 10,
  },
  selectedOption: {
    borderColor: '#2E7D32',
    backgroundColor: '#F1F8F1',
  },
  radio: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#888888',
    borderRadius: 10,
  },
  radioSelected: {
    borderColor: '#2E7D32',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#2E7D32',
  },
  optionText: {
    marginLeft: 11,
    color: '#444444',
    fontSize: 15,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  selectedOptionText: {
    color: '#2E7D32',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 20,
  },
  button: {
    minWidth: 88,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 9,
  },
  cancelButton: {
    backgroundColor: '#F0F0F0',
  },
  cancelText: {
    color: '#444444',
    fontWeight: '600',
  },
  primaryButton: {
    backgroundColor: '#2E7D32',
  },
  primaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
