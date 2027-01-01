import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { theme } from '../constants/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

export type DstColorBlock = {
  color?: string;
  paths?: string[];
  path?: string;
};

type StitchRevealOverlayProps = {
  enabled?: boolean;
  dstData?: {
    colorBlocks?: DstColorBlock[];
  } | null;
  children?: React.ReactNode;
  onFinish?: () => void;
};

export default function StitchRevealOverlay({
  enabled = true,
  dstData,
  children,
  onFinish,
}: StitchRevealOverlayProps) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const wipe = useSharedValue(0);
  const hasRun = useRef(false);

  useEffect(() => {
    // Instantly complete when disabled
    if (!enabled) {
      progress.value = 1;
      wipe.value = 1;
      return;
    }

    // Play only once per mount (prevents replay on parent re-render)
    if (hasRun.current) return;
    hasRun.current = true;

    if (reducedMotion) {
      progress.value = 1;
      wipe.value = 1;
      onFinish?.();
      return;
    }

    const duration = 1600;

    progress.value = 0;
    progress.value = withTiming(
      1,
      { duration, easing: Easing.out(Easing.cubic) },
      (finished) => {
        'worklet';
        if (finished && onFinish) {
          runOnJS(onFinish)();
        }
      }
    );

    wipe.value = 0;
    wipe.value = withTiming(1, {
      duration,
      easing: Easing.out(Easing.cubic),
    });

    return () => {
      cancelAnimation(progress);
      cancelAnimation(wipe);
    };
  }, [enabled, reducedMotion, progress, wipe, onFinish]);

  const blocks = dstData?.colorBlocks?.filter(
    (b) => (b.paths && b.paths.length > 0) || b.path
  );

  const hasSvg = Boolean(blocks && blocks.length > 0);

  const fallbackStyle = useAnimatedStyle(() => ({
    opacity: wipe.value,
    transform: [{ scale: 0.98 + wipe.value * 0.02 }],
  }));

  if (!hasSvg) {
    return (
      <View style={styles.wrap}>
        <Animated.View style={[styles.fill, fallbackStyle]}>
          {children}
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      {children}
      <Svg
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid meet"
      >
        {blocks!.map((block, bIdx) => {
          const paths = block.paths ?? (block.path ? [block.path] : []);
          const color = block.color || theme.colors.primary;

          return paths.map((d, pIdx) => (
            <AnimatedStitchPath
              key={`${bIdx}-${pIdx}`}
              d={d}
              color={color}
              progress={progress}
            />
          ));
        })}
      </Svg>
    </View>
  );
}

function AnimatedStitchPath({
  d,
  color,
  progress,
}: {
  d: string;
  color: string;
  progress: { value: number };
}) {
  const pathLength = Math.max(d.length, 200);

  const animatedProps = useAnimatedProps(() => {
    const offset = pathLength * (1 - progress.value);
    return {
      strokeDashoffset: offset,
    };
  });

  return (
    <AnimatedPath
      d={d}
      stroke={color}
      strokeWidth={1.2}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={`${pathLength} ${pathLength}`}
      animatedProps={animatedProps}
    />
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  fill: {
    width: '100%',
    height: '100%',
  },
});