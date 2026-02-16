import { Stack } from 'expo-router';
import { colors } from '@/constants/colors';

export default function DialLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'default',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="incoming" />
      <Stack.Screen name="call" />
    </Stack>
  );
}
