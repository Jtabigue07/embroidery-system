import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

const AnimatedPressableBase = Animated.createAnimatedComponent(Pressable);

type AdminPressableProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
};

export default function AdminPressable({
  style,
  onPressIn,
  onPressOut,
  android_ripple,
  ...props
}: AdminPressableProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = (event: GestureResponderEvent) => {
    scale.set(withTiming(0.97, { duration: 100 }));
    onPressIn?.(event);
  };

  const handlePressOut = (event: GestureResponderEvent) => {
    scale.set(withSpring(1, {
      damping: 14,
      stiffness: 220,
      mass: 0.6,
    }));
    onPressOut?.(event);
  };

  return (
    <AnimatedPressableBase
      {...props}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      android_ripple={
        android_ripple || { color: 'rgba(233,30,99,0.12)' }
      }
      style={[style, animatedStyle]}
    />
  );
}
