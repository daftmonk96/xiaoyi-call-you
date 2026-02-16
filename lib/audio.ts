/**
 * 音频逻辑：录音、播放、权限与模式
 * 与 UI 无关，供 useCallFlow 调用
 */

import { Audio } from 'expo-av';
import { InterruptionModeIOS, InterruptionModeAndroid } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import { logger } from '@/lib/logger';
import { TTS_VOLUME } from '@/constants/ui';

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  let binary = '';
  for (let i = 0; i < len; i++) binary += String.fromCharCode(bytes[i]);
  if (typeof globalThis.btoa === 'function') return globalThis.btoa(binary);
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';
  for (let i = 0; i < len; i += 3) {
    const a = bytes[i];
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    result += chars[a >> 2];
    result += chars[((a & 3) << 4) | (b ?? 0) >> 4];
    result += i + 1 < len ? chars[((b ?? 0) & 15) << 2 | (c ?? 0) >> 6] : '=';
    result += i + 2 < len ? chars[(c ?? 0) & 63] : '=';
  }
  return result;
}

export async function requestPermissionsAndSetAudioMode(): Promise<{ granted: boolean; error?: string }> {
  logger.audio('requestPermissionsAndSetAudioMode start');
  try {
    const { granted } = await Audio.requestPermissionsAsync();
    if (!granted) {
      logger.session('permission denied');
      return { granted: false, error: '未获得麦克风权限' };
    }
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
      interruptionModeIOS: InterruptionModeIOS.DuckOthers,
      shouldDuckAndroid: true,
      interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
      playThroughEarpieceAndroid: false,
    });
    logger.audio('permission ok, audio mode set');
    return { granted: true };
  } catch (e) {
    logger.error('Audio', 'requestPermissionsAndSetAudioMode failed', e);
    return { granted: false, error: e instanceof Error ? e.message : String(e) };
  }
}

const RECORDING_PRESET =
  'RecordingOptionsPresets' in Audio &&
  typeof (Audio as Record<string, unknown>).RecordingOptionsPresets === 'object'
    ? (Audio as Record<string, { HIGH_QUALITY?: Audio.RecordingOptions }>).RecordingOptionsPresets?.HIGH_QUALITY
    : undefined;

const FALLBACK_OPTIONS = {
  android: {
    extension: '.m4a',
    outputFormat: 2,
    audioEncoder: 3,
    sampleRate: 44100,
    numberOfChannels: 1,
    bitRate: 128000,
  },
  ios: {
    extension: '.m4a',
    audioQuality: 0x60,
    outputFormat: 'mp4a',
    sampleRate: 44100,
    numberOfChannels: 1,
    bitRate: 128000,
  },
  web: { mimeType: 'audio/webm', bitsPerSecond: 128000 },
} as Audio.RecordingOptions;

export async function createRecordingAsync(): Promise<Audio.Recording> {
  logger.audio('createRecordingAsync start', { preset: !!RECORDING_PRESET });
  const { recording } = await Audio.Recording.createAsync(
    RECORDING_PRESET ?? FALLBACK_OPTIONS
  );
  logger.audio('createRecordingAsync ok, recording started');
  return recording;
}

export async function stopRecordingAndGetUri(recording: Audio.Recording): Promise<string | null> {
  logger.audio('stopRecordingAndGetUri start');
  await recording.stopAndUnloadAsync();
  const uri = recording.getURI();
  logger.audio('stopRecordingAndGetUri ok', { hasUri: !!uri, uriTail: uri?.slice(-36) });
  return uri;
}

const TEMP_SPEECH_PATH = `${FileSystem.cacheDirectory}temp_speech.mp3`;

export type PlaybackEndCallback = () => void;

/**
 * 将 base64 写入缓存并播放，播放结束后调用 onEnd（用于回到 Idle，支持多轮对话）
 * 含 fallback 超时，确保 onEnd 被调用，避免无法第二次说话
 */
export async function playBase64Async(
  base64: string,
  onEnd: PlaybackEndCallback
): Promise<Audio.Sound> {
  logger.audio('playBase64Async start', { base64Length: base64.length });
  await FileSystem.writeAsStringAsync(TEMP_SPEECH_PATH, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  logger.audio('playBase64Async file written', { path: TEMP_SPEECH_PATH });

  let ended = false;
  const safeOnEnd = (source: string) => {
    if (ended) return;
    ended = true;
    logger.audio('playBase64Async onEnd', { source });
    onEnd();
  };

  const volume = Math.max(0, Math.min(1, TTS_VOLUME));
  const { sound } = await Audio.Sound.createAsync(
    { uri: TEMP_SPEECH_PATH },
    { shouldPlay: true, volume },
    (status) => {
      if (!status.isLoaded) return;
      if (status.didJustFinish && !status.isPlaying) {
        safeOnEnd('didJustFinish');
        sound?.unloadAsync().catch(() => {});
      }
    }
  );
  await sound.setVolumeAsync(volume);
  logger.audio('playBase64Async Sound created, playing', { volume });

  // 兜底：若 60s 内未收到 didJustFinish，仍回调 onEnd，避免卡在 Speaking
  const fallbackTimer = setTimeout(() => {
    logger.audio('playBase64Async fallback 60s timeout');
    safeOnEnd('fallbackTimeout');
  }, 60000);
  const origUnload = sound.unloadAsync.bind(sound);
  sound.unloadAsync = async () => {
    clearTimeout(fallbackTimer);
    return origUnload();
  };

  return sound;
}
