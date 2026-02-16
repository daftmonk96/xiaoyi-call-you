/**
 * LLM - 对话（DeepSeek）
 */

import { DEEPSEEK_API_KEY, DEEPSEEK_BASE, type ChatMessage } from './config';
import { logger } from '@/lib/logger';

export async function chatWithAI(messages: ChatMessage[]): Promise<string> {
  logger.llm('chat start', { messageCount: messages.length });

  const res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({ model: 'deepseek-chat', messages }),
  });

  if (!res.ok) {
    const errText = await res.text();
    logger.error('LLM', 'chat failed', { status: res.status, body: errText });
    throw new Error(`DeepSeek API error ${res.status}: ${errText}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (content == null) {
    logger.error('LLM', 'no content in response', data);
    throw new Error('DeepSeek API: no content in response');
  }
  logger.llm('chat ok', { replyLength: content.length, preview: content.slice(0, 30) });
  return content;
}

const SUMMARY_SYSTEM = `你是一个通话记录分析助手。根据用户与 AI 助手的完整对话，输出一段约 100 字的中文「日记摘要」，以及情绪标签和话题标签。
情绪标签只输出一个英文词，如：Happy, Sad, Anxious, Calm, Excited, Tired, Stressed, Grateful 等。
话题标签输出 2～4 个中文词，如：工作、情感、健康、学习。
请严格按以下 JSON 格式输出，不要包含其他文字：
{"summary":"...","mood":"...","tags":["...","..."]}`;

export type DiarySummaryResult = { summary: string; mood: string; tags: string[] };

/**
 * 为一次通话生成日记摘要、情绪、标签（供 memoryManager.saveCallRecord 使用）
 */
export async function summarizeCallForDiary(transcript: ChatMessage[]): Promise<DiarySummaryResult> {
  logger.llm('summarizeCallForDiary start', { turns: transcript.length });

  const messages: ChatMessage[] = [
    { role: 'system', content: SUMMARY_SYSTEM },
    {
      role: 'user',
      content: `请根据以下对话生成摘要与标签：\n${transcript
        .map((m) => `${m.role}: ${m.content}`)
        .join('\n')}`,
    },
  ];

  const res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({ model: 'deepseek-chat', messages }),
  });

  if (!res.ok) {
    const errText = await res.text();
    logger.error('LLM', 'summarizeCallForDiary failed', { status: res.status, body: errText });
    throw new Error(`DeepSeek summary error ${res.status}: ${errText}`);
  }

  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const raw = data.choices?.[0]?.message?.content?.trim();
  if (!raw) {
    logger.error('LLM', 'summarizeCallForDiary no content', data);
    throw new Error('DeepSeek summary: no content');
  }

  try {
    const parsed = JSON.parse(raw) as DiarySummaryResult;
    if (!parsed.summary || !parsed.mood || !Array.isArray(parsed.tags)) {
      throw new Error('Invalid shape');
    }
    logger.llm('summarizeCallForDiary ok', {
      summaryLen: parsed.summary.length,
      mood: parsed.mood,
      tags: parsed.tags,
    });
    return {
      summary: String(parsed.summary).slice(0, 500),
      mood: String(parsed.mood),
      tags: Array.isArray(parsed.tags) ? parsed.tags.map(String).slice(0, 10) : [],
    };
  } catch (e) {
    logger.error('LLM', 'summarizeCallForDiary parse failed', { raw, error: e });
    return {
      summary: raw.slice(0, 200),
      mood: 'Neutral',
      tags: [],
    };
  }
}
