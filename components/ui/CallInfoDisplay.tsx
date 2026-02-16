/**
 * 来电动态文字区：名字 + 话题
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type CallInfoDisplayProps = {
  name: string;
  topic: string;
};

export function CallInfoDisplay({ name, topic }: CallInfoDisplayProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.topic}>{topic}</Text>
      <Text style={styles.name}>{name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  topic: {
    fontSize: 18,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 8,
  },
  name: {
    fontSize: 32,
    fontWeight: '600',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
});
