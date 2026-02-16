/**
 * UI 设计 token：间距、圆角、字号等
 * 后续强化 UI 时可直接改这里或按页面覆盖
 */
import { colors } from './colors';

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 9999,
} as const;

export const typography = {
  timer: { fontSize: 32, fontWeight: '300' as const },
  status: { fontSize: 16 },
  bubble: { fontSize: 14 },
  error: { fontSize: 12 },
  button: { fontSize: 16 },
} as const;

export const theme = {
  colors,
  spacing,
  radii,
  typography,
} as const;
