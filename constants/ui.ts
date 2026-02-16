/**
 * 界面可调参数（背景高斯模糊、来电页布局等）
 * 修改这里的数值即可生效，无需改各页面代码。
 */

import type { CallMode } from '@/types/memory';

/** 背景图高斯模糊强度（0–100）。越小越清晰，越大越模糊。 */
export const BLUR_INTENSITY = 13;

// ---------- 选择功能界面（Dial Home）布局 ----------
/** 顶部留白相对屏高的比例（0 = 无，0.08 = 8%） */
export const DIAL_HOME_TOP_OFFSET_PCT = 0.3;
/** 内容区顶部额外 padding（px），在 TOP_OFFSET 基础上加算 */
export const DIAL_HOME_CONTENT_PADDING_TOP_EXTRA = 24;
/** 内容区左右 padding（px） */
export const DIAL_HOME_CONTENT_PADDING_HORIZONTAL = 24;
/** 内容区底部 padding（px） */
export const DIAL_HOME_CONTENT_PADDING_BOTTOM = 32;
/** 标题与下方卡片之间的间距（px） */
export const DIAL_HOME_HEADING_MARGIN_BOTTOM = 24;
/** 卡片与卡片之间的间距（px） */
export const DIAL_HOME_CARD_MARGIN_BOTTOM = 16;

// ---------- 选择功能界面（Dial Home）文案 ----------
/** 页面主标题 */
export const DIAL_HOME_HEADING = '你想要小艺来电聊点啥？';
/** 各模式的展示文案（title + subtitle） */
export const DIAL_HOME_MODE_LABELS: Record<
  CallMode,
  { title: string; subtitle: string }
> = {
  autobiography: { title: '自传访谈', subtitle: '记录你“非凡”的一生' },
  diary: { title: '日记', subtitle: '聊聊今天的新鲜事' },
  reminder: { title: '提醒', subtitle: '用药与健康提醒' },
};

// ---------- 来电页（Incoming）布局 ----------
/** 整页顶部留白相对屏高的比例（0 = 无，0.08 = 8%） */
export const INCOMING_TOP_OFFSET_PCT = 0.08;
/** 头像区域顶部 padding 相对屏高的比例（如 0.15 = 15%；调小可让头像整体上移） */
export const INCOMING_AVATAR_TOP_PCT = 0.15;
/** 「名字/话题」区域相对下方的上移量（屏高比例，正值=上移，如 0.2 = 上移 20%） */
export const INCOMING_TEXT_UP_PCT = 0.2;
/** 接听/挂断按钮区域上移量（屏高比例，正值=上移，负值=下移，如 -0.1 = 下移 10%） */
export const INCOMING_BUTTONS_UP_PCT = 0;
/** 来电页底部 Tab 栏高度（px），用于计算底部安全区。 */
export const INCOMING_TAB_BAR_HEIGHT = 56;
/** 底部按钮区左右 padding（px） */
export const INCOMING_BUTTONS_PADDING_HORIZONTAL = 40;
/** 底部两个按钮之间的间距（px） */
export const INCOMING_BUTTONS_GAP = 80;

// ---------- 来电页（Incoming）文案 ----------
/** 来电页主标题（如「小艺来电」） */
export const INCOMING_NAME = '小艺来电';
/** 来电页副标题/话题（如「聊聊新鲜事」） */
export const INCOMING_TOPIC = '聊聊新鲜事';

// ---------- 来电页 接听/挂断按钮 UI ----------
/** 接听/挂断按钮的尺寸与样式，传入 GlassButton 的 styleConfig 即可生效 */
export const INCOMING_BUTTON_STYLE = {
  /** 按钮直径（px） */
  size: 80,
  /** 图标尺寸（px） */
  iconSize: 32,
  /** 接听按钮图标颜色 */
  answerColor: '#34C759',
  /** 挂断按钮图标颜色 */
  declineColor: '#FF3B30',
  /** 磨砂强度（仅 iOS BlurView，0–100） */
  blurIntensity: 80,
  /** 边框宽度（px） */
  borderWidth: 0.5,
  /** 边框颜色 */
  borderColor: 'rgba(255,255,255,0.1)',
  /** 按下时透明度（0–1） */
  pressedOpacity: 0.85,
} as const;

/**
 * 通话中 TTS 播放默认音量（0–1）。1.0 为系统允许的最大值；若仍觉得小，请调高设备媒体音量。
 */
export const TTS_VOLUME = 1.0;
