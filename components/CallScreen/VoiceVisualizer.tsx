/**
 * 底部语音波形 - 用户说话时红/绿跳动，AI 说话时蓝色，静默时微弱呼吸
 */

import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { colors } from '@/constants/colors';

const BAR_COUNT = 7;
const MIN_HEIGHT = 4;
const IDLE_MAX = 12;
const AI_MAX = 28;
const USER_MAX = 40;

export function VoiceVisualizer({
  isUserSpeaking,
  isAISpeaking,
}: {
  isUserSpeaking: boolean;
  isAISpeaking: boolean;
}) {
  const [heights, setHeights] = useState<number[]>(() =>
    Array.from({ length: BAR_COUNT }, () => MIN_HEIGHT)
  );

  useEffect(() => {
    const interval = setInterval(() => {
      const max = isUserSpeaking ? USER_MAX : isAISpeaking ? AI_MAX : IDLE_MAX;
      const min = isUserSpeaking || isAISpeaking ? MIN_HEIGHT + 8 : MIN_HEIGHT;
      setHeights(
        Array.from({ length: BAR_COUNT }, () =>
          Math.round(min + Math.random() * (max - min))
        )
      );
    }, 100);
    return () => clearInterval(interval);
  }, [isUserSpeaking, isAISpeaking]);

  const barColor = isUserSpeaking
    ? (i: number) => (i % 2 === 0 ? colors.red : colors.green)
    : isAISpeaking
      ? '#2196F3'
      : colors.grayLight;

  return (
    <View style={styles.container}>
      {heights.map((h, i) => (
        <View
          key={i}
          style={[
            styles.bar,
            {
              height: h,
              backgroundColor: typeof barColor === 'string' ? barColor : barColor(i),
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 48,
    marginTop: 16,
  },
  bar: {
    width: 5,
    borderRadius: 3,
    opacity: 0.9,
  },
});
