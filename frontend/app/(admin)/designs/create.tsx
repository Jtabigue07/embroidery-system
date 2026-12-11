import { Feather } from '@expo/vector-icons';
import { isAxiosError } from 'axios';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AdminHeader from '../../../components/AdminHeader';
import DesignForm from '../../../components/DesignForm';
import { theme } from '../../../constants/theme';
import { createDesign } from '../../../services/designService';

type UploadMode = 'single' | 'bulk';

const getErrorMessage = (error: unknown) =>
  isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message || 'The upload failed.'
    : error instanceof Error
      ? error.message
      : 'The upload failed.';

const appendImage = (
  formData: FormData,
  asset: ImagePicker.ImagePickerAsset,
  index: number
) => {
  const fileName =
    asset.fileName || `design-${Date.now()}-${index + 1}.jpg`;
  const extension = fileName.includes('.')
    ? fileName.split('.').pop()?.toLowerCase() || 'jpg'
    : 'jpg';
  const mimeType =
    asset.mimeType ||
    `image/${extension === 'jpg' ? 'jpeg' : extension}`;

  // @ts-expect-error React Native FormData accepts local file descriptors.
  formData.append('image', {
    uri: asset.uri,
    name: fileName,
    type: mimeType,
  });
};

export default function CreateDesignScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [uploadMode, setUploadMode] = useState<UploadMode>('single');
  const [selectedImage, setSelectedImage] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [bulkImages, setBulkImages] = useState<
    ImagePicker.ImagePickerAsset[]
  >([]);
  const [titlePrefix, setTitlePrefix] = useState('');
  const [sharedStitchCount, setSharedStitchCount] = useState('');
  const [bulkProgress, setBulkProgress] = useState('');

  const openSettings = () => {
    void Linking.openSettings().catch((error: unknown) => {
      console.error('Unable to open app settings:', error);
      Alert.alert(
        'Unable to open settings',
        'Please enable the required permission in your device settings.'
      );
    });
  };

  const showPermissionAlert = (permissionName: string) => {
    Alert.alert(
      `${permissionName} access needed`,
      `Allow ${permissionName.toLowerCase()} access to select design images.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: openSettings },
      ]
    );
  };

  const pickFromGallery = async (multiple = false) => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showPermissionAlert('Photo library');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: !multiple,
        allowsMultipleSelection: multiple,
        quality: 0.85,
      });

      if (result.canceled || result.assets.length === 0) return;

      if (multiple) {
        setSelectedImage(null);
        setBulkImages(result.assets);
        setUploadMode('bulk');
      } else {
        setBulkImages([]);
        setSelectedImage(result.assets[0]);
        setUploadMode('single');
      }
    } catch (error) {
      console.error('Gallery picker failed:', error);
      Alert.alert('Image picker error', 'Unable to open the photo library.');
    }
  };

  const takePhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        showPermissionAlert('Camera');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.85,
      });

      if (!result.canceled && result.assets[0]) {
        setBulkImages([]);
        setSelectedImage(result.assets[0]);
        setUploadMode('single');
      }
    } catch (error) {
      console.error('Camera capture failed:', error);
      Alert.alert('Camera error', 'Unable to take a photo.');
    }
  };

  const handleSubmit = async (formData: FormData) => {
    setLoading(true);
    try {
      await createDesign(formData);
      Alert.alert('Design created', 'The design was added successfully.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error) {
      const message = isAxiosError<{ message?: string }>(error)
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

  const handleBulkUpload = async () => {
    if (bulkImages.length === 0) {
      Alert.alert('No images selected', 'Choose images to upload first.');
      return;
    }

    if (
      sharedStitchCount.trim() &&
      (!Number.isFinite(Number(sharedStitchCount)) ||
        Number(sharedStitchCount) <= 0)
    ) {
      Alert.alert(
        'Invalid stitch count',
        'Enter a positive stitch count or leave it blank to use the default.'
      );
      return;
    }

    setLoading(true);
    const failedImages: ImagePicker.ImagePickerAsset[] = [];
    const uploadErrors: string[] = [];

    try {
      for (let index = 0; index < bulkImages.length; index += 1) {
        const image = bulkImages[index];
        setBulkProgress(`Uploading ${index + 1} of ${bulkImages.length}...`);

        try {
          const formData = new FormData();
          appendImage(formData, image, index);

          const fallbackTitle =
            image.fileName
              ?.replace(/\.[^/.]+$/, '')
              .replace(/[_-]+/g, ' ')
              .trim() || `Design ${index + 1}`;
          const title = titlePrefix.trim()
            ? `${titlePrefix.trim()} ${index + 1}`
            : fallbackTitle;

          formData.append('title', title);
          formData.append(
            'stitchCount',
            sharedStitchCount.trim() || '1000'
          );
          formData.append('width', '100');
          formData.append('height', '100');
          formData.append('colorGuide', JSON.stringify([]));
          formData.append('notes', '');

          await createDesign(formData);
        } catch (error) {
          console.error('Bulk image upload failed:', error);
          failedImages.push(image);
          uploadErrors.push(getErrorMessage(error));
        }
      }

      setBulkImages(failedImages);
      const uploadedCount = bulkImages.length - failedImages.length;

      if (failedImages.length > 0) {
        const firstError = uploadErrors[0] ? ` ${uploadErrors[0]}` : '';
        Alert.alert(
          'Bulk upload incomplete',
          `${uploadedCount} uploaded; ${failedImages.length} failed and remain selected so you can retry.${firstError}`
        );
      } else {
        Alert.alert(
          'Bulk upload complete',
          `${uploadedCount} designs uploaded successfully.`,
          [{ text: 'OK', onPress: () => router.back() }]
        );
      }
    } finally {
      setLoading(false);
      setBulkProgress('');
    }
  };

  return (
    <View style={styles.container}>
      <AdminHeader title="Create Design" />
      <View style={styles.imageActions}>
        <Pressable
          accessibilityRole="button"
          disabled={loading}
          onPress={() => void pickFromGallery()}
          style={({ pressed }) => [
            styles.imageAction,
            pressed && styles.pressed,
          ]}
        >
          <Feather name="image" size={16} color={theme.colors.primary} />
          <Text style={styles.imageActionText}>Pick from Gallery</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={loading}
          onPress={() => void takePhoto()}
          style={({ pressed }) => [
            styles.imageAction,
            pressed && styles.pressed,
          ]}
        >
          <Feather name="camera" size={16} color={theme.colors.primary} />
          <Text style={styles.imageActionText}>Take a Photo</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={loading}
          onPress={() => void pickFromGallery(true)}
          style={({ pressed }) => [
            styles.imageAction,
            uploadMode === 'bulk' && styles.imageActionSelected,
            pressed && styles.pressed,
          ]}
        >
          <Feather name="copy" size={16} color={theme.colors.primary} />
          <Text style={styles.imageActionText}>Bulk Upload</Text>
        </Pressable>
      </View>

      {uploadMode === 'single' ? (
        <DesignForm
          selectedImageAsset={selectedImage}
          onPickImage={() => void pickFromGallery()}
          submitLabel="Save Design"
          loading={loading}
          onSubmit={handleSubmit}
        />
      ) : (
        <ScrollView
          style={styles.bulkScroll}
          contentContainerStyle={styles.bulkContent}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.bulkHeading}>
            Selected images ({bulkImages.length})
          </Text>
          {bulkImages.map((image, index) => (
            <View
              key={`${image.assetId || image.uri}-${index}`}
              style={styles.selectedImageRow}
            >
              <Image source={{ uri: image.uri }} style={styles.thumbnail} />
              <Text style={styles.fileName} numberOfLines={1}>
                {image.fileName || `Image ${index + 1}`}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove image ${index + 1}`}
                disabled={loading}
                onPress={() =>
                  setBulkImages((current) =>
                    current.filter((_, itemIndex) => itemIndex !== index)
                  )
                }
                style={styles.removeImageButton}
              >
                <Feather name="x" size={18} color={theme.colors.slate} />
              </Pressable>
            </View>
          ))}

          <Text style={styles.fieldLabel}>Shared title prefix (optional)</Text>
          <TextInput
            style={styles.input}
            value={titlePrefix}
            onChangeText={setTitlePrefix}
            placeholder="e.g. Spring collection"
            editable={!loading}
          />

          <Text style={styles.fieldLabel}>Shared stitch count (optional)</Text>
          <TextInput
            style={styles.input}
            value={sharedStitchCount}
            onChangeText={setSharedStitchCount}
            placeholder="Default: 1,000"
            keyboardType="numeric"
            editable={!loading}
          />
          <Text style={styles.defaultsHelp}>
            Blank titles use each filename. Blank stitch counts use 1,000;
            dimensions default to 100 × 100 mm.
          </Text>

          <Pressable
            accessibilityRole="button"
            disabled={loading || bulkImages.length === 0}
            onPress={() => void handleBulkUpload()}
            style={({ pressed }) => [
              styles.submitButton,
              (pressed || loading || bulkImages.length === 0) &&
                styles.pressed,
            ]}
          >
            {loading ? (
              <View style={styles.progressRow}>
                <ActivityIndicator color={theme.colors.onPrimary} />
                <Text style={styles.submitButtonText}>
                  {bulkProgress || 'Preparing upload...'}
                </Text>
              </View>
            ) : (
              <Text style={styles.submitButtonText}>
                Upload {bulkImages.length} Images
              </Text>
            )}
          </Pressable>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  imageActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.surfaceSoft,
  },
  imageAction: {
    minHeight: 42,
    flexGrow: 1,
    flexBasis: '30%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xxs,
    paddingHorizontal: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.canvas,
  },
  imageActionSelected: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.primary,
  },
  imageActionText: {
    color: theme.colors.primary,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.micro,
  },
  pressed: {
    opacity: 0.75,
  },
  bulkScroll: {
    flex: 1,
    backgroundColor: theme.colors.surfaceSoft,
  },
  bulkContent: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
  },
  bulkHeading: {
    marginBottom: theme.spacing.md,
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.heading5,
  },
  selectedImageRow: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
    padding: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.canvas,
  },
  thumbnail: {
    width: 52,
    height: 52,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surface,
  },
  fileName: {
    flex: 1,
    color: theme.colors.charcoal,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.bodySmall,
  },
  removeImageButton: {
    padding: theme.spacing.xs,
  },
  fieldLabel: {
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.xs,
    color: theme.colors.charcoal,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.bodySmall,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.canvas,
    color: theme.colors.ink,
    fontSize: theme.fontSizes.bodySmall,
  },
  defaultsHelp: {
    marginTop: theme.spacing.sm,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.caption,
  },
  submitButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  submitButtonText: {
    color: theme.colors.onPrimary,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.bodySmall,
  },
});
