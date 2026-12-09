import { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { Design } from '../services/designService';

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
        <Text style={styles.meta}>
          🪡 {new Intl.NumberFormat().format(design.stitchCount)} stitches
        </Text>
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
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 7,
    elevation: 2,
  },
  pressed: {
    opacity: 0.75,
  },
  image: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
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
    marginLeft: 14,
  },
  title: {
    marginBottom: 7,
    color: '#222222',
    fontSize: 16,
    fontWeight: '700',
  },
  meta: {
    marginTop: 3,
    color: '#626262',
    fontSize: 13,
  },
});
