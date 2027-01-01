import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { FlatList } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { theme } from '../constants/theme';
import { Skeleton } from './Skeleton';

const SLIDE_HEIGHT = 160;
const SLIDE_GAP = 12;
const SLIDES = [
  { id: 'slider1', image: require('../assets/slider1.webp') },
  { id: 'slider2', image: require('../assets/slider2.webp') },
  { id: 'slider3', image: require('../assets/slider3.webp') },
];

type BannerSlide = (typeof SLIDES)[number];

function CarouselDot({
  index,
  active,
  onPress,
}: {
  index: number;
  active: boolean;
  onPress: () => void;
}) {
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: withTiming(active ? 1 : 0.55, { duration: 180 }),
    transform: [
      { scaleX: withTiming(active ? 1.8 : 1, { duration: 180 }) },
    ],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Show banner ${index + 1}`}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      hitSlop={8}
      style={styles.dotPressable}
    >
      <Animated.View
        style={[
          styles.dot,
          active ? styles.activeDot : styles.inactiveDot,
          animatedStyle,
        ]}
      />
    </Pressable>
  );
}

export default function BannerCarousel() {
  const { width: screenWidth } = useWindowDimensions();
  const slideWidth = Math.max(screenWidth - 40, 1);
  const slideStep = slideWidth + SLIDE_GAP;
  const listRef = useRef<FlatList<BannerSlide>>(null);
  const activeIndexRef = useRef(0);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [loadedSlides, setLoadedSlides] = useState<Set<number>>(
    () => new Set()
  );

  const clearResumeTimer = useCallback(() => {
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  }, []);

  const resumeAutoPlay = useCallback(() => {
    clearResumeTimer();
    resumeTimerRef.current = setTimeout(() => {
      setIsPaused(false);
      resumeTimerRef.current = null;
    }, 4000);
  }, [clearResumeTimer]);

  const pauseAutoPlay = useCallback(() => {
    clearResumeTimer();
    setIsPaused(true);
  }, [clearResumeTimer]);

  const updateActiveIndex = useCallback(
    (offsetX: number) => {
      const index = Math.min(
        SLIDES.length - 1,
        Math.max(0, Math.round(offsetX / slideStep))
      );
      activeIndexRef.current = index;
      setActiveIndex(index);
    },
    [slideStep]
  );

  const handleScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      updateActiveIndex(event.nativeEvent.contentOffset.x);
    },
    [updateActiveIndex]
  );

  const handleMomentumEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      clearResumeTimer();
      updateActiveIndex(event.nativeEvent.contentOffset.x);
      setIsPaused(false);
    },
    [clearResumeTimer, updateActiveIndex]
  );

  const goToSlide = useCallback(
    (index: number) => {
      pauseAutoPlay();
      activeIndexRef.current = index;
      setActiveIndex(index);
      listRef.current?.scrollToOffset({
        offset: index * slideStep,
        animated: true,
      });
      resumeAutoPlay();
    },
    [pauseAutoPlay, resumeAutoPlay, slideStep]
  );

  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      const nextIndex = (activeIndexRef.current + 1) % SLIDES.length;
      activeIndexRef.current = nextIndex;
      setActiveIndex(nextIndex);
      listRef.current?.scrollToOffset({
        offset: nextIndex * slideStep,
        animated: true,
      });
    }, 4000);

    return () => clearInterval(timer);
  }, [isPaused, slideStep]);

  useEffect(
    () => () => {
      clearResumeTimer();
    },
    [clearResumeTimer]
  );

  const markImageLoaded = (index: number) => {
    setLoadedSlides((current) => {
      if (current.has(index)) return current;
      const next = new Set(current);
      next.add(index);
      return next;
    });
  };

  return (
    <View style={styles.container}>
      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        nestedScrollEnabled
        directionalLockEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        snapToInterval={slideStep}
        snapToAlignment="start"
        decelerationRate="fast"
        getItemLayout={(_, index) => ({
          length: slideStep,
          offset: slideStep * index,
          index,
        })}
        onScrollBeginDrag={pauseAutoPlay}
        onScrollEndDrag={(event) => {
          handleScrollEnd(event);
          resumeAutoPlay();
        }}
        onMomentumScrollBegin={pauseAutoPlay}
        onMomentumScrollEnd={handleMomentumEnd}
        renderItem={({ item, index }) => (
          <View style={[styles.slide, { width: slideWidth }]}>
            <Image
              accessibilityLabel={`Carousel banner ${index + 1}`}
              source={item.image}
              resizeMode="cover"
              style={styles.image}
              onLoad={() => markImageLoaded(index)}
              onError={() => markImageLoaded(index)}
            />
            {!loadedSlides.has(index) ? (
              <Skeleton
                width={slideWidth}
                height={SLIDE_HEIGHT}
                borderRadius={18}
                style={StyleSheet.absoluteFill}
              />
            ) : null}
          </View>
        )}
      />

      <View style={styles.pagination}>
        {SLIDES.map((slide, index) => (
          <CarouselDot
            key={slide.id}
            index={index}
            active={index === activeIndex}
            onPress={() => goToSlide(index)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: -16,
    marginBottom: 8,
  },
  listContent: {
    gap: SLIDE_GAP,
    paddingHorizontal: 20,
    paddingVertical: 4,
  },
  slide: {
    height: SLIDE_HEIGHT,
    borderRadius: 18,
    backgroundColor: theme.colors.surface,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 3,
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  dotPressable: {
    padding: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  activeDot: {
    backgroundColor: theme.colors.primary,
  },
  inactiveDot: {
    backgroundColor: '#D9D9D9',
  },
});
