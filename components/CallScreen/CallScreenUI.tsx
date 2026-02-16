/**
 * 通话页 UI V3 - 全双工：对话流、挂断、底部 VoiceVisualizer（无按住说话按钮）
 */

import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  LayoutAnimation,
  Platform,
  UIManager,
  useWindowDimensions,
} from 'react-native';
import { colors } from '@/constants/colors';
import type { ChatMessage } from '@/services/config';
import { VoiceVisualizer } from './VoiceVisualizer';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export interface CallScreenUIProps {
  timerText: string;
  statusLabel: string;
  messages: ChatMessage[];
  errorLog: string;
  isSpeaking: boolean;
  isUserSpeaking: boolean;
  onHangUp?: () => void;
}

function MessageRow({
  item,
  index,
  total,
}: {
  item: ChatMessage;
  index: number;
  total: number;
}) {
  const isUser = item.role === 'user';
  const isLatest = index === total - 1;
  const isAssistant = item.role === 'assistant';

  return (
    <View style={[styles.messageRow, isUser ? styles.messageRowUser : styles.messageRowAI]}>
      <View
        style={[
          styles.bubble,
          isUser ? styles.bubbleUser : styles.bubbleAI,
          !isLatest && styles.bubbleOld,
        ]}
      >
        <Text
          style={[
            styles.bubbleLabel,
            !isLatest && styles.bubbleLabelOld,
          ]}
          numberOfLines={isLatest ? undefined : 3}
        >
          {isUser ? '我' : '小艺'}
        </Text>
        <Text
          style={[
            styles.bubbleText,
            !isLatest && styles.bubbleTextOld,
          ]}
          numberOfLines={isLatest ? undefined : 5}
        >
          {item.content}
        </Text>
      </View>
    </View>
  );
}

export function CallScreenUI({
  timerText,
  statusLabel,
  messages,
  errorLog,
  isSpeaking,
  isUserSpeaking,
  onHangUp,
}: CallScreenUIProps) {
  const { height } = useWindowDimensions();
  const flatListRef = useRef<FlatList>(null);
  const listLengthRef = useRef(0);

  const topOffset = height * 0.08;
  const bottomOffset = height * 0.1;

  useEffect(() => {
    if (messages.length > listLengthRef.current) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      listLengthRef.current = messages.length;
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } else {
      listLengthRef.current = messages.length;
    }
  }, [messages.length]);

  const renderItem = ({ item, index }: { item: ChatMessage; index: number }) => (
    <MessageRow item={item} index={index} total={messages.length} />
  );

  return (
    <View style={[styles.container, { paddingTop: 50 + topOffset, paddingBottom: 80 + bottomOffset }]}>
      <View style={styles.header}>
        <Text style={styles.timer}>{timerText}</Text>
        {statusLabel !== '' && <Text style={styles.statusText}>{statusLabel}</Text>}
        {onHangUp != null && (
          <Pressable style={({ pressed }) => [styles.hangUpBtn, pressed && styles.hangUpBtnPressed]} onPress={onHangUp}>
            <Text style={styles.hangUpBtnText}>挂断</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(_, i) => String(i)}
        renderItem={renderItem}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
      />

      {errorLog !== '' && <Text style={styles.error}>{errorLog}</Text>}

      <VoiceVisualizer isUserSpeaking={isUserSpeaking} isAISpeaking={isSpeaking} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  timer: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '300',
  },
  statusText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  hangUpBtn: {
    marginLeft: 'auto',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: colors.red,
  },
  hangUpBtnPressed: {
    opacity: 0.85,
  },
  hangUpBtnText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingVertical: 8,
    paddingBottom: 24,
  },
  messageRow: {
    marginBottom: 12,
  },
  messageRowUser: {
    alignItems: 'flex-end',
  },
  messageRowAI: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '88%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  bubbleUser: {
    backgroundColor: 'rgba(67,160,71,0.35)',
    borderBottomRightRadius: 4,
  },
  bubbleAI: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderBottomLeftRadius: 4,
  },
  bubbleOld: {
    opacity: 0.5,
  },
  bubbleLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    marginBottom: 4,
  },
  bubbleLabelOld: {
    fontSize: 11,
  },
  bubbleText: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
  bubbleTextOld: {
    fontSize: 13,
    lineHeight: 20,
  },
  error: {
    color: colors.red,
    fontSize: 12,
    marginTop: 4,
  },
});
