import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { theme } from '../constants/theme';

type HeartButtonProps = {
  isFavorite: boolean;
  onPress: () => void | Promise<void>;
  size?: number;
  loading?: boolean;
  circleStyle?: StyleProp<ViewStyle>;
  activeCircleColor?: string;
  /** Icon color when favorited (defaults to theme.colors.primary). */
  activeIconColor?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export default function HeartButton({
  isFavorite,
  onPress,
  size = 20,
  loading = false,
  circleStyle,
  activeCircleColor = theme.colors.primarySoft,
  activeIconColor = theme.colors.primary,
  disabled = false,
  style,
  accessibilityLabel,
}: HeartButtonProps) {
  const scale = useSharedValue(1);
  const [pressed, setPressed] = useState(false);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    scale.value = withSequence(
      withTiming(1.25, { duration: 120 }),
      withSpring(1, { damping: 14, stiffness: 220, mass: 0.6 })
    );
    void onPress();
  };

  const isBusy = loading;
  const isDisabled = disabled || isBusy;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        accessibilityLabel ??
        (isFavorite ? 'Remove from favorites' : 'Add to favorites')
      }
      accessibilityState={{ selected: isFavorite, disabled: isDisabled }}
      disabled={isDisabled}
      onPress={(e) => {
        e.stopPropagation?.();
        if (!isDisabled) handlePress();
      }}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      style={[
        styles.touchable,
        circleStyle,
        isFavorite && { backgroundColor: activeCircleColor },
        pressed && styles.pressed,
        style,
      ]}
    >
      <Animated.View style={animatedStyle}>
        {isBusy ? (
          <ActivityIndicator size="small" color={theme.colors.primary} />
        ) : (
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={size}
            color={isFavorite ? activeIconColor : theme.colors.primary}
          />
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  touchable: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: theme.colors.primarySoft,
  },
  pressed: {
    opacity: 0.85,
  },
});                    