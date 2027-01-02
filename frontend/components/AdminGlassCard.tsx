import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { theme } from '../constants/theme';

type AdminGlassCardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
};

export default function AdminGlassCard({
  children,
  style,
  contentStyle,
}: AdminGlassCardProps) {
  return (
    <View style={[styles.shadow, style]}>
      <View style={styles.surface}>
        {Platform.OS === 'ios' ? (
          <BlurView
            intensity={38}
            tint="light"
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.tint]}
        />
        <View style={[styles.content, contentStyle]}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    borderRadius: theme.radius.xl,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
  },
  surface: {
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.62)',
    borderRadius: theme.radius.xl,
    backgroundColor:
      Platform.OS === 'ios'
        ? 'rgba(255,255,255,0.68)'
        : 'rgba(255,255,255,0.86)',
  },
  tint: {
    backgroundColor:
      Platform.OS === 'ios'
        ? 'rgba(255,255,255,0.42)'
        : 'rgba(255,255,255,0.12)',
  },
  content: {
    padding: theme.spacing.md,
  },
});
