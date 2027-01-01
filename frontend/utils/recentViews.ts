import AsyncStorage from '@react-native-async-storage/async-storage';

const RECENT_VIEWS_KEY = '@recent_views';
const MAX_RECENT = 5;

export type RecentViewItem = {
  _id: string;
  title: string;
  imageUrl?: string | null;
  stitchCount: number;
  width?: number;
  height?: number;
  viewedAt: number;
};

export async function getRecentViews(): Promise<RecentViewItem[]> {
  try {
    const raw = await AsyncStorage.getItem(RECENT_VIEWS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (v): v is RecentViewItem =>
        typeof v === 'object' &&
        v !== null &&
        typeof (v as RecentViewItem)._id === 'string' &&
        typeof (v as RecentViewItem).title === 'string'
    );
  } catch (error) {
    console.warn('[recentViews] read failed:', error);
    return [];
  }
}

export async function addRecentView(design: {
  _id: string;
  title: string;
  imageUrl?: string | null;
  stitchCount: number;
  width?: number;
  height?: number;
}): Promise<void> {
  try {
    const existing = await getRecentViews();
    const filtered = existing.filter((item) => item._id !== design._id);
    const next: RecentViewItem[] = [
      {
        _id: design._id,
        title: design.title,
        imageUrl: design.imageUrl ?? null,
        stitchCount: design.stitchCount,
        width: design.width,
        height: design.height,
        viewedAt: Date.now(),
      },
      ...filtered,
    ].slice(0, MAX_RECENT);

    await AsyncStorage.setItem(RECENT_VIEWS_KEY, JSON.stringify(next));
  } catch (error) {
    console.warn('[recentViews] write failed:', error);
  }
}

export async function clearRecentViews(): Promise<void> {
  try {
    await AsyncStorage.removeItem(RECENT_VIEWS_KEY);
  } catch (error) {
    console.warn('[recentViews] clear failed:', error);
  }
}