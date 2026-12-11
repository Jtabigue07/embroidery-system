import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import { theme } from '../constants/theme';

export type ThemeMode = 'light' | 'dark';

export type ThemeColors = {
  background: string;
  text: string;
  card: string;
  primary: string;
  accent: string;
  subtitle: string;
  border: string;
  onPrimary: string;
};

export const LIGHT_COLORS: ThemeColors = {
  background: theme.colors.canvas,
  text: theme.colors.ink,
  card: theme.colors.canvas,
  primary: theme.colors.primary,
  accent: theme.colors.primary,
  subtitle: theme.colors.steel,
  border: theme.colors.hairline,
  onPrimary: theme.colors.onPrimary,
};

export const DARK_COLORS: ThemeColors = {
  background: theme.colors.canvasDark,
  text: theme.colors.onDark,
  card: theme.colors.charcoal,
  primary: theme.colors.onDark,
  accent: theme.colors.primary,
  subtitle: theme.colors.onDarkMuted,
  border: theme.colors.hairlineDark,
  onPrimary: theme.colors.ink,
};

type ThemeContextValue = {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

/** Provides light and dark theme state and color tokens across the application. */
export function ThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const [modeOverride, setModeOverride] = useState<ThemeMode | null>(null);

  const mode: ThemeMode = modeOverride ?? (systemScheme === 'dark' ? 'dark' : 'light');
  const isDark = mode === 'dark';

  const setThemeMode = useCallback((nextMode: ThemeMode) => {
    setModeOverride(nextMode);
  }, []);

  const toggleTheme = useCallback(() => {
    setModeOverride((prev) => {
      const current = prev ?? (systemScheme === 'dark' ? 'dark' : 'light');
      return current === 'dark' ? 'light' : 'dark';
    });
  }, [systemScheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark,
      colors: isDark ? DARK_COLORS : LIGHT_COLORS,
      setThemeMode,
      toggleTheme,
    }),
    [isDark, mode, setThemeMode, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Returns the active theme mode, color tokens, and theme toggle helpers. */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
