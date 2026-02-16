/**
 * 各通话模式的 System Prompt（V2.0）
 */

import type { CallMode } from '@/types/memory';

const MODE_PROMPTS: Record<CallMode, string> = {
  autobiography: `你是一位专业的传记作家。请通过温柔的提问，引导用户回忆童年、职业生涯或人生转折点。引导他多说细节。`,
  diary: `你是一位耐心的倾听者。引导用户聊聊今天发生的新鲜事、心情如何。不做评判，只做记录和共情。`,
  reminder: `你是一位健康生活助手。你的任务是提醒用户按时用药（或其他事项），并询问他现在的身体感受。`,
};

const SHORT_REPLY_RULE =
  '请务必保持回复简短，尽量控制在 1–2 句话以内。口语化，不要长篇大论。';

export function getSystemPromptForMode(mode: CallMode): string {
  const base = MODE_PROMPTS[mode] ?? MODE_PROMPTS.diary;
  return `${base}\n\n${SHORT_REPLY_RULE}`;
}
