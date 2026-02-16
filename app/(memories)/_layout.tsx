import { Stack } from 'expo-router';
import { colors } from '@/constants/colors';

export default function MemoriesLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'default',
      }}
    >
      <Stack.Screen name="memories" />
      <Stack.Screen name="memory/[id]" />
    </Stack>
  );
}
