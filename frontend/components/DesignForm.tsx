import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type ScrollViewInstance,
  type TextInputInstance,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import ColorPicker, { HueSlider, Panel1 } from 'reanimated-color-picker';
import AdminGlassCard from './AdminGlassCard';
import AdminPressable from './AdminPressable';
import type { Design } from '../services/designService';
import { getSwatchColor, isValidHexColor } from '../utils/designColors';
import { theme } from '../constants/theme';

type DesignFormProps = {
  initialValues?: Partial<Design>;
  existingImageUrl?: string | null;
  selectedImageAsset?: ImagePicker.ImagePickerAsset | null;
  onPickImage?: () => void;
  submitLabel: string;
  loading: boolean;
  requireImage?: boolean;
  onSubmit: (formData: FormData) => Promise<void>;
};

type ColorDraft = {
  colorName: string;
  code: string;
  hexCode: string;
};

export default function DesignForm({
  initialValues,
  existingImageUrl,
  selectedImageAsset,
  onPickImage,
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
      ? initialValues.colorGuide.map(({ colorName, code, hexCode }) => ({
          colorName,
          code,
          hexCode: hexCode || '',
        }))
      : [{ colorName: '', code: '', hexCode: '' }]
  );
  const [notes, setNotes] = useState(initialValues?.notes || '');
  const [selectedImage, setSelectedImage] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [colorPickerIndex, setColorPickerIndex] = useState<number | null>(null);
  const [pickerHex, setPickerHex] = useState('#FFFFFF');
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const scrollViewRef = useRef<ScrollViewInstance | null>(null);
  const inputRefs = useRef<Record<string, TextInputInstance | null>>({});
  const focusedInputRef = useRef<TextInputInstance | null>(null);
  const focusedInputKeyRef = useRef<string | null>(null);
  const scrollOffsetRef = useRef(0);
  const keyboardHeightRef = useRef(0);

  const registerInput = useCallback(
    (key: string, input: TextInputInstance | null) => {
      inputRefs.current[key] = input;
      if (focusedInputKeyRef.current === key) {
        focusedInputRef.current = input;
      }
    },
    []
  );

  const scrollFocusedInputIntoView = useCallback(() => {
    const focusedInput = focusedInputRef.current;
    const scrollView = scrollViewRef.current;
    if (!focusedInput || !scrollView || keyboardHeightRef.current === 0) return;

    requestAnimationFrame(() => {
      scrollView.measureInWindow((_scrollX, scrollY, _scrollWidth, scrollHeight) => {
        focusedInput.measureInWindow((_inputX, inputY, _inputWidth, inputHeight) => {
          const visibleBottom = scrollY + scrollHeight;
          const inputBottom = inputY + inputHeight;
          const overlap = inputBottom + theme.spacing.sm - visibleBottom;

          if (overlap > 0) {
            scrollView.scrollTo({
              y: scrollOffsetRef.current + overlap,
              animated: true,
            });
          }
        });
      });
    });
  }, []);

  const focusInput = useCallback(
    (key: string) => {
      focusedInputKeyRef.current = key;
      focusedInputRef.current = inputRefs.current[key];
      scrollFocusedInputIntoView();
    },
    [scrollFocusedInputIntoView]
  );

  useEffect(() => {
    const showSubscription = Keyboard.addListener(
      'keyboardDidShow',
      (event) => {
        keyboardHeightRef.current = event.endCoordinates.height;
        setKeyboardHeight(event.endCoordinates.height);
        requestAnimationFrame(() =>
          requestAnimationFrame(scrollFocusedInputIntoView)
        );
      }
    );
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      keyboardHeightRef.current = 0;
      setKeyboardHeight(0);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [scrollFocusedInputIntoView]);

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
    setColorGuide((current) =>
      current.filter((_, colorIndex) => colorIndex !== index)
    );
  };

  const addColor = () => {
    setColorGuide((current) => [
      ...current,
      { colorName: '', code: '', hexCode: '' },
    ]);
  };

  const openColorPicker = (index: number) => {
    const currentHex = colorGuide[index]?.hexCode;
    setPickerHex(
      currentHex && isValidHexColor(currentHex)
        ? currentHex
        : theme.colors.canvas
    );
    setColorPickerIndex(index);
  };

  const closeColorPicker = () => {
    setColorPickerIndex(null);
  };

  const savePickerColor = () => {
    if (colorPickerIndex !== null) {
      updateColor(colorPickerIndex, 'hexCode', pickerHex.toUpperCase());
    }
    closeColorPicker();
  };

  const submitForm = async () => {
    const imageToUpload =
      selectedImageAsset !== undefined ? selectedImageAsset : selectedImage;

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

    if (requireImage && !imageToUpload && !existingImageUrl) {
      Alert.alert('Image required', 'Please select a design image.');
      return;
    }

    const colors = colorGuide
      .map((color) => ({
        colorName: color.colorName.trim(),
        code: color.code.trim(),
        hexCode: color.hexCode.trim().toUpperCase(),
      }))
      .filter((color) => color.colorName || color.code || color.hexCode);

    if (
      colors.some(
        (color) =>
          !color.colorName ||
          !color.code ||
          !isValidHexColor(color.hexCode)
      )
    ) {
      Alert.alert(
        'Incomplete color',
        'Each color needs a name, thread code, and valid HEX color. Remove any empty rows.'
      );
      return;
    }

    const formData = new FormData();
    if (imageToUpload) {
      const cleanUri = imageToUpload.uri.split('?')[0];
      const extension = cleanUri.split('.').pop()?.toLowerCase() || 'jpg';
      const mimeType =
        imageToUpload.mimeType ||
        `image/${extension === 'jpg' ? 'jpeg' : extension}`;
      // @ts-expect-error React Native FormData accepts local file descriptors.
      formData.append('image', {
        uri: imageToUpload.uri,
        name: imageToUpload.fileName || `design-${Date.now()}.${extension}`,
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

  const imageToPreview =
    selectedImageAsset !== undefined ? selectedImageAsset : selectedImage;
  const imageUri = imageToPreview?.uri || existingImageUrl;

  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoiding}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom:
              144 + (keyboardHeight > 0 ? 32 : 0),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(event) => {
          scrollOffsetRef.current = event.nativeEvent.contentOffset.y;
        }}
      >
        <AdminGlassCard>
        <AdminPressable
          accessibilityRole="button"
          accessibilityLabel="Choose design image"
          onPress={() => {
            if (onPickImage) {
              onPickImage();
            } else {
              void pickImage();
            }
          }}
          disabled={loading}
          style={styles.imagePicker}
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
        </AdminPressable>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Title *</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Design title"
            ref={(input) => {
              registerInput('title', input);
            }}
            onFocus={() => focusInput('title')}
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
            ref={(input) => {
              registerInput('stitchCount', input);
            }}
            onFocus={() => focusInput('stitchCount')}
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
              ref={(input) => {
                registerInput('width', input);
              }}
              onFocus={() => focusInput('width')}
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
              ref={(input) => {
                registerInput('height', input);
              }}
              onFocus={() => focusInput('height')}
              editable={!loading}
            />
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Color Guide</Text>
          <AdminPressable
            accessibilityRole="button"
            onPress={addColor}
            disabled={loading}
            style={styles.addColorButton}
          >
            <Text style={styles.addColorText}>+ Add Color</Text>
          </AdminPressable>
        </View>
        <Text style={styles.colorGuideHelp}>
          Each color requires a name, thread code, and HEX value.
        </Text>

        {colorGuide.map((color, index) => (
          <View key={`color-${index}`} style={styles.colorItem}>
            <View style={styles.colorRow}>
              <Text style={styles.colorIndex}>{index + 1}.</Text>
              <TextInput
                style={[styles.input, styles.colorInput]}
                value={color.colorName}
                onChangeText={(value) => updateColor(index, 'colorName', value)}
                placeholder="Color name"
                ref={(input) => {
                  registerInput(`color-${index}-name`, input);
                }}
                onFocus={() => focusInput(`color-${index}-name`)}
                editable={!loading}
              />
              <TextInput
                style={[styles.input, styles.colorInput]}
                value={color.code}
                onChangeText={(value) => updateColor(index, 'code', value)}
                placeholder="Thread code"
                autoCapitalize="characters"
                ref={(input) => {
                  registerInput(`color-${index}-code`, input);
                }}
                onFocus={() => focusInput(`color-${index}-code`)}
                editable={!loading}
              />
              <AdminPressable
                accessibilityRole="button"
                accessibilityLabel={`Remove color ${index + 1}`}
                onPress={() => removeColor(index)}
                disabled={loading}
                hitSlop={8}
                style={styles.removeColorButton}
              >
                <Text style={styles.removeColorText}>×</Text>
              </AdminPressable>
            </View>
            <View style={styles.hexRow}>
              <View
                style={[
                  styles.hexSwatch,
                  {
                    backgroundColor: isValidHexColor(color.hexCode)
                      ? getSwatchColor(color)
                      : theme.colors.canvas,
                  },
                ]}
              />
              <TextInput
                style={[styles.input, styles.hexInput]}
                value={color.hexCode}
                onChangeText={(value) => updateColor(index, 'hexCode', value)}
                placeholder="HEX color (e.g. #A1B2C3)"
                autoCapitalize="characters"
                maxLength={7}
                ref={(input) => {
                  registerInput(`color-${index}-hex`, input);
                }}
                onFocus={() => focusInput(`color-${index}-hex`)}
                editable={!loading}
              />
              <AdminPressable
                accessibilityRole="button"
                accessibilityLabel={`Choose HEX color for row ${index + 1}`}
                onPress={() => openColorPicker(index)}
                disabled={loading}
                style={styles.pickColorButton}
              >
                <Text style={styles.pickColorText}>Pick</Text>
              </AdminPressable>
            </View>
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
            ref={(input) => {
              registerInput('notes', input);
            }}
            onFocus={() => focusInput('notes')}
            editable={!loading}
          />
        </View>

        <AdminPressable
          accessibilityRole="button"
          style={styles.submitButton}
          onPress={() => void submitForm()}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={theme.colors.onPrimary} />
          ) : (
            <Text style={styles.submitButtonText}>{submitLabel}</Text>
          )}
        </AdminPressable>
        </AdminGlassCard>
      </ScrollView>

      <Modal
        visible={colorPickerIndex !== null}
        transparent
        animationType="fade"
        onRequestClose={closeColorPicker}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.pickerModal}>
            <Text style={styles.pickerTitle}>Choose thread color</Text>
            <ColorPicker
              value={pickerHex}
              onChangeJS={({ hex }) => setPickerHex(hex.toUpperCase())}
              colorAnnouncementFormat="hex"
              style={styles.colorPicker}
            >
              <Panel1 style={styles.colorPickerPanel} />
              <HueSlider style={styles.hueSlider} />
            </ColorPicker>
            <View style={styles.pickerPreviewRow}>
              <View
                style={[
                  styles.hexSwatch,
                  { backgroundColor: pickerHex },
                ]}
              />
              <Text style={styles.pickerHexText}>{pickerHex}</Text>
            </View>
            <View style={styles.pickerActions}>
              <AdminPressable
                accessibilityRole="button"
                onPress={closeColorPicker}
                style={styles.pickerCancelButton}
              >
                <Text style={styles.pickerCancelText}>Cancel</Text>
              </AdminPressable>
              <AdminPressable
                accessibilityRole="button"
                onPress={savePickerColor}
                style={styles.pickerSaveButton}
              >
                <Text style={styles.pickerSaveText}>Use color</Text>
              </AdminPressable>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoiding: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: {
    flexGrow: 1,
    padding: theme.spacing.md,
  },
  imagePicker: {
    height: 210,
    overflow: 'hidden',
    marginBottom: theme.spacing.xl,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.canvas,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
  },
  preview: {
    width: '100%',
    height: '100%',
    backgroundColor: theme.colors.surface,
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    borderStyle: 'dashed',
    borderRadius: theme.radius.lg,
  },
  imageIcon: {
    color: theme.colors.primary,
    fontSize: 36,
  },
  imagePlaceholderText: {
    marginTop: 6,
    color: theme.colors.slate,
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
    backgroundColor: 'rgba(26,26,26,0.65)',
  },
  changeImageText: {
    color: theme.colors.onPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    marginBottom: 7,
    color: theme.colors.charcoal,
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.canvas,
    color: theme.colors.ink,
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
    color: theme.colors.ink,
    fontSize: 17,
    fontWeight: '700',
  },
  colorGuideHelp: {
    marginTop: -4,
    marginBottom: 12,
    color: theme.colors.steel,
    fontSize: 12,
  },
  addColorButton: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
  },
  addColorText: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  colorItem: {
    marginBottom: 14,
  },
  colorIndex: {
    width: 22,
    color: theme.colors.charcoal,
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
  hexRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 8,
    marginLeft: 29,
  },
  hexSwatch: {
    width: 30,
    height: 30,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: 15,
  },
  hexInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 42,
  },
  pickColorButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
  },
  pickColorText: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(26,26,26,0.5)',
  },
  pickerModal: {
    padding: 18,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.canvas,
  },
  pickerTitle: {
    marginBottom: 16,
    color: theme.colors.ink,
    fontSize: 18,
    fontWeight: '700',
  },
  colorPicker: {
    width: '100%',
  },
  colorPickerPanel: {
    height: 190,
    marginBottom: 14,
    borderRadius: 10,
  },
  hueSlider: {
    height: 34,
    borderRadius: 17,
  },
  pickerPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
  },
  pickerHexText: {
    color: theme.colors.charcoal,
    fontSize: 15,
    fontWeight: '600',
  },
  pickerActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 20,
  },
  pickerCancelButton: {
    minHeight: 42,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: theme.colors.surface,
  },
  pickerCancelText: {
    color: theme.colors.slate,
    fontSize: 14,
    fontWeight: '600',
  },
  pickerSaveButton: {
    minHeight: 42,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: theme.colors.primary,
  },
  pickerSaveText: {
    color: theme.colors.onPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  removeColorButton: {
    width: 32,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeColorText: {
    color: theme.colors.brandError,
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
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  submitButtonText: {
    color: theme.colors.onPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
});
