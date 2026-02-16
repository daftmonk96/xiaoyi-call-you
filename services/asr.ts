/**
 * ASR - 语音转文字（硅基流动）
 */

import { SILICON_API_KEY, SILICON_BASE } from './config';
import { logger } from '@/lib/logger';

export async function transcribeAudio(uri: string): Promise<string> {
  logger.asr('transcribe start', { uri: uri?.slice(-40) });

  const formData = new FormData();
  // @ts-expect-error React Native FormData 支持 { uri, name, type }
  formData.append('file', {
    uri,
    name: 'audio.m4a',
    type: 'audio/m4a',
  });
  formData.append('model', 'FunAudioLLM/SenseVoiceSmall');

  const res = await fetch(`${SILICON_BASE}/v1/audio/transcriptions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${SILICON_API_KEY}` },
    body: formData,
  });

  if (!res.ok) {
    const errText = await res.text();
    logger.error('ASR', 'transcribe failed', { status: res.status, body: errText });
    throw new Error(`SiliconCloud ASR error ${res.status}: ${errText}`);
  }

  const data = (await res.json()) as { text?: string };
  const text = (data.text ?? '').trim();
  logger.asr('transcribe ok', { length: text.length, preview: text.slice(0, 30) });
  return text;
}
