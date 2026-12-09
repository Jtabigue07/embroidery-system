import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'token';

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | undefined;

export const setUnauthorizedHandler = (
  handler: UnauthorizedHandler | undefined
) => {
  unauthorizedHandler = handler;
};

const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  headers: {
    Accept: 'application/json',
  },
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      try {
        await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
      } catch (storageError) {
        console.warn('Unable to clear the expired token:', storageError);
      }

      // AuthContext clears its user state; the root layout then redirects to login.
      unauthorizedHandler?.();
    }

    return Promise.reject(error);
  }
);

export default api;
