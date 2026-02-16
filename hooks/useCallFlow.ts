/**
 * 通话页交互逻辑：状态、录音、ASR→LLM→TTS 流水线、播放结束回到 Idle（支持多轮）
 */

import { useRef, useState, useCallback, useEffect } from 'react';
import * as FileSystem from 'expo-file-system/legacy';
import { transcribeAudio } from '@/services/asr';
import { chatWithAI } from '@/services/llm';
import { textToSpeech } from '@/services/tts';
import { getMemoryContext } from '@/services/memoryManager';
import type { ChatMessage } from '@/services/config';
import { getSystemPromptForMode } from '@/constants/prompts';
import type { CallMode } from '@/types/memory';
import { arrayBufferToBase64 } from '@/lib/audio';
import { audioManager } from '@/services/audioManager';
import { logger } from '@/lib/logger';

const ASR_DELAY_MS = 50;
const ASR_MIN_FILE_BYTES = 1024;

export type CallStatus = 'Idle' | 'Listening' | 'Thinking' | 'Speaking';

export function useCallFlow(mode: CallMode = 'diary') {
  const [status, setStatus] = useState<CallStatus>('Idle');
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [errorLog, setErrorLog] = useState('');

  const conversationRef = useRef<ChatMessage[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    audioManager.setOnInterrupt(() => setStatus('Idle'));
    return () => audioManager.setOnInterrupt(null);
  }, []);

  // 计时
  const startTimer = useCallback(() => {
    timerRef.current = setInterval(() => setTimerSeconds((s) => s + 1), 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);
  // 在调用处用 useEffect(startTimer, [startTimer]) 即可

  const runPipeline = useCallback(
    async (uri: string) => {
      logger.callFlow('pipeline start', { uri: uri?.slice(-40) });
      setStatus('Thinking');
      audioManager.playFiller();

      try {
        await new Promise((r) => setTimeout(r, ASR_DELAY_MS));
        try {
          const info = await FileSystem.getInfoAsync(uri, { size: true });
          const size = (info as { size?: number }).size ?? 0;
          if (size < ASR_MIN_FILE_BYTES) {
            logger.asr('skip: file too short', { size });
            setStatus('Idle');
            return;
          }
        } catch (_) {}

        const userText = await transcribeAudio(uri);
        const userContent = userText?.trim() || '(未识别到文字)';
        if (!userText?.trim()) {
          logger.callFlow('pipeline skip: empty ASR');
          setStatus('Idle');
          return;
        }

        conversationRef.current.push({ role: 'user', content: userContent });
        setMessages([...conversationRef.current]);

        const memoryContext = await getMemoryContext();
        const modePrompt = getSystemPromptForMode(mode);
        const systemContent = memoryContext.trim()
          ? `${modePrompt}\n\n${memoryContext}`
          : modePrompt;
        const apiMessages: ChatMessage[] = [
          { role: 'system', content: systemContent },
          ...conversationRef.current,
        ];
        const reply = await chatWithAI(apiMessages);
        setStatus('Speaking');

        const arrayBuffer = await textToSpeech(reply);
        const base64 = arrayBufferToBase64(arrayBuffer);

        conversationRef.current.push({ role: 'assistant', content: reply });
        setMessages([...conversationRef.current]);

        await audioManager.playAudio(base64, () => {
          logger.callFlow('playback end → Idle');
          setStatus('Idle');
        });
        logger.callFlow('pipeline ok, playing TTS');
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        logger.error('CallFlow', 'pipeline failed', e);
        setErrorLog(msg);
        setStatus('Idle');
      }
    },
    [mode]
  );

  const formatTime = useCallback((s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }, []);

  const statusLabel =
    status === 'Listening'
      ? 'Listening...'
      : status === 'Thinking'
        ? 'Thinking...'
        : status === 'Speaking'
          ? 'Speaking...'
          : '';

  return {
    timerSeconds,
    startTimer,
    status,
    statusLabel,
    messages,
    conversationRef,
    errorLog,
    setErrorLog,
    isSpeaking: status === 'Speaking',
    formatTime,
    runPipeline,
  };
}
