import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { TOKEN_STORAGE_KEY } from './api';

export type UserRole = 'admin' | 'user';

export type AuthUser = {
  _id: string;
  email: string;
  role: UserRole;
  favorites: string[];
  avatarUrl?: string | null;
};

export type AvatarFile = {
  uri: string;
  name: string;
  type: string;
};

type LoginResponse = AuthUser & {
  token: string;
};

export const login = async (
  email: string,
  password: string
): Promise<{ user: AuthUser; token: string }> => {
  const response = await api.post<LoginResponse>('/auth/login', {
    email,
    password,
  });
  const { token, ...user } = response.data;

  return { user, token };
};

export const getMe = async (): Promise<AuthUser> => {
  const response = await api.get<AuthUser>('/auth/me');
  return response.data;
};

export const updateAvatar = async (
  file: AvatarFile
): Promise<{ avatarUrl: string }> => {
  const formData = new FormData();
  // @ts-expect-error React Native FormData accepts local file descriptors.
  formData.append('avatar', file);

  const response = await api.put<{ avatarUrl: string }>(
    '/users/me/avatar',
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return response.data;
};

export const logout = async (): Promise<void> => {
  await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
};
