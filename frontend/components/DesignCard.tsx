import { Feather } from '@expo/vector-icons';
import { isAxiosError } from 'axios';
import { memo, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { Design } from '../services/designService';
import { toggleFavorite } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { getSwatchColor } from '../utils/designColors';
import { theme } from '../constants/theme';
import HeartButton from './HeartButton';

type DesignCardProps = {
  design: Design;
  onPress: () => void;
  glass?: boolean;
  showFavorite?: boolean;
};

function DesignCardComponent({
  design,
  onPress,
  glass = false,
  showFavorite = true,
}: DesignCardProps) {
  const { user, updateFavorites } = useAuth();
  const [imageFailed, setImageFailed] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const isFavorite = Boolean(user?.favorites?.includes(design._id));

  // ---- Press scale animation ----
  const scale = useSharedValue(1);
  const animatedCardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.set(withTiming(0.97, { duration: 100 }));
  };

  const handlePressOut = () => {
    scale.set(withSpring(1, {
      damping: 14,
      stiffness: 220,
      mass: 0.6,
    }));
  };

  const handleToggleFavorite = async () => {
    if (!user || isUpdating) return;

    setIsUpdating(true);
    try {
      const result = await toggleFavorite(design._id);
      updateFavorites(result.favorites);
    } catch (error) {
      const message = isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      Alert.alert(
        'Unable to update favorite',
        message || 'Please try again.'
      );
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <View style={styles.cardWrap}>
      {/* Card body */}
      <Animated.View style={animatedCardStyle}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View ${design.title}`}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          android_ripple={{ color: 'rgba(233,30,99,0.12)' }}
          style={({ pressed }) => [
            styles.card,
            glass && styles.glassCard,
            glass && Platform.OS !== 'ios' && styles.glassCardAndroid,
            pressed && styles.cardPressed,
          ]}
        >
          {glass && Platform.OS === 'ios' ? (
            <BlurView
              intensity={38}
              tint="light"
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          {glass ? (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                styles.glassTint,
                Platform.OS !== 'ios' && styles.glassTintAndroid,
              ]}
            />
          ) : null}
          {design.imageUrl && !imageFailed ? (
            <Image
              source={{ uri: design.imageUrl }}
              style={styles.image}
              resizeMode="cover"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <View style={[styles.image, styles.imagePlaceholder]}>
              <Feather name="image" size={24} color={theme.colors.primary} />
            </View>
          )}

          <View
            style={[
              styles.details,
              !showFavorite && styles.detailsWithoutFavorite,
            ]}
          >
            <Text style={styles.title} numberOfLines={1}>
              {design.title}
            </Text>
            <Text style={styles.meta}>
              {design.stitchCount.toLocaleString()} stitches
            </Text>
            <Text style={styles.meta}>
              {design.width} × {design.height} mm
            </Text>

            <View style={styles.swatches}>
              {design.colorGuide.slice(0, 5).map((color, index) => (
                <View
                  key={`${color.code}-${index}`}
                  style={[
                    styles.swatch,
                    { backgroundColor: getSwatchColor(color) },
                    color.hexCode?.toUpperCase() === '#FFFFFF' &&
                      styles.whiteSwatch,
                  ]}
                />
              ))}
              {design.colorGuide.length > 5 ? (
                <Text style={styles.moreColors}>
                  +{design.colorGuide.length - 5}
                </Text>
              ) : null}
            </View>
          </View>
        </Pressable>
      </Animated.View>

      {showFavorite ? (
        <View style={styles.heartWrap} pointerEvents="box-none">
          <HeartButton
            isFavorite={isFavorite}
            loading={isUpdating}
            onPress={handleToggleFavorite}
            size={16}
            style={styles.heartButton}
          />
        </View>
      ) : null}
    </View>
  );
}

const DesignCard = memo(DesignCardComponent);
export default DesignCard;

const styles = StyleSheet.create({
  cardWrap: {
    position: 'relative',
    marginBottom: 12,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.canvas,
    overflow: 'hidden',
    ...theme.shadows.card,
  },
  glassCard: {
    position: 'relative',
    backgroundColor: 'rgba(255,255,255,0.66)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.65)',
  },
  glassCardAndroid: {
    backgroundColor: 'rgba(255,255,255,0.86)',
  },
  glassTint: {
    backgroundColor: 'rgba(255,255,255,0.34)',
  },
  glassTintAndroid: {
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  cardPressed: {
    opacity: 0.92,
  },
  image: {
    width: 84,
    height: 84,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    flex: 1,
    marginLeft: 12,
    paddingRight: 36,
  },
  detailsWithoutFavorite: {
    paddingRight: 0,
  },
  title: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.bodySmall,
  },
  meta: {
    marginTop: 2,
    color: theme.colors.stone,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.micro,
  },
  swatches: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    height: 16,
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.hairline,
  },
  whiteSwatch: {
    borderColor: theme.colors.steel,
  },
  moreColors: {
    marginLeft: 2,
    color: theme.colors.stone,
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.microUppercase,
  },
  heartWrap: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 10,
    elevation: 6,
  },
  heartButton: {
    width: 34,
    height: 34,
  },
});