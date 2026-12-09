import api from './api';

export type DesignColor = {
  colorName: string;
  code: string;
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

export type DesignQuery = {
  search?: string;
  color?: string;
  sort?: string;
};

export type DesignFilters = {
  color?: string;
  sort?: 'asc' | 'desc';
};

export const getDesigns = async (
  params?: DesignQuery
): Promise<Design[]> => {
  const queryParams: DesignQuery = {};

  if (params?.search?.trim()) {
    queryParams.search = params.search.trim();
  }
  if (params?.color?.trim()) {
    queryParams.color = params.color.trim();
  }
  if (params?.sort?.trim()) {
    queryParams.sort = params.sort.trim();
  }

  const response = await api.get<Design[]>('/designs', {
    params: queryParams,
  });
  return response.data;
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
