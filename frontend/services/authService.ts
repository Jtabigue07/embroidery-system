import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { TOKEN_STORAGE_KEY } from './api';

export type UserRole = 'admin' | 'user';

export type AuthUser = {
  _id: string;
  email: string;
  role: UserRole;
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

export const register = async (
  email: string,
  password: string
): Promise<AuthUser & { token: string }> => {
  const response = await api.post<AuthUser & { token: string }>(
    '/auth/register',
    { email, password }
  );
  return response.data;
};

export const getMe = async (): Promise<AuthUser> => {
  const response = await api.get<AuthUser>('/auth/me');
  return response.data;
};

export const logout = async (): Promise<void> => {
  await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
};
