/**
 * 统一日志：带标签，便于在 Metro/控制台按 [Tag] 筛选定位问题
 */

const PREFIX = '[AI-Call]';

function format(tag: string, msg: string, extra?: unknown): string {
  const time = new Date().toISOString().slice(11, 23);
  if (extra !== undefined) return `${PREFIX} ${time} [${tag}] ${msg} ${JSON.stringify(extra)}`;
  return `${PREFIX} ${time} [${tag}] ${msg}`;
}

export const logger = {
  asr: (msg: string, extra?: unknown) => console.log(format('ASR', msg, extra)),
  llm: (msg: string, extra?: unknown) => console.log(format('LLM', msg, extra)),
  tts: (msg: string, extra?: unknown) => console.log(format('TTS', msg, extra)),
  audio: (msg: string, extra?: unknown) => console.log(format('Audio', msg, extra)),
  callFlow: (msg: string, extra?: unknown) => console.log(format('CallFlow', msg, extra)),
  session: (msg: string, extra?: unknown) => console.log(format('Session', msg, extra)),
  memory: (msg: string, extra?: unknown) => console.log(format('Memory', msg, extra)),
  error: (tag: string, msg: string, err: unknown) =>
    console.warn(format(tag, msg, { error: String(err), stack: err instanceof Error ? err.stack : undefined })),
};
