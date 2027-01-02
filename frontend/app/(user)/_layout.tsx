import { Stack } from 'expo-router';
import { theme } from '../../constants/theme';

export default function UserLayout() {
  return (
    <Stack
      screenOptions={{
        headerTintColor: theme.colors.primary,
        headerBackTitle: 'Back',
        contentStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="design/[id]"
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="dst-test"
        options={{ headerShown: false }}
      />
    </Stack>
  );
}
