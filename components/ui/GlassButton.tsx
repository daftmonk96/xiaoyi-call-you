/**
 * 黑玻璃按钮 - 磨砂玻璃质感，接听/挂断；可通过 styleConfig 覆盖样式（如来电页使用 constants/ui 的 INCOMING_BUTTON_STYLE）
 */
import React from 'react';
import { View, Pressable, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { Phone, PhoneOff } from 'lucide-react-native';

const DEFAULT_SIZE = 80;
const DEFAULT_ICON_SIZE = 32;
const DEFAULT_ANSWER_COLOR = '#34C759';
const DEFAULT_DECLINE_COLOR = '#FF3B30';
const DEFAULT_BLUR = 80;
const DEFAULT_BORDER_WIDTH = 0.5;
const DEFAULT_BORDER_COLOR = 'rgba(255,255,255,0.1)';
const DEFAULT_PRESSED_OPACITY = 0.85;

export type GlassButtonStyleConfig = Partial<{
  size: number;
  iconSize: number;
  answerColor: string;
  declineColor: string;
  blurIntensity: number;
  borderWidth: number;
  borderColor: string;
  pressedOpacity: number;
}>;

type GlassButtonProps = {
  type: 'answer' | 'decline';
  onPress: () => void;
  /** 覆盖默认样式（如来电页传入 INCOMING_BUTTON_STYLE） */
  styleConfig?: GlassButtonStyleConfig;
};

export function GlassButton({ type, onPress, styleConfig }: GlassButtonProps) {
  const size = styleConfig?.size ?? DEFAULT_SIZE;
  const iconSize = styleConfig?.iconSize ?? DEFAULT_ICON_SIZE;
  const answerColor = styleConfig?.answerColor ?? DEFAULT_ANSWER_COLOR;
  const declineColor = styleConfig?.declineColor ?? DEFAULT_DECLINE_COLOR;
  const blurIntensity = styleConfig?.blurIntensity ?? DEFAULT_BLUR;
  const borderWidth = styleConfig?.borderWidth ?? DEFAULT_BORDER_WIDTH;
  const borderColor = styleConfig?.borderColor ?? DEFAULT_BORDER_COLOR;
  const pressedOpacity = styleConfig?.pressedOpacity ?? DEFAULT_PRESSED_OPACITY;

  const isAnswer = type === 'answer';
  const Icon = isAnswer ? Phone : PhoneOff;
  const iconColor = isAnswer ? answerColor : declineColor;

  const wrapperStyle = { width: size, height: size, borderRadius: 999, overflow: 'hidden' as const };
  const blurStyle = { width: size, height: size, borderRadius: 999, justifyContent: 'center' as const, alignItems: 'center' as const };
  const borderStyle = { borderWidth, borderColor };

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [wrapperStyle, pressed && { opacity: pressedOpacity }]}
    >
      {Platform.OS === 'ios' ? (
        <BlurView
          intensity={blurIntensity}
          tint="systemThinMaterialDark"
          style={blurStyle}
        >
          <View style={[blurStyle, borderStyle]}>
            <Icon size={iconSize} color={iconColor} strokeWidth={2} />
          </View>
        </BlurView>
      ) : (
        <View style={[blurStyle, styles.androidBg, borderStyle]}>
          <Icon size={iconSize} color={iconColor} strokeWidth={2} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  androidBg: {
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
});
