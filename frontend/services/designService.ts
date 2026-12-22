import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'axios';
import api from './api';

export type DesignColor = {
  colorName: string;
  code: string;
  hexCode?: string;
};

export type Design = {
  _id: string;
  title: string;
  stitchCount: number;
  width: number;
  height: number;
  colorGuide: DesignColor[];
  imageUrl?: string | null;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type GuestDesign = Pick<Design, '_id' | 'imageUrl'>;

const publicApi = create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  headers: {
    Accept: 'application/json',
  },
});

export type DesignQuery = {
  search?: string;
  color?: string;
  sort?: string;
};

export type DesignPageQuery = DesignQuery & {
  page?: number;
  limit?: number;
};

export type DesignPage<T> = {
  designs: T[];
  page: number;
  totalPages: number;
  totalDesigns: number;
};

export type DesignFilters = {
  color?: string;
  sort?: 'asc' | 'desc';
};

const DESIGNS_CACHE_KEY = '@embroidery/catalog-first-page';

const isCachedDesign = (value: unknown): value is Design =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  '_id' in value &&
  typeof value._id === 'string' &&
  'title' in value &&
  typeof value.title === 'string' &&
  'stitchCount' in value &&
  typeof value.stitchCount === 'number' &&
  'width' in value &&
  typeof value.width === 'number' &&
  'height' in value &&
  typeof value.height === 'number' &&
  'colorGuide' in value &&
  Array.isArray(value.colorGuide);

export const saveDesignsToCache = async (
  designs: Design[]
): Promise<void> => {
  console.log('[offline-cache] Saving catalog designs.', {
    key: DESIGNS_CACHE_KEY,
    count: designs.length,
  });
  try {
    await AsyncStorage.setItem(DESIGNS_CACHE_KEY, JSON.stringify(designs));
    console.log('[offline-cache] Catalog designs saved.', {
      key: DESIGNS_CACHE_KEY,
      count: designs.length,
    });
  } catch (error) {
    console.error('[offline-cache] Failed to save catalog designs.', {
      key: DESIGNS_CACHE_KEY,
      error,
    });
    throw error;
  }
};

export const getDesignsFromCache = async (): Promise<Design[]> => {
  console.log('[offline-cache] Reading catalog designs.', {
    key: DESIGNS_CACHE_KEY,
  });

  let cachedValue: string | null;
  try {
    cachedValue = await AsyncStorage.getItem(DESIGNS_CACHE_KEY);
  } catch (error) {
    console.error('[offline-cache] Failed to read catalog designs.', {
      key: DESIGNS_CACHE_KEY,
      error,
    });
    throw error;
  }

  if (cachedValue === null) {
    console.log('[offline-cache] Catalog cache miss.', {
      key: DESIGNS_CACHE_KEY,
    });
    return [];
  }

  try {
    const parsedValue: unknown = JSON.parse(cachedValue);
    if (!Array.isArray(parsedValue) || !parsedValue.every(isCachedDesign)) {
      throw new Error('Cached design data has an invalid format.');
    }

    console.log('[offline-cache] Catalog cache hit.', {
      key: DESIGNS_CACHE_KEY,
      count: parsedValue.length,
    });
    return parsedValue;
  } catch (error) {
    console.error('[offline-cache] Cached catalog data is invalid.', {
      key: DESIGNS_CACHE_KEY,
      error,
    });
    try {
      await AsyncStorage.removeItem(DESIGNS_CACHE_KEY);
    } catch (removeError) {
      console.warn('[offline-cache] Failed to remove invalid catalog cache.', {
        key: DESIGNS_CACHE_KEY,
        error: removeError,
      });
    }
    return [];
  }
};

const getDesignCacheKey = (id: string) => `@design_${id}`;

export const saveDesignToCache = async (design: Design): Promise<void> => {
  await AsyncStorage.setItem(
    getDesignCacheKey(design._id),
    JSON.stringify(design)
  );
};

export const getDesignFromCache = async (
  id: string
): Promise<Design | null> => {
  const cacheKey = getDesignCacheKey(id);
  const cachedValue = await AsyncStorage.getItem(cacheKey);
  if (!cachedValue) return null;

  try {
    const parsedValue: unknown = JSON.parse(cachedValue);
    if (!isCachedDesign(parsedValue)) {
      throw new Error('Cached design data has an invalid format.');
    }

    return parsedValue;
  } catch (error) {
    console.warn(`Unable to read cached design ${id}:`, error);
    await AsyncStorage.removeItem(cacheKey);
    return null;
  }
};

const buildDesignQueryParams = (params?: DesignPageQuery) => {
  const queryParams: DesignPageQuery = {};

  if (params?.search?.trim()) {
    queryParams.search = params.search.trim();
  }
  if (params?.color?.trim()) {
    queryParams.color = params.color.trim();
  }
  if (params?.sort?.trim()) {
    queryParams.sort = params.sort.trim();
  }
  if (params?.page !== undefined) {
    queryParams.page = params.page;
  }
  if (params?.limit !== undefined) {
    queryParams.limit = params.limit;
  }

  return queryParams;
};

export const getDesigns = async (
  params?: DesignPageQuery
): Promise<DesignPage<Design>> => {
  const response = await api.get<DesignPage<Design>>('/designs', {
    params: buildDesignQueryParams(params),
  });
  return response.data;
};

export const getDesignPage = getDesigns;

export const getGuestDesignPage = async (
  params?: DesignPageQuery
): Promise<DesignPage<GuestDesign>> => {
  const response = await publicApi.get<DesignPage<GuestDesign>>('/designs', {
    params: buildDesignQueryParams(params),
  });
  return response.data;
};

const getAllDesignPages = async <T>(
  fetchPage: (params?: DesignPageQuery) => Promise<DesignPage<T>>,
  params?: DesignQuery
): Promise<T[]> => {
  const firstPage = await fetchPage({ ...params, page: 1 });
  const designs = [...firstPage.designs];

  for (let page = 2; page <= firstPage.totalPages; page += 1) {
    const result = await fetchPage({ ...params, page });
    designs.push(...result.designs);
  }

  return designs;
};

export const getAllDesigns = async (
  params?: DesignQuery
): Promise<Design[]> => {
  return getAllDesignPages(getDesigns, params);
};

export const getGuestDesigns = async (): Promise<GuestDesign[]> => {
  return getAllDesignPages(getGuestDesignPage);
};

export const getDesignById = async (id: string): Promise<Design> => {
  const response = await api.get<Design>(`/designs/${encodeURIComponent(id)}`);
  return response.data;
};

export const createDesign = async (formData: FormData): Promise<Design> => {
  const response = await api.post<Design>('/designs', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const updateDesign = async (
  id: string,
  formData: FormData
): Promise<Design> => {
  const response = await api.put<Design>(
    `/designs/${encodeURIComponent(id)}`,
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
    }
  );
  return response.data;
};

export const deleteDesign = async (
  id: string
): Promise<{ message: string }> => {
  const response = await api.delete<{ message: string }>(
    `/designs/${encodeURIComponent(id)}`
  );
  return response.data;
};
