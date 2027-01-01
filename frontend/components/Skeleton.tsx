import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

type SkeletonProps = {
  width: ViewStyle['width'];
  height: ViewStyle['height'];
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
};

export function Skeleton({
  width,
  height,
  borderRadius = 8,
  style,
}: SkeletonProps) {
  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: withRepeat(
          withTiming('400%', { duration: 1400 }),
          -1,
          false
        ),
      },
    ],
  }));

  return (
    <View
      accessible={false}
      pointerEvents="none"
      style={[styles.base, { width, height, borderRadius }, style]}
    >
      <Animated.View style={[styles.shimmer, shimmerStyle]}>
        <LinearGradient
          colors={['#FCE4EC', '#FFF5F8', '#FCE4EC']}
          locations={[0, 0.5, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

export function SkeletonCard() {
  return (
    <View style={styles.card}>
      <Skeleton width={84} height={84} borderRadius={14} />
      <View style={styles.cardDetails}>
        <Skeleton width="72%" height={16} borderRadius={6} />
        <Skeleton
          width="46%"
          height={11}
          borderRadius={6}
          style={styles.cardLine}
        />
        <Skeleton
          width="34%"
          height={11}
          borderRadius={6}
          style={styles.cardLine}
        />
        <View style={styles.swatches}>
          {[0, 1, 2, 3, 4].map((item) => (
            <Skeleton
              key={item}
              width={12}
              height={12}
              borderRadius={6}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

export function SkeletonDetail() {
  return (
    <View>
      <Skeleton width="100%" height={260} borderRadius={28} />
      <Skeleton
        width="58%"
        height={24}
        borderRadius={8}
        style={styles.detailTitle}
      />
      <View style={styles.detailStats}>
        <Skeleton width="48%" height={112} borderRadius={20} />
        <Skeleton width="48%" height={112} borderRadius={20} />
      </View>
      <Skeleton
        width={132}
        height={18}
        borderRadius={7}
        style={styles.detailSectionTitle}
      />
      <View style={styles.colorGuide}>
        {[0, 1, 2].map((item) => (
          <View key={item} style={styles.colorRow}>
            <Skeleton width={28} height={28} borderRadius={14} />
            <View style={styles.colorDetails}>
              <Skeleton width="65%" height={14} borderRadius={6} />
              <Skeleton
                width="35%"
                height={11}
                borderRadius={6}
                style={styles.colorSubline}
              />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    backgroundColor: '#FCE4EC',
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '-35%',
    width: '35%',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    padding: 12,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
  },
  cardDetails: {
    flex: 1,
    marginLeft: 12,
    paddingRight: 36,
  },
  cardLine: {
    marginTop: 7,
  },
  swatches: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 8,
  },
  detailTitle: {
    marginTop: 20,
  },
  detailStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  detailSectionTitle: {
    marginTop: 24,
    marginBottom: 12,
  },
  colorGuide: {
    gap: 16,
    padding: 16,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  colorDetails: {
    flex: 1,
    gap: 7,
  },
  colorSubline: {
    marginTop: 0,
  },
});
