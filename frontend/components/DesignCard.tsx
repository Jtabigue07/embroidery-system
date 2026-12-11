import { FontAwesome6 } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { Design } from '../services/designService';
import { theme } from '../constants/theme';

type DesignCardProps = {
  design: Design;
  onPress: () => void;
};

export default function DesignCard({ design, onPress }: DesignCardProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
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
          <Text style={styles.placeholderIcon}>🧵</Text>
        </View>
      )}

      <View style={styles.details}>
        <Text style={styles.title} numberOfLines={1}>
          {design.title}
        </Text>
        <View style={styles.stitchMeta}>
          <FontAwesome6
            name="yarn"
            size={13}
            color={theme.colors.primary}
          />
          <Text style={styles.meta}>
            {new Intl.NumberFormat().format(design.stitchCount)} stitches
          </Text>
        </View>
        <Text style={styles.meta}>
          {design.width} × {design.height} mm
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.canvas,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  pressed: {
    opacity: 0.75,
  },
  image: {
    width: 80,
    height: 80,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIcon: {
    fontSize: 28,
  },
  details: {
    flex: 1,
    justifyContent: 'center',
    marginLeft: theme.spacing.md,
  },
  title: {
    marginBottom: theme.spacing.xs,
    color: theme.colors.ink,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.body,
  },
  stitchMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xxs,
    marginTop: 3,
  },
  meta: {
    marginTop: 3,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.caption,
  },
});
