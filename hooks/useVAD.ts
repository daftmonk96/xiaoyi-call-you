/**
 * 语音活动检测 (VAD) - 基于 expo-av 录音 metering，驱动伪全双工回合
 * 状态: IDLE -> DETECTING -> SPEAKING -> (静音达时) -> SUBMITTING -> onSpeechEnd(uri) -> 可再次 DETECTING
 */

import { useRef, useState, useCallback } from 'react';
import { Audio } from 'expo-av';
import { logger } from '@/lib/logger';

/** 判定「开始说话」的 dB 阈值，高于此值视为有人声。调高可减少 TTS 回声被收录（如 -38～-35） */
const BASE_THRESHOLD = -10;
const INTERRUPT_THRESHOLD = -15;
/** 判定「静音」的 dB 阈值，低于此值且持续 SILENCE_DURATION_MS 后结束本轮 */
const SILENCE_THRESHOLD = -50;
const SILENCE_DURATION_MS = 400;
const MIN_SPEECH_DURATION_MS = 250;
const PROGRESS_UPDATE_INTERVAL_MS = 100;
const FALLBACK_SUBMIT_MS = 2500;
/** 设为 true 可打日志 Metering / Threshold，便于调 BARGE_IN 与 INTERRUPT_THRESHOLD */
const VAD_DEBUG = false;

const AndroidOutputFormat = (Audio as Record<string, unknown>).AndroidOutputFormat ?? { MPEG_4: 2 };
const AndroidAudioEncoder = (Audio as Record<string, unknown>).AndroidAudioEncoder ?? { AAC: 3 };
const IOSAudioQuality = (Audio as Record<string, unknown>).IOSAudioQuality ?? { MEDIUM: 0x40 };
const IOSOutputFormat = (Audio as Record<string, unknown>).IOSOutputFormat ?? { MPEG4AAC: 'aac ' };

