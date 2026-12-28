
import { Feather } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Design } from '../services/designService';
import { theme } from '../constants/theme';

type ShopRowProps = {
  design: Design;
  onPress: () => void;
};

export default function ShopRow({ design, onPress }: ShopRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.avatarWrap}>
        {design.imageUrl ? (
          <Image source={{ uri: design.imageUrl }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarPlaceholder]}>
            <Feather name="image" size={20} color={theme.colors.primary} />
          </View>
        )}
      </View>

      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {design.title}
        </Text>
        <Text style={styles.handle} numberOfLines={1}>
          {design.stitchCount.toLocaleString()} stitches
        </Text>
        <View style={styles.likesRow}>
          <Feather name="heart" size={11} color={theme.colors.primary} />
          <Text style={styles.likes}>
            {design.colorGuide?.length ?? 0} colors
          </Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View ${design.title}`}
        onPress={onPress}
        style={({ pressed }) => [styles.viewButton, pressed && styles.pressed]}
      >
        <Text style={styles.viewButtonText}>View</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  avatarWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    padding: 2,
    borderWidth: 2,
    borderColor: theme.colors.primarySoft,
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 26,
    backgroundColor: theme.colors.surface,
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    marginLeft: 12,
  },
  name: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.bodySmall,
  },
  handle: {
    marginTop: 2,
    color: theme.colors.stone,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.micro,
  },
  likesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  likes: {
    color: theme.colors.stone,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.micro,
  },
  viewButton: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  pressed: {
    opacity: 0.8,
  },
  viewButtonText: {
    color: theme.colors.onPrimary,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.micro,
  },
});