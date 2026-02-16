/**
 * TTS - 文字转语音（硅基流动）
 * 预置女声：claire 温柔女声 | diana 欢快女声 | bella 激情女声 | anna 沉稳女声
 */

import { SILICON_API_KEY, SILICON_BASE } from './config';
import { logger } from '@/lib/logger';

const TTS_MODEL = 'FunAudioLLM/CosyVoice2-0.5B';
/** 女声：claire 温柔 | diana 欢快 | bella 激情 | anna 沉稳 */
const TTS_VOICE = `${TTS_MODEL}:anna`;

export async function textToSpeech(text: string): Promise<ArrayBuffer> {
  logger.tts('speech start', { textLength: text.length, voice: TTS_VOICE });

  const res = await fetch(`${SILICON_BASE}/v1/audio/speech`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${SILICON_API_KEY}`,
    },
    body: JSON.stringify({
      model: TTS_MODEL,
      voice: TTS_VOICE,
      input: text,
      response_format: 'mp3',
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    logger.error('TTS', 'speech failed', { status: res.status, body: errText });
    throw new Error(`SiliconCloud TTS error ${res.status}: ${errText}`);
  }

  const buffer = await res.arrayBuffer();
  logger.tts('speech ok', { bytes: buffer.byteLength });
  return buffer;
}