const RECORDING_OPTIONS: Audio.RecordingOptions = {
  isMeteringEnabled: true,
  android: {
    extension: '.m4a',
    outputFormat: (AndroidOutputFormat as { MPEG_4: number }).MPEG_4,
    audioEncoder: (AndroidAudioEncoder as { AAC: number }).AAC,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 32000,
  },
  ios: {
    extension: '.m4a',
    outputFormat: (IOSOutputFormat as { MPEG4AAC: string }).MPEG4AAC,
    audioQuality: (IOSAudioQuality as { MEDIUM: number }).MEDIUM,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 32000,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {
    mimeType: 'audio/webm',
    bitsPerSecond: 128000,
  },
};

export type VoiceState = 'IDLE' | 'DETECTING' | 'SPEAKING' | 'SUBMITTING';

export type UseVADOptions = {
  onSpeechEnd: (uri: string) => void;
  onMetering?: (db: number) => void;
  /** 动态阈值：返回 true 时使用 INTERRUPT_THRESHOLD(-15)，否则 BASE_THRESHOLD(-45)，用于抑制 AI 回声 */
  getIsAISpeaking?: () => boolean;
};

export function useVAD(options: UseVADOptions | ((uri: string) => void)) {
  const { onSpeechEnd, onMetering, getIsAISpeaking } =
    typeof options === 'function'
      ? { onSpeechEnd: options, onMetering: undefined, getIsAISpeaking: undefined }
      : options;
  const [voiceState, setVoiceState] = useState<VoiceState>('IDLE');
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const silenceStartRef = useRef<number | null>(null);
  const isSubmittingRef = useRef(false);
  const voiceStateRef = useRef<VoiceState>('IDLE');
  const onSpeechEndRef = useRef(onSpeechEnd);
  const onMeteringRef = useRef(onMetering);
  const getIsAISpeakingRef = useRef(getIsAISpeaking);
  voiceStateRef.current = voiceState;
  onSpeechEndRef.current = onSpeechEnd;
  onMeteringRef.current = onMetering;
  getIsAISpeakingRef.current = getIsAISpeaking;

  const stopCurrentRecording = useCallback(async (): Promise<string | null> => {
    const rec = recordingRef.current;
    if (!rec) return null;
    recordingRef.current = null;
    try {
      await rec.stopAndUnloadAsync();
      const uri = rec.getURI();
      logger.audio('VAD stopRecording', { hasUri: !!uri });
      return uri;
    } catch (e) {
      logger.error('VAD', 'stopAndUnload failed', e);
      return null;
    }
  }, []);

  const startRecording = useCallback(async () => {
    if (recordingRef.current) return;
    try {
      setVoiceState('DETECTING');
      silenceStartRef.current = null;
      const { recording } = await Audio.Recording.createAsync(
        RECORDING_OPTIONS,
        (status) => {
          if (!status.isRecording) return;
          const metering = status.metering;
          const meteringVal = metering ?? -160;
          const isAISpeaking = getIsAISpeakingRef.current?.() ?? false;
          const currentThreshold = isAISpeaking ? INTERRUPT_THRESHOLD : BASE_THRESHOLD;
          if (VAD_DEBUG) logger.audio('VAD metering', { metering: meteringVal, threshold: currentThreshold });
          onMeteringRef.current?.(meteringVal);

          const trySubmit = () => {
            if (isSubmittingRef.current) return;
            if (status.durationMillis < MIN_SPEECH_DURATION_MS) {
              silenceStartRef.current = null;
              return;
            }
            isSubmittingRef.current = true;
            setVoiceState('SUBMITTING');
            setIsUserSpeaking(false);
            (async () => {
              const uri = await stopCurrentRecording();
              isSubmittingRef.current = false;
              if (uri) {
                logger.callFlow('VAD onSpeechEnd', { uri: uri.slice(-40) });
                onSpeechEndRef.current(uri);
              }
              setVoiceState('IDLE');
              startRecording();
            })();
          };

          if (metering === undefined) {
            if (status.durationMillis >= FALLBACK_SUBMIT_MS) {
              logger.audio('VAD fallback submit (no metering)', { durationMillis: status.durationMillis });
              trySubmit();
            }
            return;
          }

          if (meteringVal > currentThreshold) {
            silenceStartRef.current = null;
            setVoiceState('SPEAKING');
            setIsUserSpeaking(true);
            return;
          }
          if (voiceStateRef.current === 'SPEAKING' && meteringVal < SILENCE_THRESHOLD) {
            const now = Date.now();
            if (silenceStartRef.current === null) silenceStartRef.current = now;
            const elapsed = now - (silenceStartRef.current ?? now);
            if (elapsed >= SILENCE_DURATION_MS) {
              trySubmit();
            }
          }
        },
        PROGRESS_UPDATE_INTERVAL_MS
      );
      recordingRef.current = recording;
      if (recording.setProgressUpdateInterval) {
        recording.setProgressUpdateInterval(PROGRESS_UPDATE_INTERVAL_MS);
      }
      logger.audio('VAD start', {});
    } catch (e) {
      logger.error('VAD', 'start failed', e);
      setVoiceState('IDLE');
      setIsUserSpeaking(false);
    }
  }, [stopCurrentRecording]);

  const start = useCallback(() => {
    startRecording();
  }, [startRecording]);

  const stop = useCallback(async () => {
    const uri = await stopCurrentRecording();
    setVoiceState('IDLE');
    setIsUserSpeaking(false);
    return uri;
  }, [stopCurrentRecording]);

  const pause = useCallback(async () => {
    const rec = recordingRef.current;
    if (rec && rec.pauseAsync) {
      await rec.pauseAsync();
      setVoiceState('IDLE');
      setIsUserSpeaking(false);
    }
  }, []);

  const resume = useCallback(async () => {
    const rec = recordingRef.current;
    if (rec && rec.startAsync) {
      await rec.startAsync();
      setVoiceState('DETECTING');
    }
  }, []);

  return {
    start,
    stop,
    pause,
    resume,
    voiceState,
    isUserSpeaking,
  };
}
