import { Stack } from 'expo-router';

export default function UserLayout() {
  return (
    <Stack
      screenOptions={{
        headerTintColor: '#2E7D32',
        headerBackTitle: 'Back',
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="design/[id]"
        options={{ title: 'Design Details' }}
      />
    </Stack>
  );
}
