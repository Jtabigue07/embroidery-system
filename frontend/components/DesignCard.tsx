import { Feather } from '@expo/vector-icons';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { Design } from '../services/designService';
import { toggleFavorite } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { getSwatchColor } from '../utils/designColors';
import { theme } from '../constants/theme';

type DesignCardProps = {
  design: Design;
  onPress: () => void;
};

export default function DesignCard({ design, onPress }: DesignCardProps) {
  const { user, updateFavorites } = useAuth();
  const [imageFailed, setImageFailed] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const isFavorite = Boolean(user?.favorites?.includes(design._id));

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
      {/* Main card body — navigates to detail */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View ${design.title}`}
        onPress={onPress}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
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

        <View style={styles.details}>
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

      {/* Heart — sibling of card Pressable, absolutely positioned, zIndex above */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          isFavorite ? 'Remove from favorites' : 'Add to favorites'
        }
        accessibilityState={{ selected: isFavorite }}
        disabled={isUpdating}
        onPress={(event) => {
          event.stopPropagation?.();
          void handleToggleFavorite();
        }}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        style={({ pressed }) => [
          styles.heart,
          pressed && styles.heartPressed,
        ]}
      >
        {isUpdating ? (
          <ActivityIndicator size="small" color={theme.colors.primary} />
        ) : (
          <Feather
            name="heart"
            size={16}
            color={theme.colors.primary}
            style={!isFavorite && styles.heartOutline}
          />
        )}
      </Pressable>
    </View>
  );
}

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
    ...theme.shadows.card,
  },
  pressed: {
    opacity: 0.85,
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
    paddingRight: 36, // room for heart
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
  heart: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: theme.colors.primarySoft,
    zIndex: 10,
    elevation: 6,
  },
  heartPressed: {
    opacity: 0.7,
  },
  heartOutline: {
    opacity: 0.6,
  },
});