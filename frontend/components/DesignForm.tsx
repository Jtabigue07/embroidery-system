import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import type { Design } from '../services/designService';

type DesignFormProps = {
  initialValues?: Partial<Design>;
  existingImageUrl?: string | null;
  submitLabel: string;
  loading: boolean;
  requireImage?: boolean;
  onSubmit: (formData: FormData) => Promise<void>;
};

type ColorDraft = {
  colorName: string;
  code: string;
};

export default function DesignForm({
  initialValues,
  existingImageUrl,
  submitLabel,
  loading,
  requireImage = true,
  onSubmit,
}: DesignFormProps) {
  const [title, setTitle] = useState(initialValues?.title || '');
  const [stitchCount, setStitchCount] = useState(
    initialValues?.stitchCount === undefined
      ? ''
      : String(initialValues.stitchCount)
  );
  const [width, setWidth] = useState(
    initialValues?.width === undefined ? '' : String(initialValues.width)
  );
  const [height, setHeight] = useState(
    initialValues?.height === undefined ? '' : String(initialValues.height)
  );
  const [colorGuide, setColorGuide] = useState<ColorDraft[]>(
    initialValues?.colorGuide?.length
      ? initialValues.colorGuide.map(({ colorName, code }) => ({
          colorName,
          code,
        }))
      : [{ colorName: '', code: '' }]
  );
  const [notes, setNotes] = useState(initialValues?.notes || '');
  const [selectedImage, setSelectedImage] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  const pickImage = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Photo access needed',
          'Allow photo library access in your device settings to select a design image.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Open Settings',
              onPress: () => {
                void Linking.openSettings().catch((error: unknown) => {
                  console.error('Unable to open app settings:', error);
                  Alert.alert(
                    'Unable to open settings',
                    'Please enable photo access from your device settings.'
                  );
                });
              },
            },
          ]
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.85,
      });

      if (!result.canceled && result.assets[0]) {
        setSelectedImage(result.assets[0]);
      }
    } catch (error) {
      console.error('Image picker failed:', error);
      Alert.alert('Image picker error', 'Unable to open the photo library.');
    }
  };

  const updateColor = (
    index: number,
    field: keyof ColorDraft,
    value: string
  ) => {
    setColorGuide((current) =>
      current.map((color, colorIndex) =>
        colorIndex === index ? { ...color, [field]: value } : color
      )
    );
  };

  const removeColor = (index: number) => {
    setColorGuide((current) => current.filter((_, colorIndex) => colorIndex !== index));
  };

  const addColor = () => {
    setColorGuide((current) => [...current, { colorName: '', code: '' }]);
  };

  const submitForm = async () => {
    if (!title.trim() || !stitchCount.trim() || !width.trim() || !height.trim()) {
      Alert.alert('Required fields', 'Please fill in all required fields.');
      return;
    }

    const numericFields = [
      { label: 'Stitch count', value: stitchCount },
      { label: 'Width', value: width },
      { label: 'Height', value: height },
    ];
    const invalidField = numericFields.find(
      ({ value }) => !Number.isFinite(Number(value)) || Number(value) <= 0
    );
    if (invalidField) {
      Alert.alert(
        'Invalid value',
        `${invalidField.label} must be a positive number.`
      );
      return;
    }

    if (requireImage && !selectedImage && !existingImageUrl) {
      Alert.alert('Image required', 'Please select a design image.');
      return;
    }

    const colors = colorGuide
      .map((color) => ({
        colorName: color.colorName.trim(),
        code: color.code.trim(),
      }))
      .filter((color) => color.colorName || color.code);

    if (colors.some((color) => !color.colorName || !color.code)) {
      Alert.alert(
        'Incomplete color',
        'Enter both a color name and code, or remove the empty row.'
      );
      return;
    }

    const formData = new FormData();
    if (selectedImage) {
      const cleanUri = selectedImage.uri.split('?')[0];
      const extension = cleanUri.split('.').pop()?.toLowerCase() || 'jpg';
      const mimeType =
        selectedImage.mimeType ||
        `image/${extension === 'jpg' ? 'jpeg' : extension}`;
      // @ts-expect-error React Native FormData accepts local file descriptors.
      formData.append('image', {
        uri: selectedImage.uri,
        name: selectedImage.fileName || `design-${Date.now()}.${extension}`,
        type: mimeType,
      });
    }

    formData.append('title', title.trim());
    formData.append('stitchCount', stitchCount.trim());
    formData.append('width', width.trim());
    formData.append('height', height.trim());
    formData.append('colorGuide', JSON.stringify(colors));
    formData.append('notes', notes.trim());

    await onSubmit(formData);
  };

  const imageUri = selectedImage?.uri || existingImageUrl;

  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoiding}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Choose design image"
          onPress={() => void pickImage()}
          disabled={loading}
          style={({ pressed }) => [
            styles.imagePicker,
            pressed && styles.pressed,
          ]}
        >
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.preview} />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Text style={styles.imageIcon}>＋</Text>
              <Text style={styles.imagePlaceholderText}>Choose design image</Text>
            </View>
          )}
          {imageUri ? (
            <View style={styles.changeImageBadge}>
              <Text style={styles.changeImageText}>Tap to change image</Text>
            </View>
          ) : null}
        </Pressable>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Title *</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Design title"
            editable={!loading}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Stitch Count *</Text>
          <TextInput
            style={styles.input}
            value={stitchCount}
            onChangeText={setStitchCount}
            placeholder="e.g. 25000"
            keyboardType="numeric"
            editable={!loading}
          />
        </View>

        <View style={styles.dimensionsRow}>
          <View style={[styles.fieldGroup, styles.dimensionField]}>
            <Text style={styles.label}>Width (mm) *</Text>
            <TextInput
              style={styles.input}
              value={width}
              onChangeText={setWidth}
              placeholder="e.g. 127"
              keyboardType="numeric"
              editable={!loading}
            />
          </View>
          <View style={[styles.fieldGroup, styles.dimensionField]}>
            <Text style={styles.label}>Height (mm) *</Text>
            <TextInput
              style={styles.input}
              value={height}
              onChangeText={setHeight}
              placeholder="e.g. 196"
              keyboardType="numeric"
              editable={!loading}
            />
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Color Guide</Text>
          <Pressable
            accessibilityRole="button"
            onPress={addColor}
            disabled={loading}
            style={styles.addColorButton}
          >
            <Text style={styles.addColorText}>+ Add Color</Text>
          </Pressable>
        </View>

        {colorGuide.map((color, index) => (
          <View key={`color-${index}`} style={styles.colorRow}>
            <Text style={styles.colorIndex}>{index + 1}.</Text>
            <TextInput
              style={[styles.input, styles.colorInput]}
              value={color.colorName}
              onChangeText={(value) => updateColor(index, 'colorName', value)}
              placeholder="Color name"
              editable={!loading}
            />
            <TextInput
              style={[styles.input, styles.colorInput]}
              value={color.code}
              onChangeText={(value) => updateColor(index, 'code', value)}
              placeholder="Thread code"
              autoCapitalize="characters"
              editable={!loading}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove color ${index + 1}`}
              onPress={() => removeColor(index)}
              disabled={loading}
              hitSlop={8}
              style={styles.removeColorButton}
            >
              <Text style={styles.removeColorText}>×</Text>
            </Pressable>
          </View>
        ))}

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, styles.notesInput]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Optional notes about this design"
            multiline
            textAlignVertical="top"
            editable={!loading}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.submitButton,
            (pressed || loading) && styles.pressed,
          ]}
          onPress={() => void submitForm()}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitButtonText}>{submitLabel}</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoiding: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  content: {
    padding: 16,
    paddingBottom: 36,
  },
  imagePicker: {
    height: 210,
    overflow: 'hidden',
    marginBottom: 22,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  preview: {
    width: '100%',
    height: '100%',
    backgroundColor: '#EAEAEA',
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#D5D5D5',
    borderStyle: 'dashed',
    borderRadius: 14,
  },
  imageIcon: {
    color: '#2E7D32',
    fontSize: 36,
  },
  imagePlaceholderText: {
    marginTop: 6,
    color: '#555555',
    fontSize: 14,
    fontWeight: '600',
  },
  changeImageBadge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  changeImageText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    marginBottom: 7,
    color: '#333333',
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: '#DADADA',
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    color: '#222222',
    fontSize: 15,
  },
  dimensionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  dimensionField: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#222222',
    fontSize: 17,
    fontWeight: '700',
  },
  addColorButton: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#E5F2E6',
  },
  addColorText: {
    color: '#2E7D32',
    fontSize: 13,
    fontWeight: '700',
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 10,
  },
  colorIndex: {
    width: 22,
    color: '#333333',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'right',
  },
  colorInput: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 9,
    fontSize: 13,
  },
  removeColorButton: {
    width: 32,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeColorText: {
    color: '#B3261E',
    fontSize: 25,
    lineHeight: 28,
  },
  notesInput: {
    minHeight: 100,
    paddingTop: 12,
  },
  submitButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    borderRadius: 10,
    backgroundColor: '#2E7D32',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
});
