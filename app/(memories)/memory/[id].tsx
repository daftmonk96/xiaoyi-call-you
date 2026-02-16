/**
 * 记忆详情 - 完整摘要与对话记录
 */
import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, useWindowDimensions, ImageBackground } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { BlurView } from 'expo-blur';
import { getDiaryList } from '@/services/memoryManager';
import { colors } from '@/constants/colors';
import { BLUR_INTENSITY } from '@/constants/ui';
import type { DiaryEntry } from '@/types/memory';

const BG_IMAGE = require('@/assets/images/backgrounds/memory-detail.jpg');

function formatDateTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const TOP_OFFSET_PCT = 0.08;

export default function MemoryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { height } = useWindowDimensions();
  const [entry, setEntry] = useState<DiaryEntry | null>(null);
  const topPadding = height * TOP_OFFSET_PCT;

  useEffect(() => {
    if (!id) return;
    getDiaryList().then((list) => {
      const found = list.find((e) => e.id === id);
      setEntry(found ?? null);
    });
  }, [id]);

  if (!entry) {
    return (
      <View style={styles.container}>
        <ImageBackground source={BG_IMAGE} style={styles.bgImage} resizeMode="cover">
          <BlurView intensity={BLUR_INTENSITY} tint="dark" style={StyleSheet.absoluteFill} />
        </ImageBackground>
        <Text style={styles.placeholder}>加载中...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ImageBackground source={BG_IMAGE} style={styles.bgImage} resizeMode="cover">
        <BlurView intensity={BLUR_INTENSITY} tint="dark" style={StyleSheet.absoluteFill} />
      </ImageBackground>
      <View style={[styles.header, { paddingTop: 56 + topPadding }]}>
        <Text style={styles.date}>{formatDateTime(entry.date)}</Text>
        <Text style={styles.mood}>{entry.mood}</Text>
        {entry.tags.length > 0 && (
          <Text style={styles.tags}>{entry.tags.join(' · ')}</Text>
        )}
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.sectionTitle}>摘要</Text>
        <Text style={styles.summary}>{entry.summary}</Text>
        {entry.fullTranscript.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>对话记录</Text>
            {entry.fullTranscript.map((msg, i) => (
              <View key={i} style={styles.transcriptRow}>
                <Text style={styles.transcriptRole}>
                  {msg.role === 'user' ? '我' : '小艺'}：
                </Text>
                <Text style={styles.transcriptText}>{msg.content}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  bgImage: {
    ...StyleSheet.absoluteFillObject,
  },
  placeholder: {
    color: colors.textSecondary,
    padding: 24,
  },
  header: {
    paddingBottom: 16,
    paddingHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  date: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '600',
  },
  mood: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: 4,
  },
  tags: {
    color: colors.grayLight,
    fontSize: 13,
    marginTop: 4,
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
  },
  summary: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 24,
  },
  transcriptRow: {
    marginBottom: 12,
  },
  transcriptRole: {
    color: colors.grayLight,
    fontSize: 13,
    marginBottom: 2,
  },
  transcriptText: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
});
