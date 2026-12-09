import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import axios from 'axios';
import DesignForm from '../../../../components/DesignForm';
import {
  getDesignById,
  updateDesign,
  type Design,
} from '../../../../services/designService';

export default function EditDesignScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const designId = Array.isArray(id) ? id[0] : id;
  const [design, setDesign] = useState<Design | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadDesign = useCallback(async () => {
    if (!designId) {
      setError('Design ID is missing.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      setDesign(await getDesignById(designId));
    } catch (requestError) {
      const message = axios.isAxiosError<{ message?: string }>(requestError)
        ? requestError.response?.data?.message
        : undefined;
      setError(message || 'Unable to load this design.');
    } finally {
      setLoading(false);
    }
  }, [designId]);

  useEffect(() => {
    void loadDesign();
  }, [loadDesign]);

  const handleSubmit = async (formData: FormData) => {
    if (!designId) return;

    setSaving(true);
    try {
      await updateDesign(designId, formData);
      Alert.alert('Design updated', 'Your changes were saved.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (requestError) {
      const message = axios.isAxiosError<{ message?: string }>(requestError)
        ? requestError.response?.data?.message
        : undefined;
      Alert.alert(
        'Unable to update design',
        message || 'Please check the form and try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text style={styles.statusText}>Loading design...</Text>
      </View>
    );
  }

  if (!design) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error || 'Design not found.'}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void loadDesign()}
          style={styles.retryButton}
        >
          <Text style={styles.retryText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <DesignForm
        key={design._id}
        initialValues={design}
        existingImageUrl={design.imageUrl}
        submitLabel="Update Design"
        loading={saving}
        requireImage={false}
        onSubmit={handleSubmit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#FFFFFF',
  },
  statusText: {
    marginTop: 12,
    color: '#666666',
  },
  errorText: {
    color: '#B3261E',
    fontSize: 15,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: '#2E7D32',
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
