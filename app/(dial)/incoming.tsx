/**
 * 来电页 - 毛玻璃风格；接收 mode 参数并传给 call
 * 使用 useSafeAreaInsets 保证底部 = 设备 safe 底部 + Tab 栏高度 + 可配置上移，避免按钮被 Tab 遮挡。
 */
import { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, ImageBackground, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassOrbAvatar } from '@/components/ui/GlassOrbAvatar';
import { CallInfoDisplay } from '@/components/ui/CallInfoDisplay';
import { GlassButton } from '@/components/ui/GlassButton';
import {
  INCOMING_TOP_OFFSET_PCT,
  INCOMING_AVATAR_TOP_PCT,
  INCOMING_TEXT_UP_PCT,
  INCOMING_BUTTONS_UP_PCT,
  INCOMING_TAB_BAR_HEIGHT,
  INCOMING_BUTTONS_PADDING_HORIZONTAL,
  INCOMING_BUTTONS_GAP,
  INCOMING_NAME,
  INCOMING_TOPIC,
  INCOMING_BUTTON_STYLE,
} from '@/constants/ui';
import type { CallMode } from '@/types/memory';

const VIBRATION_INTERVAL_MS = 1000;
const DEFAULT_MODE: CallMode = 'diary';

export default function IncomingScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const callMode: CallMode =
    mode === 'autobiography' || mode === 'diary' || mode === 'reminder' ? mode : DEFAULT_MODE;

  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [backgroundReady, setBackgroundReady] = useState(false);

  const topOffset = height * INCOMING_TOP_OFFSET_PCT;
  const textUp = height * INCOMING_TEXT_UP_PCT;
  const buttonsUp = height * INCOMING_BUTTONS_UP_PCT;
  const bottomPadding = insets.bottom + INCOMING_TAB_BAR_HEIGHT + buttonsUp;
  const avatarTopPct = height * INCOMING_AVATAR_TOP_PCT;

  useEffect(() => {
    const runVibration = () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    };
    runVibration();
    intervalRef.current = setInterval(runVibration, VIBRATION_INTERVAL_MS);
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, []);

  const stopVibration = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const handleReject = () => {
    stopVibration();
    router.replace('/(dial)');
  };

  const handleAccept = () => {
    stopVibration();
    router.replace({ pathname: '/call', params: { mode: callMode } });
  };

  return (
    <View style={styles.container}>
      <ImageBackground
        source={require('@/assets/images/incoming-bg.png')}
        style={styles.backgroundImage}
        resizeMode="cover"
        onLoadEnd={() => setBackgroundReady(true)}
      >
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.5)']}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      </ImageBackground>
      <View style={[styles.safe, { paddingTop: topOffset + insets.top, paddingBottom: bottomPadding }]} pointerEvents={backgroundReady ? 'auto' : 'none'}>
        <View style={[styles.content, backgroundReady && styles.contentVisible]}>
          <View style={[styles.top, { paddingTop: avatarTopPct }]}>
            <GlassOrbAvatar source={require('@/assets/images/3d-phone.jpg')} />
          </View>
          <View style={[styles.middle, { paddingBottom: textUp }]}>
            <CallInfoDisplay name={INCOMING_NAME} topic={INCOMING_TOPIC} />
          </View>
          <View style={[styles.bottom, { paddingHorizontal: INCOMING_BUTTONS_PADDING_HORIZONTAL, gap: INCOMING_BUTTONS_GAP }]}>
            <GlassButton type="decline" onPress={handleReject} styleConfig={INCOMING_BUTTON_STYLE} />
            <GlassButton type="answer" onPress={handleAccept} styleConfig={INCOMING_BUTTON_STYLE} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  backgroundImage: { ...StyleSheet.absoluteFillObject },
  safe: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
    opacity: 0,
  },
  contentVisible: { opacity: 1 },
  top: { flex: 0, alignItems: 'center' },
  middle: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  bottom: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    width: '100%',
  },
});
