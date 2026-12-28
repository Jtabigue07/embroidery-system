import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Design } from '../services/designService';
import { theme } from '../constants/theme';

type TrendingCardProps = {
  design: Design;
  onPress: () => void;
  width?: number;
};

export default function TrendingCard({
  design,
  onPress,
  width = 200,
}: TrendingCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${design.title}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { width },
        pressed && styles.pressed,
      ]}
    >
      {design.imageUrl ? (
        <Image
          source={{ uri: design.imageUrl }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.placeholder]}>
          <Feather name="image" size={36} color={theme.colors.primary} />
        </View>
      )}

      {/* Dark gradient at bottom for legibility */}
      <LinearGradient
        colors={theme.gradients.hero}
        style={styles.gradient}
        pointerEvents="none"
      />

      {/* Top-left badge */}
      <View style={styles.badge}>
        <Text style={styles.badgeText}>Design</Text>
      </View>

      {/* Bottom info */}
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {design.title}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {design.stitchCount.toLocaleString()} stitches
        </Text>
        <View style={styles.metrics}>
          <View style={styles.metric}>
            <Feather name="heart" size={12} color={theme.colors.onDark} />
            <Text style={styles.metricText}>
              {design.colorGuide?.length ?? 0} colors
            </Text>
          </View>
          <View style={styles.metric}>
            <Feather name="maximize" size={11} color={theme.colors.onDark} />
            <Text style={styles.metricText}>
              {design.width}×{design.height}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 260,
    borderRadius: theme.radius.xl,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
    ...theme.shadows.card,
  },
  pressed: {
    opacity: 0.85,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '55%',
  },
  badge: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  badgeText: {
    color: theme.colors.onPrimary,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.microUppercase,
    letterSpacing: 0.3,
  },
  info: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 14,
  },
  title: {
    color: theme.colors.onDark,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.bodySmall,
  },
  subtitle: {
    marginTop: 2,
    color: theme.colors.onDarkMuted,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.micro,
  },
  metrics: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  metric: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricText: {
    color: theme.colors.onDark,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.microUppercase,
  },
});