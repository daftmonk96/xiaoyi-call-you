/**
 * 水晶球头像 - 模拟漂浮的 3D 玻璃球，带光泽与阴影
 */
import React from 'react';
import { View, Image, StyleSheet, ImageSourcePropType, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const ORB_SIZE = 210;
const IMAGE_SIZE = 180;

// 默认占位图：1x1 灰色像素，避免无图时构建报错
const DEFAULT_SOURCE = {
  uri: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBEQACEQADAP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAT8Q0A//2Q==',
};

type GlassOrbAvatarProps = {
  /** 头像图片，不传则使用默认占位 */
  source?: ImageSourcePropType;
};

export function GlassOrbAvatar({ source = DEFAULT_SOURCE }: GlassOrbAvatarProps) {
  return (
    <View style={styles.orb}>
      <View style={styles.orbInner}>
        <View style={styles.imageWrap}>
          <Image
            source={typeof source === 'number' ? source : (source ?? DEFAULT_SOURCE)}
            style={styles.image}
            resizeMode="contain"
          />
        </View>
        <LinearGradient
          colors={[
            'rgba(255,255,255,0.4)',
            'transparent',
            'transparent',
            'rgba(0,0,0,0.3)',
          ]}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          pointerEvents="none"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  orb: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    borderRadius: 999,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
      },
      android: {
        elevation: 12,
      },
    }),
  },
  orbInner: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageWrap: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    borderRadius: 999,
    overflow: 'hidden',
  },
  image: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    borderRadius: 999,
  },
});
