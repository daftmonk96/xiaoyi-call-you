/**
 * API 统一导出（兼容旧引用）
 * 实际实现见 asr.ts / llm.ts / tts.ts，配置见 config.ts
 */

export type { ChatMessage } from './config';
export { transcribeAudio } from './asr';
export { chatWithAI } from './llm';
export { textToSpeech } from './tts';
