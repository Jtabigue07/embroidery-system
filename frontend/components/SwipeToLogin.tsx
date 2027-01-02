import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect } from 'react';
import {
  Gesture,
  GestureDetector,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';

type SwipeToLoginProps = {
  onComplete: () => void;
};

const TRACK_HEIGHT = 62;
const THUMB_SIZE = 52;
const TRACK_PADDING = 5;
const CHEVRON_STAGGER_MS = 130;
const CHEVRON_CYCLE_MS = 900;

export default function SwipeToLogin({ onComplete }: SwipeToLoginProps) {
  const maxTranslate = useSharedValue(0);
  const translateX = useSharedValue(0);
  const startX = useSharedValue(0);
  const isCompleting = useSharedValue(false);

  // ---- Chevron animation shared values ----
  const reducedMotion = useReducedMotion();
  const chevron1 = useSharedValue(0);
  const chevron2 = useSharedValue(0);
  const chevron3 = useSharedValue(0);
  // 0 → idle loop running; 1 → completed (fade out)
  const chevronExit = useSharedValue(0);

  // Kick off the idle wave loop once
  useEffect(() => {
    if (reducedMotion) {
      chevron1.set(0.6);
      chevron2.set(0.6);
      chevron3.set(0.6);
      return;
    }

    const loop = (sv: typeof chevron1, delay: number) => {
      sv.set(
        withDelay(
          delay,
          withRepeat(
            withSequence(
              withTiming(1, {
                duration: CHEVRON_CYCLE_MS / 2,
                easing: Easing.inOut(Easing.ease),
              }),
              withTiming(0, {
                duration: CHEVRON_CYCLE_MS / 2,
                easing: Easing.inOut(Easing.ease),
              })
            ),
            -1,
            false
          )
        )
      );
    };

    loop(chevron1, 0);
    loop(chevron2, CHEVRON_STAGGER_MS);
    loop(chevron3, CHEVRON_STAGGER_MS * 2);

    return () => {
      cancelAnimation(chevron1);
      cancelAnimation(chevron2);
      cancelAnimation(chevron3);
    };
  }, [chevron1, chevron2, chevron3, reducedMotion]);

  // Fade chevrons out once swipe completes
  useEffect(() => {
    // Nothing here — handled inside onEnd worklet for timing accuracy.
    // Kept as a placeholder so future tweaks (e.g. resetting on parent
    // re-render) are easy to add without restructuring the effect chain.
  }, []);

  const handleTrackLayout = useCallback((event: LayoutChangeEvent) => {
    maxTranslate.set(
      Math.max(
        0,
        event.nativeEvent.layout.width - THUMB_SIZE - TRACK_PADDING * 2
      )
    );
  }, [maxTranslate]);

  const panGesture = Gesture.Pan()
    .activeOffsetX([-5, 5])
    .onStart(() => {
      startX.set(translateX.value);
    })
    .onUpdate((event) => {
      if (isCompleting.value) return;
      translateX.set(
        Math.min(
          maxTranslate.value,
          Math.max(0, startX.value + event.translationX)
        )
      );
    })
    .onEnd(() => {
      if (isCompleting.value) return;

      const max = maxTranslate.value;
      if (max > 0 && translateX.value >= max * 0.85) {
        isCompleting.set(true);
        // Fade chevrons out as we commit
        chevronExit.set(
          withTiming(1, { duration: 140, easing: Easing.out(Easing.quad) })
        );
        translateX.set(
          withTiming(max, { duration: 140 }, (finished) => {
            if (!finished) {
              isCompleting.set(false);
              chevronExit.set(0);
              return;
            }
            runOnJS(onComplete)();
            translateX.set(
              withDelay(
                450,
                withSpring(0, { damping: 16, stiffness: 180 }, (resetFinished) => {
                  if (resetFinished) {
                    isCompleting.set(false);
                    chevronExit.set(0);
                  }
                })
              )
            );
          })
        );
      } else {
        translateX.set(
          withSpring(0, {
            damping: 16,
            stiffness: 180,
          })
        );
      }
    });

  const tapGesture = Gesture.Tap().onEnd(() => {
    if (!isCompleting.value) {
      runOnJS(onComplete)();
    }
  });

  const thumbGesture = Gesture.Race(panGesture, tapGesture);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const labelStyle = useAnimatedStyle(() => {
    const max = maxTranslate.value;
    return {
      opacity:
        max > 0
          ? interpolate(
              translateX.value / max,
              [0, 0.55, 1],
              [1, 0.72, 0.28]
            )
          : 1,
    };
  });

  // ---- Chevron helpers (worklet + style per chevron) ----
  const makeChevronStyle = (sv: typeof chevron1) =>
    useAnimatedStyle(() => {
      const max = maxTranslate.value;
      const progress = max > 0 ? translateX.value / max : 0;
      // Drag boosts brightness further (idle 0.3 → 0.95 wave, drag pushes to 1)
      const baseOpacity = 0.3 + sv.value * 0.65;
      const dragBoost = progress * 0.35;
      const opacity = Math.min(1, baseOpacity + dragBoost);
      const translate = sv.value * 6;
      const exitOpacity = 1 - chevronExit.value;
      return {
        opacity: opacity * exitOpacity,
        transform: [
          { translateX: translate + chevronExit.value * 10 },
        ],
      };
    });

  const chevronStyle1 = makeChevronStyle(chevron1);
  const chevronStyle2 = makeChevronStyle(chevron2);
  const chevronStyle3 = makeChevronStyle(chevron3);

  return (
    <View
      accessible
      accessibilityRole="button"
      accessibilityLabel="Swipe to Login"
      accessibilityHint="Drag the white thumb right, or activate to open login."
      accessibilityActions={[{ name: 'activate', label: 'Open login' }]}
      onAccessibilityAction={onComplete}
      onLayout={handleTrackLayout}
      style={styles.shadow}
    >
      <View style={styles.track}>
        <LinearGradient
          colors={['#F5A3B8', '#B79CE8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />

        <Animated.View style={[styles.labelGroup, labelStyle]}>
          <Animated.Text style={styles.label}>Swipe to Login</Animated.Text>
          <View style={styles.chevronHints}>
            <Animated.View style={chevronStyle1}>
              <Feather
                name="chevron-right"
                size={16}
                color="#FFFFFF"
              />
            </Animated.View>
            <Animated.View style={chevronStyle2}>
              <Feather
                name="chevron-right"
                size={16}
                color="#FFFFFF"
              />
            </Animated.View>
            <Animated.View style={chevronStyle3}>
              <Feather
                name="chevron-right"
                size={16}
                color="#FFFFFF"
              />
            </Animated.View>
          </View>
        </Animated.View>

        <GestureDetector gesture={thumbGesture}>
          <Animated.View style={[styles.thumb, thumbStyle]}>
            <Feather name="chevron-right" size={23} color="#B278B8" />
          </Animated.View>
        </GestureDetector>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    width: '100%',
    borderRadius: TRACK_HEIGHT / 2,
    shadowColor: '#C98FB5',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 6,
  },
  track: {
    height: TRACK_HEIGHT,
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: TRACK_HEIGHT / 2,
  },
  labelGroup: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingLeft: THUMB_SIZE,
  },
  label: {
    color: '#FFFFFF',
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
  },
  chevronHints: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 4,
    gap: 0,
  },
  thumb: {
    position: 'absolute',
    top: TRACK_PADDING,
    left: TRACK_PADDING,
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: '#FFFFFF',
    shadowColor: '#6C4B70',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 3,
  },
});