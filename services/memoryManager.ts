/**
 * 记忆管理：日记存储、上下文构建、裁剪
 * V1.0 持久化层，供通话前后与设置页使用
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ChatMessage } from './config';
import { summarizeCallForDiary } from './llm';
import type { CallMode, DiaryEntry, MemoryContextStorage } from '@/types/memory';
import { logger } from '@/lib/logger';

const MODE_ICONS: Record<CallMode, string> = {
  autobiography: 'BookOpen',
  diary: 'Feather',
  reminder: 'Bell',
};

const DIARY_LIST_KEY = 'ai_call_diary_list';
const MEMORY_CONTEXT_KEY = 'ai_call_memory_context';
const MAX_RECENT_SUMMARIES = 5;
const LAST_CALL_CONTEXT_MESSAGES = 10;
const MAX_DIARY_FULL_TRANSCRIPT = 30;
const MAX_DIARY_ENTRIES = 100;

function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/x/g, () =>
    ((Math.random() * 16) | 0).toString(16)
  );
}

/** 读取完整日记列表（供日记列表页使用）；旧数据补全 mode/icon */
export async function getDiaryList(): Promise<DiaryEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(DIARY_LIST_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as DiaryEntry[];
    if (!Array.isArray(list)) return [];
    return list.map((e) => ({
      ...e,
      mode: (e.mode ?? 'diary') as CallMode,
      icon: e.icon ?? MODE_ICONS.diary,
    }));
  } catch (e) {
    logger.error('Memory', 'getDiaryList failed', e);
    return [];
  }
}

async function setDiaryList(list: DiaryEntry[]): Promise<void> {
  await AsyncStorage.setItem(DIARY_LIST_KEY, JSON.stringify(list));
  logger.memory('setDiaryList', { count: list.length });
}

async function getMemoryContextRaw(): Promise<MemoryContextStorage | null> {
  try {
    const raw = await AsyncStorage.getItem(MEMORY_CONTEXT_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as MemoryContextStorage;
    return data;
  } catch (e) {
    logger.error('Memory', 'getMemoryContextRaw failed', e);
    return null;
  }
}

async function setMemoryContext(ctx: MemoryContextStorage): Promise<void> {
  await AsyncStorage.setItem(MEMORY_CONTEXT_KEY, JSON.stringify(ctx));
  logger.memory('setMemoryContext', {
    profileLen: ctx.userProfile.length,
    recentCount: ctx.recentSummaries.length,
    lastContextLen: ctx.lastCallContext.length,
  });
}

/**
 * 保存一次通话记录：调用 LLM 生成摘要与标签，写入日记并更新记忆上下文
 */
export async function saveCallRecord(
  transcript: ChatMessage[],
  mode: CallMode = 'diary'
): Promise<DiaryEntry> {
  logger.memory('saveCallRecord start', { turns: transcript.length, mode });

  const icon = MODE_ICONS[mode];

  if (transcript.length === 0) {
    const entry: DiaryEntry = {
      id: uuid(),
      date: Date.now(),
      summary: '（无对话内容）',
      fullTranscript: [],
      mood: 'Neutral',
      tags: [],
      mode,
      icon,
    };
    const list = await getDiaryList();
    list.unshift(entry);
    await setDiaryList(list);
    await updateMemoryContextFromNewSummary(entry.summary, []);
    return entry;
  }

  const { summary, mood, tags } = await summarizeCallForDiary(transcript);
  const entry: DiaryEntry = {
    id: uuid(),
    date: Date.now(),
    summary,
    fullTranscript: transcript,
    mood,
    tags,
    mode,
    icon,
  };

  const list = await getDiaryList();
  list.unshift(entry);
  await setDiaryList(list);

  const lastContext = transcript.slice(-LAST_CALL_CONTEXT_MESSAGES);
  await updateMemoryContextFromNewSummary(summary, lastContext);

  logger.memory('saveCallRecord ok', { id: entry.id, summaryLen: summary.length });
  return entry;
}

async function updateMemoryContextFromNewSummary(
  newSummary: string,
  lastCallContext: ChatMessage[]
): Promise<void> {
  const ctx = await getMemoryContextRaw();
  const recentSummaries = [newSummary, ...(ctx?.recentSummaries ?? [])].slice(
    0,
    MAX_RECENT_SUMMARIES
  );
  await setMemoryContext({
    userProfile: ctx?.userProfile ?? '',
    recentSummaries,
    lastCallContext,
  });
}

/**
 * 获取当前记忆上下文，拼成可供 LLM System Prompt 使用的字符串
 */
export async function getMemoryContext(): Promise<string> {
  logger.memory('getMemoryContext start');

  const ctx = await getMemoryContextRaw();
  const list = await getDiaryList();
  const recentSummaries = ctx?.recentSummaries?.length
    ? ctx.recentSummaries
    : list.slice(0, MAX_RECENT_SUMMARIES).map((e) => e.summary);
  const userProfile = ctx?.userProfile ?? '';
  const lastCallContext = ctx?.lastCallContext ?? [];

  const parts: string[] = [];
  if (userProfile.trim()) {
    parts.push(`【用户画像】\n${userProfile.trim()}`);
  }
  if (recentSummaries.length > 0) {
    parts.push(`【最近几次通话摘要】\n${recentSummaries.map((s, i) => `${i + 1}. ${s}`).join('\n')}`);
  }
  if (lastCallContext.length > 0) {
    parts.push(
      `【上次通话末尾（衔接用）】\n${lastCallContext.map((m) => `${m.role}: ${m.content}`).join('\n')}`
    );
  }

  const out = parts.join('\n\n');
  logger.memory('getMemoryContext ok', { length: out.length });
  return out;
}

/**
 * 更新用户画像（供设置页调用）
 */
export async function updateUserProfile(profile: string): Promise<void> {
  const ctx = await getMemoryContextRaw();
  await setMemoryContext({
    userProfile: profile.trim(),
    recentSummaries: ctx?.recentSummaries ?? [],
    lastCallContext: ctx?.lastCallContext ?? [],
  });
  logger.memory('updateUserProfile', { length: profile.length });
}

/**
 * 裁剪记忆：保留最近 N 条完整对话，更早的只保留摘要等元数据；总条数上限
 */
export async function pruneMemory(): Promise<void> {
  logger.memory('pruneMemory start');

  let list = await getDiaryList();
  if (list.length <= MAX_DIARY_ENTRIES) {
    list = list.map((e, i) =>
      i >= MAX_DIARY_FULL_TRANSCRIPT ? { ...e, fullTranscript: [] } : e
    );
  } else {
    list = list.slice(0, MAX_DIARY_ENTRIES).map((e, i) =>
      i >= MAX_DIARY_FULL_TRANSCRIPT ? { ...e, fullTranscript: [] } : e
    );
  }
  await setDiaryList(list);
  logger.memory('pruneMemory ok', { count: list.length });
}
