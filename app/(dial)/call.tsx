/**
 * 通话页 V3.2 - 全双工 + 动态阈值防回声、硬件 AEC、接收反馈
 */
import { useEffect, useRef, useCallback } from 'react';
import { View, StyleSheet, ImageBackground, Platform } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { useCallFlow } from '@/hooks/useCallFlow';
import { useAudioSession } from '@/hooks/useAudioSession';
import { useVAD } from '@/hooks/useVAD';
import { saveCallRecord } from '@/services/memoryManager';
import { audioManager } from '@/services/audioManager';
import { CallScreenUI } from '@/components/CallScreen';
import { BLUR_INTENSITY } from '@/constants/ui';
import { logger } from '@/lib/logger';
import type { CallMode } from '@/types/memory';

const BG_IMAGE = require('@/assets/images/backgrounds/call.jpg');
const BARGE_IN_DB = -30;
const DEFAULT_MODE: CallMode = 'diary';

export default function CallScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const callMode: CallMode =
    mode === 'autobiography' || mode === 'diary' || mode === 'reminder' ? mode : DEFAULT_MODE;

  const flow = useCallFlow(callMode);
  useAudioSession(flow.setErrorLog);
  const savedRef = useRef(false);

  const onSpeechEnd = useCallback(
    (uri: string) => {
      if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      flow.runPipeline(uri);
    },
    [flow.runPipeline]
  );

  const vad = useVAD({
    onSpeechEnd,
    getIsAISpeaking: () => audioManager.isAISpeaking,
    onMetering: (db) => {
      if (db > BARGE_IN_DB && audioManager.isAISpeaking) {
        logger.callFlow('VAD barge-in', { db });
        audioManager.interrupt();
      }
    },
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { granted } = await audioManager.configureAudioModeForCall();
      if (!cancelled && granted) {
        vad.start();
      }
    })();
    return () => {
      cancelled = true;
      vad.stop();
    };
  }, []);

  useEffect(() => {
    return flow.startTimer();
  }, [flow.startTimer]);

  const saveOnce = useCallback(async () => {
    if (savedRef.current) return;
    savedRef.current = true;
    const transcript = flow.conversationRef.current;
    await saveCallRecord(transcript, callMode);
  }, [callMode, flow.conversationRef]);

  useEffect(() => {
    return () => {
      saveOnce();
    };
  }, [saveOnce]);

  const handleHangUp = useCallback(async () => {
    await vad.stop();
    await saveOnce();
    router.replace('/(memories)/memories');
  }, [vad, saveOnce]);

  return (
    <View style={styles.container}>
      <ImageBackground source={BG_IMAGE} style={styles.bgImage} resizeMode="cover">
        <BlurView intensity={BLUR_INTENSITY} tint="dark" style={StyleSheet.absoluteFill} />
      </ImageBackground>
      <CallScreenUI
        timerText={flow.formatTime(flow.timerSeconds)}
        statusLabel={flow.statusLabel}
        messages={flow.messages}
        errorLog={flow.errorLog}
        isSpeaking={flow.isSpeaking}
        isUserSpeaking={vad.isUserSpeaking}
        onHangUp={handleHangUp}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  bgImage: { ...StyleSheet.absoluteFillObject },
});
