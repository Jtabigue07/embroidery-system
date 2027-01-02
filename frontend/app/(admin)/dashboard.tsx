import { Feather, FontAwesome6, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import AdminGlassCard from '../../components/AdminGlassCard';
import AdminHeader from '../../components/AdminHeader';
import AdminPressable from '../../components/AdminPressable';
import { Skeleton } from '../../components/Skeleton';
import { useDashboardData } from '../../hooks/useDashboardData';
import { filterDesigns, filterUsers } from '../../utils/adminSearch';
import { theme } from '../../constants/theme';

export default function DashboardScreen() {
  const router = useRouter();
  const [focusCycle, setFocusCycle] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const {
    totalDesigns,
    totalUsers,
    designs,
    users,
    recentDesigns,
    loading,
    error,
    refetch,
  } = useDashboardData();
  const matchingDesigns = useMemo(
    () => filterDesigns(designs, searchQuery),
    [designs, searchQuery]
  );
  const matchingUsers = useMemo(
    () => filterUsers(users, searchQuery),
    [users, searchQuery]
  );

  useFocusEffect(
    useCallback(() => {
      setFocusCycle((cycle) => cycle + 1);
    }, [])
  );

  return (
    <View style={styles.root}>
      <AdminHeader title="Dashboard" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <AdminGlassCard
          style={styles.dashboardSearchShell}
          contentStyle={styles.dashboardSearchContent}
        >
          <Feather name="search" size={18} color={theme.colors.stone} />
          <TextInput
            accessibilityLabel="Search all designs and users"
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search designs and users..."
            placeholderTextColor={theme.colors.muted}
            returnKeyType="search"
            style={styles.dashboardSearchInput}
          />
          {searchQuery ? (
            <AdminPressable
              accessibilityRole="button"
              accessibilityLabel="Clear dashboard search"
              onPress={() => setSearchQuery('')}
              hitSlop={8}
              style={styles.clearSearchButton}
            >
              <Feather name="x" size={17} color={theme.colors.stone} />
            </AdminPressable>
          ) : null}
        </AdminGlassCard>

        {searchQuery.trim() ? (
          <AdminGlassCard
            style={styles.searchResultsShell}
            contentStyle={styles.searchResultsContent}
          >
            <Text style={styles.searchResultsTitle}>Search results</Text>
            {loading ? (
              <View style={styles.searchLoading}>
                <Skeleton width="68%" height={15} borderRadius={6} />
                <Skeleton width="84%" height={15} borderRadius={6} />
                <Skeleton width="58%" height={15} borderRadius={6} />
              </View>
            ) : (
              <>
                {error ? (
                  <Text style={styles.noSearchResults}>
                    Search is unavailable: {error}
                  </Text>
                ) : null}
                {!error && matchingDesigns.length > 0 ? (
                  <View style={styles.searchGroup}>
                    <Text style={styles.searchGroupTitle}>
                      Designs · {matchingDesigns.length}
                    </Text>
                    {matchingDesigns.slice(0, 5).map((design, index) => (
                      <Animated.View
                        key={`design-${design._id}-${searchQuery}-${focusCycle}`}
                        entering={FadeInDown.delay(Math.min(index, 10) * 50).duration(230)}
                      >
                        <AdminPressable
                          accessibilityRole="button"
                          accessibilityLabel={`Edit design ${design.title}`}
                          style={styles.searchResultRow}
                          onPress={() =>
                            router.push(
                              `/(admin)/designs/${encodeURIComponent(design._id)}/edit`
                            )
                          }
                        >
                          <View style={styles.searchResultIcon}>
                            <FontAwesome6
                              name="yarn"
                              size={15}
                              color={theme.colors.primary}
                            />
                          </View>
                          <View style={styles.searchResultText}>
                            <Text style={styles.searchResultName} numberOfLines={1}>
                              {design.title}
                            </Text>
                            <Text style={styles.searchResultMeta} numberOfLines={1}>
                              {design.stitchCount.toLocaleString()} stitches · {design.width} × {design.height} mm
                            </Text>
                          </View>
                          <Feather
                            name="chevron-right"
                            size={18}
                            color={theme.colors.stone}
                          />
                        </AdminPressable>
                      </Animated.View>
                    ))}
                  </View>
                ) : null}

                {!error && matchingUsers.length > 0 ? (
                  <View style={styles.searchGroup}>
                    <Text style={styles.searchGroupTitle}>
                      Users · {matchingUsers.length}
                    </Text>
                    {matchingUsers.slice(0, 5).map((managedUser, index) => (
                      <Animated.View
                        key={`user-${managedUser._id}-${searchQuery}-${focusCycle}`}
                        entering={FadeInDown.delay(Math.min(index, 10) * 50).duration(230)}
                      >
                        <AdminPressable
                          accessibilityRole="button"
                          accessibilityLabel={`Open user management for ${managedUser.email}`}
                          style={styles.searchResultRow}
                          onPress={() => router.push('/(admin)/users')}
                        >
                          <View style={styles.searchResultIcon}>
                            <Feather
                              name="user"
                              size={16}
                              color={theme.colors.primary}
                            />
                          </View>
                          <View style={styles.searchResultText}>
                            <Text style={styles.searchResultName} numberOfLines={1}>
                              {managedUser.email}
                            </Text>
                            <Text style={styles.searchResultMeta}>
                              {managedUser.role} · {managedUser.isActive ? 'Active' : 'Inactive'}
                            </Text>
                          </View>
                          <Feather
                            name="chevron-right"
                            size={18}
                            color={theme.colors.stone}
                          />
                        </AdminPressable>
                      </Animated.View>
                    ))}
                  </View>
                ) : null}

                {!error &&
                matchingDesigns.length === 0 &&
                matchingUsers.length === 0 ? (
                  <Text style={styles.noSearchResults}>
                    No matching designs or users.
                  </Text>
                ) : null}
              </>
            )}
          </AdminGlassCard>
        ) : null}

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <AdminGlassCard
            style={styles.statCard}
            contentStyle={styles.statCardContent}
          >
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
          </AdminGlassCard>

          <AdminGlassCard
            style={styles.statCard}
            contentStyle={styles.statCardContent}
          >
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
          </AdminGlassCard>
        </View>

        {/* Recently Added Designs Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recently Added Designs</Text>
          <AdminPressable
            accessibilityRole="button"
            onPress={() => router.push('/(admin)/designs')}
            style={styles.viewAllButton}
          >
            <Text style={styles.viewAllText}>View all</Text>
          </AdminPressable>
        </View>

        <AdminGlassCard
          style={styles.recentListShell}
          contentStyle={styles.recentList}
        >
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
              <AdminPressable
                accessibilityRole="button"
                onPress={() => void refetch()}
                style={styles.retryButton}
              >
                <Text style={styles.retryText}>Try again</Text>
              </AdminPressable>
            </View>
          ) : recentDesigns.length === 0 ? (
            <Text style={styles.emptyText}>No designs added yet.</Text>
          ) : (
            recentDesigns.map((design, index) => (
              <Animated.View
                key={`${design._id}-${focusCycle}`}
                entering={FadeInDown.delay(Math.min(index, 10) * 50).duration(230)}
              >
                <AdminPressable
                  accessibilityRole="button"
                  style={styles.recentCard}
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
                </AdminPressable>
              </Animated.View>
            ))
          )}
        </AdminGlassCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  dashboardSearchShell: {
    marginBottom: theme.spacing.md,
  },
  dashboardSearchContent: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 0,
  },
  dashboardSearchInput: {
    flex: 1,
    minWidth: 0,
    color: theme.colors.ink,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
  },
  clearSearchButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
  },
  searchResultsShell: {
    marginBottom: theme.spacing.lg,
  },
  searchResultsContent: {
    gap: theme.spacing.sm,
  },
  searchResultsTitle: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.body,
  },
  searchLoading: {
    gap: theme.spacing.sm,
  },
  searchGroup: {
    gap: theme.spacing.xs,
  },
  searchGroupTitle: {
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.xxs,
    color: theme.colors.steel,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.caption,
  },
  searchResultRow: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.md,
  },
  searchResultIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
  },
  searchResultText: {
    flex: 1,
  },
  searchResultName: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.bodySmall,
  },
  searchResultMeta: {
    marginTop: 2,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.caption,
  },
  noSearchResults: {
    paddingVertical: theme.spacing.xs,
    color: theme.colors.steel,
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.bodySmall,
  },
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xxl,
  },
  statCard: {
    flex: 1,
  },
  statCardContent: {
    minHeight: 160,
    padding: theme.spacing.md,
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
  viewAllButton: {
    borderRadius: theme.radius.sm,
  },
  recentList: {
    gap: theme.spacing.sm,
  },
  recentListShell: {
    marginBottom: theme.spacing.md,
  },
  recentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.md,
  },
  skeletonRecentList: {
    gap: theme.spacing.sm,
  },
  skeletonRecentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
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
  retryButton: {
    borderRadius: theme.radius.sm,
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
