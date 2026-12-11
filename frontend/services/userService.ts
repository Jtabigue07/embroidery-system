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
