import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  AvatarFile,
  AuthUser,
  getMe,
  login,
  logout,
  updateAvatar as uploadAvatar,
} from '../services/authService';
import {
  setUnauthorizedHandler,
  TOKEN_STORAGE_KEY,
} from '../services/api';

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateFavorites: (favorites: string[]) => void;
  updateAvatar: (file: AvatarFile) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearAuth = useCallback(() => {
    setUser(null);
    setToken(null);
  }, []);

  useEffect(() => {
    let isMounted = true;
    setUnauthorizedHandler(clearAuth);

    const restoreSession = async () => {
      try {
        const storedToken = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
        if (!storedToken || !isMounted) return;

        setToken(storedToken);
        const currentUser = await getMe();
        if (isMounted) {
          setUser(currentUser);
        }
      } catch (error) {
        if (
          !axios.isAxiosError(error) ||
          error.response?.status !== 401
        ) {
          console.warn('Unable to restore the saved session:', error);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void restoreSession();

    return () => {
      isMounted = false;
      setUnauthorizedHandler(undefined);
    };
  }, [clearAuth]);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await login(email, password);
    await AsyncStorage.setItem(TOKEN_STORAGE_KEY, result.token);
    setToken(result.token);
    setUser(result.user);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await logout();
    } finally {
      clearAuth();
    }
  }, [clearAuth]);

  const updateFavorites = useCallback((favorites: string[]) => {
    setUser((currentUser) =>
      currentUser ? { ...currentUser, favorites } : currentUser
    );
  }, []);

  const updateAvatar = useCallback(async (file: AvatarFile) => {
    const result = await uploadAvatar(file);
    setUser((currentUser) =>
      currentUser
        ? { ...currentUser, avatarUrl: result.avatarUrl }
        : currentUser
    );
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isLoading,
      signIn,
      signOut,
      updateFavorites,
      updateAvatar,
    }),
    [user, token, isLoading, signIn, signOut, updateFavorites, updateAvatar]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
