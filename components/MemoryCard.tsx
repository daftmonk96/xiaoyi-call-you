/**
 * 记忆列表项 - 深色卡片 + 模式图标 + 日期/摘要
 */
import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { BookOpen, Feather, Bell } from 'lucide-react-native';
import { colors } from '@/constants/colors';
import type { DiaryEntry } from '@/types/memory';

const ICON_MAP = { BookOpen, Feather, Bell } as const;

function formatDate(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  return `${y}年${m}月${day}日`;
}

export interface MemoryCardProps {
  entry: DiaryEntry;
  onPress: () => void;
}

export function MemoryCard({ entry, onPress }: MemoryCardProps) {
  const Icon = ICON_MAP[entry.icon as keyof typeof ICON_MAP] ?? Feather;

  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && styles.cardPressed]} onPress={onPress}>
      <View style={styles.iconWrap}>
        <Icon size={22} color={colors.text} strokeWidth={1.8} />
      </View>
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {formatDate(entry.date)}
        </Text>
        <Text style={styles.summary} numberOfLines={2}>
          {entry.summary}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1c1c1e',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 12,
    marginHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  cardPressed: {
    opacity: 0.9,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  summary: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
});
