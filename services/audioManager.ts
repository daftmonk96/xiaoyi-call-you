/**
 * 全局单例音频播放器 - 支持 TTS 播放与立即打断 (interrupt)
 * 保证同一时间只有一个 Sound 在播放，interrupt() 无延迟执行
 * 提供 configureAudioModeForCall：通话时激活硬件 AEC / 独占通道，减少回声
 */

import { Audio } from 'expo-av';
import { InterruptionModeIOS, InterruptionModeAndroid } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import { logger } from '@/lib/logger';
import { TTS_VOLUME } from '@/constants/ui';

const TEMP_SPEECH_PATH = `${FileSystem.cacheDirectory}temp_speech.mp3`;

let currentSound: Audio.Sound | null = null;
let fillerSound: Audio.Sound | null = null;
let playbackEndCallback: (() => void) | null = null;
let interruptCallback: (() => void) | null = null;
let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

export const audioManager = {
  get isAISpeaking(): boolean {
    return currentSound != null;
  },

  setOnInterrupt(cb: (() => void) | null): void {
    interruptCallback = cb;
  },

  /**
   * 通话前调用：请求麦克风权限并设置音频模式，激活硬件回声消除与独占通道（DoNotMix）
   */
  async configureAudioModeForCall(): Promise<{ granted: boolean; error?: string }> {
    logger.audio('configureAudioModeForCall start');
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        logger.session('permission denied');
        return { granted: false, error: '未获得麦克风权限' };
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        interruptionModeIOS: InterruptionModeIOS.DoNotMix,
        shouldDuckAndroid: true,
        interruptionModeAndroid: InterruptionModeAndroid.DoNotMix,
        playThroughEarpieceAndroid: false,
      });
      logger.audio('configureAudioModeForCall ok');
      return { granted: true };
    } catch (e) {
      logger.error('AudioManager', 'configureAudioModeForCall failed', e);
      return { granted: false, error: e instanceof Error ? e.message : String(e) };
    }
  },

  /**
   * 播放填充音（非阻塞）。假定已存在 assets/sounds/filler.mp3；加载失败则打日志并跳过。
   */
  playFiller(): void {
    this.stopFiller();
    (async () => {
      try {
        const source = require('@/assets/sounds/filler.mp3');
        const { sound } = await Audio.Sound.createAsync(source, { shouldPlay: true });
        fillerSound = sound;
        logger.audio('audioManager filler started');
      } catch (e) {
        console.log('Filler sound not found, skipping');
      }
    })();
  },

  /** 停止填充音（正式 TTS 或 interrupt 时调用） */
  stopFiller(): void {
    const s = fillerSound;
    fillerSound = null;
    if (s) {
      s.stopAsync().catch(() => {});
      s.unloadAsync().catch(() => {});
    }
  },

  /**
   * 播放 base64 音频；播放开始 isAISpeaking = true，结束或被打断后 = false
   */
  async playAudio(base64: string, onPlaybackFinish?: () => void): Promise<void> {
    this.interrupt();
    playbackEndCallback = onPlaybackFinish ?? null;
    try {
      await FileSystem.writeAsStringAsync(TEMP_SPEECH_PATH, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const volume = Math.max(0, Math.min(1, TTS_VOLUME));
      const { sound } = await Audio.Sound.createAsync(
        { uri: TEMP_SPEECH_PATH },
        { shouldPlay: true, volume },
        (status) => {
          if (!status.isLoaded) return;
          if (status.didJustFinish && !status.isPlaying) {
            this._onPlaybackEnd('didJustFinish');
          }
        }
      );
      sound.setVolumeAsync(volume).catch(() => {});
      currentSound = sound;
      logger.audio('audioManager playAudio started', { volume });

      fallbackTimer = setTimeout(() => {
        logger.audio('audioManager fallback 60s timeout');
        this._onPlaybackEnd('fallbackTimeout');
      }, 60000);
    } catch (e) {
      logger.error('AudioManager', 'playAudio failed', e);
      currentSound = null;
      playbackEndCallback = null;
      if (onPlaybackFinish) onPlaybackFinish();
    }
  },

  /**
   * 立即停止播放并卸载，isAISpeaking 置为 false。必须无延迟执行。
   */
  /** 立即停止播放（含填充音），不触发 onPlaybackFinish；会调用 setOnInterrupt 注册的回调 */
  interrupt(): void {
    this.stopFiller();
    if (fallbackTimer) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    const s = currentSound;
    currentSound = null;
    playbackEndCallback = null;
    if (s) {
      logger.audio('audioManager interrupt');
      s.stopAsync().catch(() => {});
      s.unloadAsync().catch(() => {});
    }
    if (interruptCallback) {
      try {
        interruptCallback();
      } catch (_) {}
    }
  },

  _onPlaybackEnd(source: string): void {
    if (fallbackTimer) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    const s = currentSound;
    currentSound = null;
    if (s) {
      logger.audio('audioManager onPlaybackEnd', { source });
      s.unloadAsync().catch(() => {});
    }
    const cb = playbackEndCallback;
    playbackEndCallback = null;
    if (cb) cb();
  },
};
