import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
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
import StitchRenderer, {
  STITCH_COLOR_PALETTE,
  type StitchBounds,
  type StitchPoint,
} from '../../components/StitchRenderer';
import { theme } from '../../constants/theme';

const PARSE_DST_URL = 'http://192.168.1.6:5001/parse-dst';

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

function ZoomableStitchPreview({
  design,
}: {
  design: ParsedDstResponse;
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
    <View style={styles.previewCard}>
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
            />
          </Animated.View>
        </View>
      </GestureDetector>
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
  const [isParsing, setIsParsing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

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
                  <View key={index} style={styles.legendItem}>
                    <View
                      style={[
                        styles.legendSwatch,
                        {
                          backgroundColor:
                            STITCH_COLOR_PALETTE[
                              index % STITCH_COLOR_PALETTE.length
                            ],
                        },
                      ]}
                    />
                    <Text style={styles.legendText}>
                      Color {index + 1}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
            <ZoomableStitchPreview design={parsedDesign} />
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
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
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderRadius: theme.radius.full,
  },
  legendText: {
    color: theme.colors.steel,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.caption,
  },
  previewCard: {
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
});
