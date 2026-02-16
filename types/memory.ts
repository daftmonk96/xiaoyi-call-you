/**
 * 记忆与日记数据结构（V2.0：多模式）
 */

import type { ChatMessage } from '@/services/config';

/** 通话模式 */
export type CallMode = 'autobiography' | 'diary' | 'reminder';

/** 单条日记/通话记录 */
export interface DiaryEntry {
  id: string;
  date: number;
  summary: string;
  fullTranscript: ChatMessage[];
  mood: string;
  tags: string[];
  /** 通话模式（V2.0） */
  mode: CallMode;
  /** 列表页展示用图标名（Lucide 或本地） */
  icon: string;
}

/** 存在 AsyncStorage 的 memory_context 结构 */
export interface MemoryContextStorage {
  userProfile: string;
  recentSummaries: string[];
  lastCallContext: ChatMessage[];
}

/** 供 LLM System Prompt 使用的上下文（可由 getMemoryContext 拼成字符串） */
export interface MemoryContextForPrompt {
  userProfile: string;
  recentSummaries: string[];
  lastCallContext: ChatMessage[];
}
