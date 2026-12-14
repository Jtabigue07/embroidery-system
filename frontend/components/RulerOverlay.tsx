import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../constants/theme';

type RulerOverlayProps = {
  visible: boolean;
  width: number;
  height: number;
};

function formatMillimeters(value: number) {
  return Number(value.toFixed(1)).toString();
}

export default function RulerOverlay({
  visible,
  width,
  height,
}: RulerOverlayProps) {
  if (!visible) return null;

  const widthLabel = formatMillimeters(width);
  const heightLabel = formatMillimeters(height);

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <View style={styles.widthLabelContainer}>
        <Text style={styles.dimensionLabel}>{widthLabel} mm</Text>
      </View>
      <View style={styles.horizontalLine} />
      <Feather name="arrow-left" size={14} color={theme.colors.primary} style={styles.leftArrow} />
      <Feather name="arrow-right" size={14} color={theme.colors.primary} style={styles.rightArrow} />

      <View style={styles.verticalLine} />
      <Feather name="arrow-up" size={14} color={theme.colors.primary} style={styles.topArrow} />
      <Feather name="arrow-down" size={14} color={theme.colors.primary} style={styles.bottomArrow} />
      <Text style={[styles.dimensionLabel, styles.heightLabel]}>
        {heightLabel} mm
      </Text>

      <Text style={styles.actualSizeBadge}>
        Actual Size: {widthLabel} × {heightLabel} mm
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 1,
  },
  widthLabelContainer: {
    position: 'absolute',
    top: 3,
    right: 0,
    left: 0,
    alignItems: 'center',
  },
  dimensionLabel: {
    overflow: 'hidden',
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: 2,
    borderRadius: theme.radius.sm,
    backgroundColor: '#FFFFFFE6',
    color: theme.colors.primary,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.caption,
  },
  horizontalLine: {
    position: 'absolute',
    top: 31,
    right: 17,
    left: 27,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.colors.primary,
  },
  leftArrow: {
    position: 'absolute',
    top: 24,
    left: 13,
  },
  rightArrow: {
    position: 'absolute',
    top: 24,
    right: 3,
  },
  verticalLine: {
    position: 'absolute',
    top: 47,
    bottom: 37,
    left: 20,
    borderLeftWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.colors.primary,
  },
  topArrow: {
    position: 'absolute',
    top: 37,
    left: 13,
  },
  bottomArrow: {
    position: 'absolute',
    bottom: 27,
    left: 13,
  },
  heightLabel: {
    position: 'absolute',
    top: '50%',
    left: 28,
    transform: [{ translateY: -10 }],
  },
  actualSizeBadge: {
    position: 'absolute',
    right: theme.spacing.xs,
    bottom: theme.spacing.xs,
    overflow: 'hidden',
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radius.sm,
    backgroundColor: '#FFFFFFE6',
    color: theme.colors.primary,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.micro,
  },
});
