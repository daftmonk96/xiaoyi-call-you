/**
 * API 配置与共享类型
 * 请在此处填写 API Key，勿提交到公开仓库
 */

// ========== 请在此处填写你的 API Key（勿提交到公开仓库）==========
export const DEEPSEEK_API_KEY = 'sk-defe174b1d284c76840697362f90afbf';
export const SILICON_API_KEY = 'sk-pfwrxaasxwhbteiaaiabehcutvizpzphouobgnnikutvlbaa';

export const DEEPSEEK_BASE = 'https://api.deepseek.com';
export const SILICON_BASE = 'https://api.siliconflow.cn';

export type ChatMessage = { role: 'user' | 'assistant' | 'system'; content: string };
