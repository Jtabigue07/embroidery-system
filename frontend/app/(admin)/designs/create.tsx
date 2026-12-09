import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import axios from 'axios';
import DesignForm from '../../../components/DesignForm';
import { createDesign } from '../../../services/designService';

export default function CreateDesignScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (formData: FormData) => {
    setLoading(true);
    try {
      await createDesign(formData);
      Alert.alert('Design created', 'The design was added successfully.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error) {
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      Alert.alert(
        'Unable to create design',
        message || 'Please check the form and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <DesignForm
        submitLabel="Save Design"
        loading={loading}
        onSubmit={handleSubmit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
