import type { ImagePickerAsset } from 'expo-image-picker';
import api from './api';

export type UserRole = 'admin' | 'user';

export type ManagedUser = {
  _id: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreateUserInput = {
  email: string;
  password: string;
  role: UserRole;
};

export type FavoritesResponse = {
  favorites: string[];
};

export type AvatarUploadResult = {
  _id: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  avatarUrl: string;
};

export const uploadMyAvatar = async (
  asset: ImagePickerAsset
): Promise<AvatarUploadResult> => {
  const formData = new FormData();
  const fileName = asset.fileName || `profile-avatar-${Date.now()}.jpg`;
  const extension = fileName.includes('.')
    ? fileName.split('.').pop()?.toLowerCase() || 'jpg'
    : 'jpg';

  // @ts-expect-error React Native FormData accepts local file descriptors.
  formData.append('avatar', {
    uri: asset.uri,
    name: fileName,
    type:
      asset.mimeType ||
      `image/${extension === 'jpg' ? 'jpeg' : extension}`,
  });

  const response = await api.patch<AvatarUploadResult>(
    '/users/me/avatar',
    formData
  );
  return response.data;
};

export const toggleFavorite = async (
  designId: string
): Promise<FavoritesResponse> => {
  const response = await api.post<FavoritesResponse>(
    `/users/favorites/${encodeURIComponent(designId)}`
  );
  return response.data;
};

export const getUsers = async (): Promise<ManagedUser[]> => {
  const response = await api.get<ManagedUser[]>('/users');
  return response.data;
};

export const createUser = async (
  input: CreateUserInput
): Promise<ManagedUser> => {
  const response = await api.post<ManagedUser>('/users', input);
  return response.data;
};

export const updateUserStatus = async (
  id: string,
  isActive: boolean
): Promise<ManagedUser> => {
  const response = await api.patch<ManagedUser>(
    `/users/${encodeURIComponent(id)}/status`,
    { isActive }
  );
  return response.data;
};

export const resetUserPassword = async (
  id: string,
  newPassword: string
): Promise<{ message: string }> => {
  const response = await api.patch<{ message: string }>(
    `/users/${encodeURIComponent(id)}/password`,
    { newPassword }
  );
  return response.data;
};

export const updateUserRole = async (
  id: string,
  role: UserRole
): Promise<ManagedUser> => {
  const response = await api.patch<ManagedUser>(
    `/users/${encodeURIComponent(id)}/role`,
    { role }
  );
  return response.data;
};

export const deleteUser = async (
  id: string
): Promise<{ message: string }> => {
  const response = await api.delete<{ message: string }>(
    `/users/${encodeURIComponent(id)}`
  );
  return response.data;
};
