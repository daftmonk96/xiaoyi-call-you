/**
 * 记忆列表 - Filter Tabs + MemoryCard 列表
 */
import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, useWindowDimensions, ImageBackground } from 'react-native';
import { router } from 'expo-router';
import { BlurView } from 'expo-blur';
import { getDiaryList } from '@/services/memoryManager';
import { MemoryCard } from '@/components/MemoryCard';
import { colors } from '@/constants/colors';
import type { CallMode } from '@/types/memory';
import type { DiaryEntry } from '@/types/memory';
import { BLUR_INTENSITY } from '@/constants/ui';

const BG_IMAGE = require('@/assets/images/backgrounds/memories.jpg');

const TABS: { key: 'all' | CallMode; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'autobiography', label: '自传' },
  { key: 'diary', label: '日记' },
  { key: 'reminder', label: '提醒' },
];

const TOP_OFFSET_PCT = 0.08;

export default function MemoriesScreen() {
  const { height } = useWindowDimensions();
  const [list, setList] = useState<DiaryEntry[]>([]);
  const [filter, setFilter] = useState<'all' | CallMode>('all');
  const topPadding = height * TOP_OFFSET_PCT;

  useEffect(() => {
    let cancelled = false;
    getDiaryList().then((data) => {
      if (!cancelled) setList(data);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered =
    filter === 'all' ? list : list.filter((e) => e.mode === filter);

  return (
    <View style={styles.container}>
      <ImageBackground source={BG_IMAGE} style={styles.bgImage} resizeMode="cover">
        <BlurView intensity={BLUR_INTENSITY} tint="dark" style={StyleSheet.absoluteFill} />
      </ImageBackground>
      <View style={[styles.header, { paddingTop: 56 + topPadding }]}>
        <Text style={styles.headerTitle}>记忆列表</Text>
      </View>

      <View style={styles.tabs}>
        {TABS.map((tab) => (
          <Pressable
            key={tab.key}
            style={[styles.tab, filter === tab.key && styles.tabActive]}
            onPress={() => setFilter(tab.key)}
          >
            <Text style={[styles.tabText, filter === tab.key && styles.tabTextActive]}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MemoryCard
            entry={item}
            onPress={() => router.push(`/memory/${item.id}`)}
          />
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>暂无记忆</Text>
          </View>
        }
      />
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
  header: {
    paddingBottom: 16,
    paddingHorizontal: 20,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '600',
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    marginBottom: 8,
    gap: 4,
  },
  tab: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  tabActive: {
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  tabText: {
    color: colors.textSecondary,
    fontSize: 15,
  },
  tabTextActive: {
    color: colors.text,
    fontWeight: '600',
  },
  listContent: {
    paddingBottom: 32,
  },
  empty: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 16,
  },
});
