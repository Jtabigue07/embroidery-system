import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library/legacy';
import * as Print from 'expo-print';
import { useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { useRef, useState, type RefObject } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewInstance,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
} from 'react-native-gesture-handler';
import { scheduleOnUI } from 'react-native-worklets';
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import ColorPickerModal from '../../components/ColorPickerModal';
import RulerOverlay from '../../components/RulerOverlay';
import StitchRenderer, {
  STITCH_COLOR_PALETTE,
  type StitchBounds,
  type StitchPoint,
} from '../../components/StitchRenderer';
import { theme } from '../../constants/theme';

const PARSE_DST_URL =
  process.env.EXPO_PUBLIC_DST_PARSER_URL ||
  'https://embroidery-system-zlpa.vercel.app/parse-dst';

type ParsedDstResponse = {
  success: true;
  stitches: StitchPoint[];
  colorBlocks?: StitchPoint[][];
  stitch_count: number;
  color_changes?: number;
  width: number;
  height: number;
  bounds: StitchBounds;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isStitchPoint(value: unknown): value is StitchPoint {
  return (
    isRecord(value) &&
    isFiniteNumber(value.x) &&
    isFiniteNumber(value.y) &&
    isFiniteNumber(value.cmd)
  );
}

function isParsedDstResponse(value: unknown): value is ParsedDstResponse {
  if (
    !isRecord(value) ||
    value.success !== true ||
    !Array.isArray(value.stitches) ||
    !value.stitches.every(isStitchPoint) ||
    !isFiniteNumber(value.stitch_count) ||
    !isFiniteNumber(value.width) ||
    !isFiniteNumber(value.height) ||
    !isRecord(value.bounds)
  ) {
    return false;
  }

  if (
    value.colorBlocks !== undefined &&
    (!Array.isArray(value.colorBlocks) ||
      !value.colorBlocks.every(
        (block) => Array.isArray(block) && block.every(isStitchPoint)
      ))
  ) {
    return false;
  }

  if (
    value.color_changes !== undefined &&
    !isFiniteNumber(value.color_changes)
  ) {
    return false;
  }

  const { minX, minY, maxX, maxY } = value.bounds;
  return (
    isFiniteNumber(minX) &&
    isFiniteNumber(minY) &&
    isFiniteNumber(maxX) &&
    isFiniteNumber(maxY)
  );
}

function getParserError(payload: unknown, status: number) {
  if (isRecord(payload) && typeof payload.error === 'string') {
    return payload.error;
  }
  return `The parser request failed (HTTP ${status}).`;
}

type ExportAction = 'save' | 'share' | 'print';

function ZoomableStitchPreview({
  design,
  previewRef,
  enable3D,
  customColors,
  showRuler,
}: {
  design: ParsedDstResponse;
  previewRef: RefObject<ViewInstance | null>;
  enable3D: boolean;
  customColors: string[];
  showRuler: boolean;
}) {
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const panStartX = useSharedValue(0);
  const panStartY = useSharedValue(0);
  const viewportWidth = useSharedValue(0);
  const viewportHeight = useSharedValue(0);
  const [isZoomed, setIsZoomed] = useState(false);

  useAnimatedReaction(
    () => scale.value > 1.01,
    (zoomed, previousZoomed) => {
      if (zoomed !== previousZoomed) {
        runOnJS(setIsZoomed)(zoomed);
      }
    }
  );

  const pinchGesture = Gesture.Pinch()
    .onUpdate((event) => {
      scale.value = Math.min(5, Math.max(1, savedScale.value * event.scale));
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      if (scale.value <= 1.01) {
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
      }
    });

  const panGesture = Gesture.Pan()
    .maxPointers(1)
    .onStart(() => {
      panStartX.value = translateX.value;
      panStartY.value = translateY.value;
    })
    .onUpdate((event) => {
      if (scale.value <= 1.01) return;

      const maxTranslateX =
        (viewportWidth.value * (scale.value - 1)) / 2;
      const maxTranslateY =
        (viewportHeight.value * (scale.value - 1)) / 2;

      translateX.value = Math.max(
        -maxTranslateX,
        Math.min(maxTranslateX, panStartX.value + event.translationX)
      );
      translateY.value = Math.max(
        -maxTranslateY,
        Math.min(maxTranslateY, panStartY.value + event.translationY)
      );
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      scale.value = withTiming(1);
      savedScale.value = 1;
      translateX.value = withTiming(0);
      translateY.value = withTiming(0);
    });

  const previewGesture = Gesture.Simultaneous(
    pinchGesture,
    panGesture,
    doubleTapGesture
  );

  const animatedContentStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const resetView = () => {
    scheduleOnUI(() => {
      'worklet';
      scale.value = withTiming(1);
      savedScale.value = 1;
      translateX.value = withTiming(0);
      translateY.value = withTiming(0);
    });
  };

  return (
    <View
      ref={previewRef}
      collapsable={false}
      style={styles.previewCard}
    >
      <GestureDetector gesture={previewGesture}>
        <View
          style={styles.gestureViewport}
          onLayout={(event) => {
            viewportWidth.value = event.nativeEvent.layout.width;
            viewportHeight.value = event.nativeEvent.layout.height;
          }}
        >
          <Animated.View
            style={[styles.zoomContent, animatedContentStyle]}
          >
            <StitchRenderer
              colorBlocks={design.colorBlocks ?? []}
              width={design.width}
              height={design.height}
              bounds={design.bounds}
              enable3D={enable3D}
              customColors={customColors}
            />
          </Animated.View>
        </View>
      </GestureDetector>
      <RulerOverlay
        visible={showRuler}
        width={design.width}
        height={design.height}
      />
      {isZoomed ? (
        <Pressable
          accessibilityRole="button"
          onPress={resetView}
          style={styles.resetViewButton}
        >
          <Feather name="maximize-2" size={14} color={theme.colors.ink} />
          <Text style={styles.resetViewText}>Reset View</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function DstTestScreen() {
  const router = useRouter();
  const [parsedDesign, setParsedDesign] =
    useState<ParsedDstResponse | null>(null);
  const [enable3D, setEnable3D] = useState(true);
  const [showRuler, setShowRuler] = useState(false);
  const [customColors, setCustomColors] = useState<string[]>([]);
  const [activeColorIndex, setActiveColorIndex] = useState<number | null>(null);
  const [isColorModalVisible, setIsColorModalVisible] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeExport, setActiveExport] = useState<ExportAction | null>(null);
  const previewRef = useRef<ViewInstance>(null);

  const capturePreview = async () => {
    if (!previewRef.current) {
      throw new Error('The stitch preview is not ready to capture.');
    }

    return captureRef(previewRef.current, {
      format: 'png',
      quality: 1,
      result: 'tmpfile',
    });
  };

  const runExport = async (
    action: ExportAction,
    task: () => Promise<void>
  ) => {
    setActiveExport(action);
    try {
      await task();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'An unexpected error occurred.';
      const actionLabel =
        action === 'save' ? 'save' : action === 'share' ? 'share' : 'print';
      Alert.alert(`Unable to ${actionLabel} preview`, message);
    } finally {
      setActiveExport(null);
    }
  };

  const savePreview = () =>
    runExport('save', async () => {
      const permission = await MediaLibrary.requestPermissionsAsync(true);
      if (!permission.granted) {
        Alert.alert(
          'Permission required',
          'Allow photo library access to save the stitch preview.'
        );
        return;
      }

      const uri = await capturePreview();
      await MediaLibrary.saveToLibraryAsync(uri);
      Alert.alert('Image saved', 'The stitch preview was saved to your gallery.');
    });

  const sharePreview = () =>
    runExport('share', async () => {
      if (!(await Sharing.isAvailableAsync())) {
        throw new Error('Sharing is not available on this device.');
      }

      const uri = await capturePreview();
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: 'Share stitch preview',
      });
    });

  const printPreview = () =>
    runExport('print', async () => {
      if (!parsedDesign) {
        throw new Error('Parse a DST file before printing its preview.');
      }

      const uri = await capturePreview();
      const imageSource = uri
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;');
      const stats = `${parsedDesign.stitch_count.toLocaleString()} stitches · ${parsedDesign.width} × ${parsedDesign.height} mm · ${colorChanges} color changes`;
      const html = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <style>
              body { font-family: sans-serif; padding: 24px; text-align: center; }
              h1 { font-size: 20px; }
              p { color: #555; }
              img { display: block; width: 100%; max-height: 80vh; object-fit: contain; }
            </style>
          </head>
          <body>
            <h1>DST Stitch Preview</h1>
            <p>${stats}</p>
            <img src="${imageSource}" alt="Embroidery stitch preview" />
          </body>
        </html>
      `;

      await Print.printAsync({ html });
    });

  const pickAndParseFile = async () => {
    setErrorMessage('');

    let result: DocumentPicker.DocumentPickerResult;
    try {
      result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: false,
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to select a file.'
      );
      return;
    }

    if (result.canceled) return;

    const selectedFile = result.assets[0];
    if (
      !selectedFile ||
      !selectedFile.name.toLowerCase().endsWith('.dst')
    ) {
      setErrorMessage('Please choose a .dst embroidery file.');
      return;
    }

    setParsedDesign(null);
    setCustomColors([]);
    setActiveColorIndex(null);
    setIsParsing(true);

    try {
      const cacheDirectory = FileSystem.cacheDirectory;
      if (!cacheDirectory) {
        throw new Error('Unable to access the app cache directory.');
      }

      const safeUri = `${cacheDirectory}upload_${Date.now()}.dst`;
      await FileSystem.copyAsync({
        from: selectedFile.uri,
        to: safeUri,
      });

      const uploadResponse = await FileSystem.uploadAsync(
        PARSE_DST_URL,
        safeUri,
        {
          httpMethod: 'POST',
          uploadType: FileSystem.FileSystemUploadType.MULTIPART,
          fieldName: 'file',
          mimeType: selectedFile.mimeType || 'application/octet-stream',
          headers: {
            Accept: 'application/json',
          },
        }
      );

      let result: unknown;
      try {
        result = JSON.parse(uploadResponse.body);
      } catch {
        throw new Error('The parser returned an invalid response.');
      }

      if (uploadResponse.status < 200 || uploadResponse.status >= 300) {
        throw new Error(getParserError(result, uploadResponse.status));
      }

      if (!isParsedDstResponse(result)) {
        throw new Error('The parser returned invalid stitch data.');
      }

      setActiveColorIndex((result.colorBlocks?.length ?? 0) > 0 ? 0 : null);
      setParsedDesign(result);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to parse the selected DST file.'
      );
    } finally {
      setIsParsing(false);
    }
  };

  const colorBlocks = parsedDesign?.colorBlocks ?? [];
  const colorChanges =
    parsedDesign?.color_changes ?? Math.max(colorBlocks.length - 1, 0);
  const activeColor =
    activeColorIndex === null
      ? STITCH_COLOR_PALETTE[0]
      : customColors[activeColorIndex] ??
        STITCH_COLOR_PALETTE[
          activeColorIndex % STITCH_COLOR_PALETTE.length
        ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headingRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to profile"
            onPress={() => router.replace('/(user)/profile')}
            style={styles.backButton}
          >
            <Feather name="arrow-left" size={20} color={theme.colors.ink} />
          </Pressable>
          <Text style={styles.heading}>DST Stitch Preview</Text>
          <Feather name="scissors" size={22} color={theme.colors.primary} />
        </View>
        <Text style={styles.description}>
          Select an embroidery .dst file to parse and preview its stitches.
        </Text>

        <Pressable
          accessibilityRole="button"
          disabled={isParsing}
          onPress={() => void pickAndParseFile()}
          style={({ pressed }) => [
            styles.pickButton,
            (pressed || isParsing) && styles.buttonPressed,
          ]}
        >
          {isParsing ? (
            <ActivityIndicator color={theme.colors.onPrimary} />
          ) : (
            <Feather name="upload" size={19} color={theme.colors.onPrimary} />
          )}
          <Text style={styles.pickButtonText}>
            {isParsing ? 'Parsing file...' : 'Choose DST file'}
          </Text>
        </Pressable>

        {errorMessage ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {errorMessage}
          </Text>
        ) : null}

        {parsedDesign ? (
          <>
            <Text style={styles.resultSummary}>
              {parsedDesign.stitch_count.toLocaleString()} stitches
              {'  ·  '}
              {parsedDesign.width} × {parsedDesign.height} mm
              {'  ·  '}
              {colorChanges} color changes
            </Text>
            {colorBlocks.length > 0 ? (
              <View style={styles.legend}>
                {colorBlocks.map((_, index) => (
                  <Pressable
                    key={index}
                    accessibilityRole="button"
                    accessibilityLabel={`Select Color ${index + 1}`}
                    accessibilityState={{
                      selected: activeColorIndex === index,
                    }}
                    onPress={() => setActiveColorIndex(index)}
                    style={[
                      styles.legendItem,
                      activeColorIndex === index && styles.legendItemActive,
                    ]}
                  >
                    <View
                      style={[
                        styles.legendSwatch,
                        {
                          backgroundColor:
                            customColors[index] ??
                            STITCH_COLOR_PALETTE[
                              index % STITCH_COLOR_PALETTE.length
                            ],
                        },
                      ]}
                    />
                    <Text style={styles.legendText}>
                      Color {index + 1}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            {colorBlocks.length > 0 ? (
              <View style={styles.legendActions}>
                <Text style={styles.activeColorLabel}>
                  {activeColorIndex === null
                    ? 'Select a color block'
                    : `Selected: Color ${activeColorIndex + 1}`}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  disabled={customColors.length === 0}
                  onPress={() => setCustomColors([])}
                  style={({ pressed }) => [
                    styles.resetColorsButton,
                    customColors.length === 0 &&
                      styles.resetColorsButtonDisabled,
                    pressed && styles.exportButtonPressed,
                  ]}
                >
                  <Text style={styles.resetColorsText}>Reset Colors</Text>
                </Pressable>
              </View>
            ) : null}
            <ZoomableStitchPreview
              design={parsedDesign}
              previewRef={previewRef}
              enable3D={enable3D}
              customColors={customColors}
              showRuler={showRuler}
            />
            {!enable3D ? (
              <Text style={styles.renderingIndicator}>
                3D effect off · simplified preview
              </Text>
            ) : null}
            <View style={styles.previewTools}>
              <View style={styles.previewToggleRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`3D effect ${enable3D ? 'on' : 'off'}`}
                  accessibilityState={{ selected: enable3D }}
                  onPress={() => setEnable3D((enabled) => !enabled)}
                  style={({ pressed }) => [
                    styles.toggle3DButton,
                    enable3D
                      ? styles.toggle3DButtonActive
                      : styles.toggle3DButtonInactive,
                    pressed && styles.exportButtonPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.toggle3DButtonText,
                      enable3D
                        ? styles.toggle3DButtonTextActive
                        : styles.toggle3DButtonTextInactive,
                    ]}
                  >
                    3D
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Ruler ${showRuler ? 'on' : 'off'}`}
                  accessibilityState={{ selected: showRuler }}
                  onPress={() => setShowRuler((visible) => !visible)}
                  style={({ pressed }) => [
                    styles.rulerButton,
                    showRuler
                      ? styles.rulerButtonActive
                      : styles.rulerButtonInactive,
                    pressed && styles.exportButtonPressed,
                  ]}
                >
                  <MaterialCommunityIcons
                    name="ruler"
                    size={18}
                    color={
                      showRuler ? theme.colors.onPrimary : theme.colors.ink
                    }
                  />
                  <Text
                    style={[
                      styles.toggle3DButtonText,
                      showRuler
                        ? styles.toggle3DButtonTextActive
                        : styles.toggle3DButtonTextInactive,
                    ]}
                  >
                    Ruler
                  </Text>
                </Pressable>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  activeColorIndex === null
                    ? 'Select a color block before changing color'
                    : `Change Color ${activeColorIndex + 1}`
                }
                disabled={activeColorIndex === null}
                onPress={() => setIsColorModalVisible(true)}
                style={({ pressed }) => [
                  styles.colorButton,
                  activeColorIndex === null &&
                    styles.colorButtonDisabled,
                  pressed && styles.exportButtonPressed,
                ]}
              >
                <Feather
                  name="droplet"
                  size={17}
                  color={theme.colors.onPrimary}
                />
                <Text style={styles.exportButtonText}>Change Color</Text>
              </Pressable>
            </View>
            <View style={styles.exportActions}>
              <Pressable
                accessibilityRole="button"
                disabled={activeExport !== null}
                onPress={() => void savePreview()}
                style={({ pressed }) => [
                  styles.exportButton,
                  (pressed || activeExport !== null) &&
                    styles.exportButtonPressed,
                ]}
              >
                {activeExport === 'save' ? (
                  <ActivityIndicator size="small" color={theme.colors.onPrimary} />
                ) : (
                  <Feather
                    name="download"
                    size={17}
                    color={theme.colors.onPrimary}
                  />
                )}
                <Text style={styles.exportButtonText}>
                  {activeExport === 'save' ? 'Saving' : 'Save'}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={activeExport !== null}
                onPress={() => void sharePreview()}
                style={({ pressed }) => [
                  styles.exportButton,
                  (pressed || activeExport !== null) &&
                    styles.exportButtonPressed,
                ]}
              >
                {activeExport === 'share' ? (
                  <ActivityIndicator size="small" color={theme.colors.onPrimary} />
                ) : (
                  <Feather
                    name="share-2"
                    size={17}
                    color={theme.colors.onPrimary}
                  />
                )}
                <Text style={styles.exportButtonText}>
                  {activeExport === 'share' ? 'Sharing' : 'Share'}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={activeExport !== null}
                onPress={() => void printPreview()}
                style={({ pressed }) => [
                  styles.exportButton,
                  (pressed || activeExport !== null) &&
                    styles.exportButtonPressed,
                ]}
              >
                {activeExport === 'print' ? (
                  <ActivityIndicator size="small" color={theme.colors.onPrimary} />
                ) : (
                  <Feather
                    name="printer"
                    size={17}
                    color={theme.colors.onPrimary}
                  />
                )}
                <Text style={styles.exportButtonText}>
                  {activeExport === 'print' ? 'Printing' : 'Print'}
                </Text>
              </Pressable>
            </View>
          </>
        ) : isParsing ? (
          <View style={styles.previewPlaceholder}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.placeholderText}>Parsing stitch data...</Text>
          </View>
        ) : (
          <View style={styles.previewPlaceholder}>
            <Feather name="image" size={32} color={theme.colors.muted} />
            <Text style={styles.placeholderText}>
              Your stitch preview will appear here.
            </Text>
          </View>
        )}
      </ScrollView>
      <ColorPickerModal
        visible={isColorModalVisible && activeColorIndex !== null}
        onClose={() => setIsColorModalVisible(false)}
        initialColor={activeColor}
        onSelectColor={(hex) => {
          if (activeColorIndex === null) return;
          setCustomColors((previous) => {
            const next = [...previous];
            next[activeColorIndex] = hex;
            return next;
          });
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
    zIndex: 2,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
  },
  heading: {
    flex: 1,
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.heading3,
  },
  description: {
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.lg,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    lineHeight: theme.fontSizes.bodySmall * theme.lineHeights.bodySmall,
  },
  pickButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.primary,
  },
  buttonPressed: {
    opacity: 0.78,
  },
  pickButtonText: {
    color: theme.colors.onPrimary,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.button,
  },
  error: {
    marginTop: theme.spacing.sm,
    color: theme.colors.brandError,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.bodySmall,
  },
  resultSummary: {
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
    color: theme.colors.ink,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.bodySmall,
    textAlign: 'center',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xxs,
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: theme.spacing.xxs,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: theme.radius.full,
  },
  legendItemActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primarySoft,
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderWidth: 1,
    borderColor: '#BDBDBD',
    borderRadius: theme.radius.full,
  },
  legendText: {
    color: theme.colors.steel,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.caption,
  },
  legendActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  activeColorLabel: {
    color: theme.colors.steel,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.caption,
  },
  resetColorsButton: {
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: theme.spacing.xxs,
  },
  resetColorsButtonDisabled: {
    opacity: 0.45,
  },
  resetColorsText: {
    color: theme.colors.primary,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.caption,
  },
  previewCard: {
    position: 'relative',
    width: '100%',
    height: 300,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.canvas,
  },
  gestureViewport: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  zoomContent: {
    width: '100%',
    height: '100%',
  },
  resetViewButton: {
    position: 'absolute',
    top: theme.spacing.sm,
    right: theme.spacing.sm,
    zIndex: 1,
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xxs,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.radius.full,
    backgroundColor: '#FFFFFFE6',
  },
  resetViewText: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.caption,
  },
  renderingIndicator: {
    marginTop: theme.spacing.xs,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.caption,
    textAlign: 'center',
  },
  previewPlaceholder: {
    minHeight: 300,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.lg,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.canvas,
  },
  placeholderText: {
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    textAlign: 'center',
  },
  previewTools: {
    gap: theme.spacing.xs,
    marginTop: theme.spacing.md,
  },
  previewToggleRow: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  toggle3DButton: {
    minHeight: 46,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xs,
    borderRadius: theme.radius.lg,
  },
  toggle3DButtonActive: {
    backgroundColor: theme.colors.primary,
  },
  toggle3DButtonInactive: {
    backgroundColor: '#E0E0E0',
  },
  toggle3DButtonText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.button,
  },
  toggle3DButtonTextActive: {
    color: theme.colors.onPrimary,
  },
  toggle3DButtonTextInactive: {
    color: theme.colors.ink,
  },
  colorButton: {
    minHeight: 46,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xxs,
    paddingHorizontal: theme.spacing.xs,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.primary,
  },
  colorButtonDisabled: {
    opacity: 0.55,
  },
  rulerButton: {
    minHeight: 46,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xxs,
    paddingHorizontal: theme.spacing.xs,
    borderRadius: theme.radius.lg,
  },
  rulerButtonActive: {
    backgroundColor: theme.colors.primary,
  },
  rulerButtonInactive: {
    backgroundColor: '#E0E0E0',
  },
  exportActions: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.xs,
  },
  exportButton: {
    minHeight: 46,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xxs,
    paddingHorizontal: theme.spacing.xs,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.primary,
  },
  exportButtonPressed: {
    opacity: 0.78,
  },
  exportButtonText: {
    color: theme.colors.onPrimary,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.button,
  },
});
