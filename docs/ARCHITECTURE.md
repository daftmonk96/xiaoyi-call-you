# AI 电话助手 - 整体架构

## V1.0 记忆层（新增）

- **types/memory.ts**：`DiaryEntry`、`MemoryContextStorage` 等类型。
- **services/memoryManager.ts**：  
  - `saveCallRecord(transcript)`：调用 LLM 生成摘要/情绪/标签，写入日记并更新 `recentSummaries`、`lastCallContext`。  
  - `getMemoryContext()`：返回拼好的「用户画像 + 最近摘要 + 上次末尾」文本，供 System Prompt 使用。  
  - `pruneMemory()`：保留最近若干条完整对话，更早的只保留元数据，控制总条数。  
  - `getDiaryList()`、`updateUserProfile(profile)`。
- **services/llm.ts**：新增 `summarizeCallForDiary(transcript)`，返回 `{ summary, mood, tags }`。
- 每次通话前在 **useCallFlow** 中调用 `getMemoryContext()`，与 `BASE_PERSONA` 拼成 System Prompt。

---

## 三层结构

| 层级 | 职责 | 主要位置 |
|------|------|----------|
| **UI 层** | 纯展示与用户输入，无业务逻辑 | `components/`、`constants/colors.ts`、`constants/theme.ts` |
| **逻辑层** | ASR/LLM/TTS、音频、会话状态与流水线 | `services/`、`lib/audio.ts`、`hooks/` |
| **拼装层** | 把 UI 与逻辑接到一起 | `app/*.tsx`（如 `call.tsx`） |

---

## 目录与模块

```
app/                    # 路由与拼装
  _layout.tsx
  index.tsx
  incoming.tsx
  call.tsx              # 仅组合 useAudioSession + useCallFlow + CallScreenUI

components/             # UI 层 - 纯组件
  CallScreen/
    CallScreenUI.tsx    # 通话页展示与按钮回调
    index.ts

hooks/                  # 逻辑层 - 交互与状态
  useAudioSession.ts    # 麦克风权限 + 音频模式
  useCallFlow.ts        # 状态、录音、ASR→LLM→TTS 流水线、多轮 Idle

lib/                    # 逻辑层 - 与框架无关的纯逻辑
  audio.ts              # 录音、base64 播放、权限与模式

services/               # 逻辑层 - 外部 API 与记忆
  config.ts             # API Key、Base URL、ChatMessage 类型
  asr.ts                # 语音转文字（硅基流动）
  llm.ts                # 对话（DeepSeek）+ summarizeCallForDiary
  tts.ts                # 文字转语音（硅基流动）
  memoryManager.ts      # 日记存储、getMemoryContext、pruneMemory、updateUserProfile
  api.ts                # 统一导出，兼容旧引用
types/
  memory.ts             # DiaryEntry、MemoryContextStorage

constants/
  colors.ts             # 颜色
  theme.ts              # 间距、圆角、字号等设计 token（便于后续 UI 强化）
```

---

## 数据流（通话页）

1. **拼装** `app/call.tsx`：挂载 `useAudioSession(setErrorLog)`、`useCallFlow()`，把 `flow.*` 传给 `<CallScreenUI />`。
2. **交互逻辑** `useCallFlow`：维护 status / timer / 气泡文案 / errorLog；`startRecording` → 录音，`stopRecording` → 拿 URI → `runPipeline(uri)`。
3. **流水线** `runPipeline`：ASR(uri) → LLM(messages) → TTS(reply) → `playBase64Async(base64, onEnd)`；`onEnd` 时 `setStatus('Idle')`，支持多轮。
4. **音频** `lib/audio.ts`：录音创建/停止、base64 写文件并播放、播放结束回调（含 60s 兜底），以及权限与 `setAudioModeAsync`。
5. **UI** `CallScreenUI`：只根据 props 渲染计时、状态、气泡、错误、按住说话按钮；`onPressIn/Out` 调用 `flow.startRecording/stopRecording`。

---

## 扩展建议

- **换 ASR/LLM/TTS**：只改 `services/asr.ts`、`llm.ts`、`tts.ts`（或加新实现再在 config 里切换）。
- **强化 UI**：改 `components/CallScreen/CallScreenUI.tsx` 和 `constants/theme.ts`、`colors.ts`，拼装层无需动。
- **全双工/自动轮询**：在 `useCallFlow` 里加“听 VAD + 打断”或“播放结束自动开始下一轮录音”等逻辑，UI 仍只收 props。
