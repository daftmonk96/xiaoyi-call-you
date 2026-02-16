/**
 * 音频会话：请求麦克风权限并设置音频模式（仅通话页需要）
 */

import { useEffect } from 'react';
import { requestPermissionsAndSetAudioMode } from '@/lib/audio';
import { logger } from '@/lib/logger';

export function useAudioSession(setErrorLog: (msg: string) => void) {
  useEffect(() => {
    logger.session('useAudioSession mount, requesting permission');
    let cancelled = false;
    (async () => {
      const { granted, error } = await requestPermissionsAndSetAudioMode();
      if (cancelled) return;
      if (!granted && error) {
        logger.session('useAudioSession permission failed', { error });
        setErrorLog(error);
      } else {
        logger.session('useAudioSession permission ok');
        setErrorLog('');
      }
    })();
    return () => {
      cancelled = true;
      logger.session('useAudioSession unmount');
    };
  }, [setErrorLog]);
}
