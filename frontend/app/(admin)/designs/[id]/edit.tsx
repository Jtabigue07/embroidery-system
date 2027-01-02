import { useCallback, useRef, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from 'expo-router';
import axios from 'axios';
import AdminGlassCard from '../../../../components/AdminGlassCard';
import AdminHeader from '../../../../components/AdminHeader';
import AdminPressable from '../../../../components/AdminPressable';
import DesignForm from '../../../../components/DesignForm';
import { Skeleton } from '../../../../components/Skeleton';
import { theme } from '../../../../constants/theme';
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
  const requestId = useRef(0);

  const loadDesign = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    if (!designId) {
      setError('Design ID is missing.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const result = await getDesignById(designId);
      if (requestId.current === currentRequestId) {
        setDesign(result);
      }
    } catch (requestError) {
      const message = axios.isAxiosError<{ message?: string }>(requestError)
        ? requestError.response?.data?.message
        : undefined;
      if (requestId.current === currentRequestId) {
        setError(message || 'Unable to load this design.');
      }
    } finally {
      if (requestId.current === currentRequestId) {
        setLoading(false);
      }
    }
  }, [designId]);

  useFocusEffect(
    useCallback(() => {
      void loadDesign();

      return () => {
        requestId.current += 1;
      };
    }, [loadDesign])
  );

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
      <View style={styles.container}>
        <AdminHeader title="Edit Design" />
        <View style={styles.loadingContent}>
          <AdminGlassCard contentStyle={styles.loadingCard}>
            <Skeleton width="100%" height={210} borderRadius={theme.radius.lg} />
            <Skeleton width="58%" height={16} borderRadius={6} style={styles.skeletonLine} />
            <Skeleton width="100%" height={48} borderRadius={theme.radius.md} />
            <Skeleton width="38%" height={16} borderRadius={6} style={styles.skeletonLine} />
            <Skeleton width="100%" height={48} borderRadius={theme.radius.md} />
            <Skeleton width="44%" height={16} borderRadius={6} style={styles.skeletonLine} />
            <Skeleton width="100%" height={48} borderRadius={theme.radius.md} />
          </AdminGlassCard>
        </View>
      </View>
    );
  }

  if (!design) {
    return (
      <View style={styles.container}>
        <AdminHeader title="Edit Design" />
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error || 'Design not found.'}</Text>
          <AdminPressable
            accessibilityRole="button"
            onPress={() => void loadDesign()}
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>Try Again</Text>
          </AdminPressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AdminHeader title="Edit Design" />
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
    backgroundColor: 'transparent',
  },
  loadingContent: {
    flex: 1,
    padding: theme.spacing.md,
    backgroundColor: 'transparent',
  },
  loadingCard: {
    gap: theme.spacing.sm,
  },
  skeletonLine: {
    marginTop: theme.spacing.xs,
  },
  errorText: {
    color: theme.colors.brandError,
    fontSize: 15,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  retryText: {
    color: theme.colors.onPrimary,
    fontFamily: theme.fonts.bold,
  },
});
