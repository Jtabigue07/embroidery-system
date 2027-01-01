import { Feather, FontAwesome6, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AdminHeader from '../../components/AdminHeader';
import { Skeleton } from '../../components/Skeleton';
import { useDashboardData } from '../../hooks/useDashboardData';
import { theme } from '../../constants/theme';

export default function DashboardScreen() {
  const router = useRouter();
  const {
    totalDesigns,
    totalUsers,
    recentDesigns,
    loading,
    error,
    refetch,
  } = useDashboardData();

  return (
    <View style={styles.root}>
      <AdminHeader title="Dashboard" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View style={styles.statIconBox}>
              <FontAwesome6
                name="yarn"
                size={20}
                color={theme.colors.primary}
              />
            </View>
            {loading ? (
              <Skeleton width={72} height={30} borderRadius={7} />
            ) : (
              <Text style={styles.statNumber}>
                {error ? '—' : totalDesigns}
              </Text>
            )}
            <Text style={styles.statLabel}>Total Designs</Text>
          </View>

          <View style={styles.statCard}>
            <View style={styles.statIconBox}>
              <Feather
                name="user"
                size={20}
                color={theme.colors.primary}
              />
            </View>
            {loading ? (
              <Skeleton width={72} height={30} borderRadius={7} />
            ) : (
              <Text style={styles.statNumber}>
                {error ? '—' : totalUsers}
              </Text>
            )}
            <Text style={styles.statLabel}>Total Users</Text>
          </View>
        </View>

        {/* Recently Added Designs Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recently Added Designs</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/(admin)/designs')}
            hitSlop={8}
          >
            <Text style={styles.viewAllText}>View all</Text>
          </Pressable>
        </View>

        <View style={styles.recentList}>
          {loading ? (
            <View style={styles.skeletonRecentList}>
              {[0, 1, 2].map((item) => (
                <View key={item} style={styles.skeletonRecentCard}>
                  <Skeleton
                    width={60}
                    height={60}
                    borderRadius={theme.radius.md}
                  />
                  <View style={styles.skeletonRecentInfo}>
                    <Skeleton width="72%" height={15} borderRadius={6} />
                    <Skeleton
                      width="45%"
                      height={11}
                      borderRadius={6}
                      style={styles.skeletonRecentSubtitle}
                    />
                  </View>
                </View>
              ))}
            </View>
          ) : error ? (
            <View style={styles.statusContainer}>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void refetch()}
              >
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            </View>
          ) : recentDesigns.length === 0 ? (
            <Text style={styles.emptyText}>No designs added yet.</Text>
          ) : (
            recentDesigns.map((design) => (
              <Pressable
                key={design._id}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.recentCard,
                  pressed && styles.pressed,
                ]}
                onPress={() => router.push('/(admin)/designs')}
              >
                <View style={styles.thumbnailPlaceholder}>
                  {design.imageUrl ? (
                    <Image
                      accessibilityLabel={`${design.title} design`}
                      source={{ uri: design.imageUrl }}
                      style={styles.thumbnail}
                      resizeMode="cover"
                    />
                  ) : (
                    <MaterialCommunityIcons
                      name="image-outline"
                      size={24}
                      color={theme.colors.primary}
                    />
                  )}
                </View>
                <View style={styles.recentInfo}>
                  <Text style={styles.recentTitle} numberOfLines={1}>
                    {design.title}
                  </Text>
                  <Text style={styles.recentSubtitle}>
                    {design.stitchCount.toLocaleString()} stitches
                  </Text>
                </View>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.surfaceSoft,
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  pressed: {
    opacity: 0.85,
  },
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xxl,
  },
  statCard: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
    borderColor: theme.colors.hairlineSoft,
    borderWidth: 1,
    borderTopWidth: 2,
    borderTopColor: theme.colors.primary,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.xl,
  },
  statIconBox: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
  },
  statNumber: {
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.heading2,
    color: theme.colors.ink,
    marginBottom: theme.spacing.xxs,
  },
  statLabel: {
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.bodySmall,
    color: theme.colors.steel,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.heading5,
    color: theme.colors.ink,
  },
  viewAllText: {
    fontFamily: theme.fonts.medium,
    fontSize: theme.fontSizes.bodySmall,
    color: theme.colors.primary,
  },
  recentList: {
    gap: theme.spacing.sm,
  },
  recentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.canvas,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    gap: theme.spacing.md,
  },
  skeletonRecentList: {
    gap: theme.spacing.sm,
  },
  skeletonRecentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.canvas,
  },
  skeletonRecentInfo: {
    flex: 1,
    gap: 8,
  },
  skeletonRecentSubtitle: {
    marginTop: 0,
  },
  thumbnailPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
    borderRadius: theme.radius.md,
  },
  statusContainer: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 28,
  },
  errorText: {
    color: theme.colors.brandError,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    textAlign: 'center',
  },
  retryText: {
    color: theme.colors.primary,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.bodySmall,
  },
  emptyText: {
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
    paddingVertical: theme.spacing.lg,
    textAlign: 'center',
  },
  recentInfo: {
    flex: 1,
  },
  recentTitle: {
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.body,
    color: theme.colors.ink,
    marginBottom: theme.spacing.xxs,
  },
  recentSubtitle: {
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.caption,
    color: theme.colors.steel,
  },
});
