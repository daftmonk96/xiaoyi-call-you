/**
 * 根布局 - 底部 Tab（拨打 / 记忆）+ 磨砂 Tab Bar；来电/通话页隐藏 Tab Bar
 */
import { Tabs, usePathname } from 'expo-router';
import { StyleSheet, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { StatusBar } from 'expo-status-bar';
import { Phone, List } from 'lucide-react-native';
import { colors } from '@/constants/colors';

export default function RootLayout() {
  const pathname = usePathname();
  const hideTabBar =
    pathname?.includes('incoming') === true || pathname?.includes('/call') === true;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.text,
          tabBarInactiveTintColor: colors.textSecondary,
          tabBarStyle: {
            position: 'absolute',
            borderTopWidth: 0,
            elevation: 0,
            backgroundColor: 'transparent',
            display: hideTabBar ? 'none' : 'flex',
          },
          tabBarBackground: () =>
            Platform.OS === 'ios' ? (
              <BlurView tint="dark" intensity={80} style={StyleSheet.absoluteFill} />
            ) : (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.85)' }]} />
            ),
          tabBarShowLabel: true,
          tabBarLabelStyle: { fontSize: 12, fontWeight: '500' },
        }}
      >
        <Tabs.Screen
          name="(dial)"
          options={{
            title: '拨打',
            tabBarIcon: ({ color, size }) => <Phone size={size} color={color} strokeWidth={2} />,
          }}
        />
        <Tabs.Screen
          name="(memories)"
          options={{
            title: '记忆',
            tabBarIcon: ({ color, size }) => <List size={size} color={color} strokeWidth={2} />,
          }}
        />
      </Tabs>
    </SafeAreaProvider>
  );
}
