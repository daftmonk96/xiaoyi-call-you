/**
 * 拨打 Tab - 模式选择：自传 / 日记 / 提醒
 */
import { View, Text, StyleSheet, ScrollView, Pressable, useWindowDimensions, ImageBackground } from 'react-native';
import { router } from 'expo-router';
import { BlurView } from 'expo-blur';
import { BookOpen, Feather, Bell, Phone } from 'lucide-react-native';
import { colors } from '@/constants/colors';
import {
  BLUR_INTENSITY,
  DIAL_HOME_HEADING,
  DIAL_HOME_MODE_LABELS,
  DIAL_HOME_TOP_OFFSET_PCT,
  DIAL_HOME_CONTENT_PADDING_TOP_EXTRA,
  DIAL_HOME_CONTENT_PADDING_HORIZONTAL,
  DIAL_HOME_CONTENT_PADDING_BOTTOM,
  DIAL_HOME_HEADING_MARGIN_BOTTOM,
  DIAL_HOME_CARD_MARGIN_BOTTOM,
} from '@/constants/ui';
import type { CallMode } from '@/types/memory';

const BG_IMAGE = require('@/assets/images/backgrounds/dial-home.jpg');

const MODE_ICONS: Record<CallMode, typeof BookOpen> = {
  autobiography: BookOpen,
  diary: Feather,
  reminder: Bell,
};
const MODE_ORDER: CallMode[] = ['autobiography', 'diary', 'reminder'];

function ModeCard({
  mode,
  title,
  subtitle,
  Icon,
}: {
  mode: CallMode;
  title: string;
  subtitle: string;
  Icon: typeof BookOpen;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      onPress={() => router.push({ pathname: '/incoming', params: { mode } })}
    >
      <View style={styles.cardInner}>
        <View style={styles.iconWrap}>
          <Icon size={28} color={colors.text} strokeWidth={1.8} />
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.cardSubtitle}>{subtitle}</Text>
        </View>
        <Phone size={22} color={colors.grayLight} strokeWidth={2} />
      </View>
    </Pressable>
  );
}

export default function DialHomeScreen() {
  const { height } = useWindowDimensions();
  const topPadding = height * DIAL_HOME_TOP_OFFSET_PCT;

  return (
    <View style={styles.container}>
      <ImageBackground source={BG_IMAGE} style={styles.bgImage} resizeMode="cover">
        <BlurView intensity={BLUR_INTENSITY} tint="dark" style={StyleSheet.absoluteFill} />
      </ImageBackground>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: DIAL_HOME_CONTENT_PADDING_TOP_EXTRA + topPadding,
            paddingHorizontal: DIAL_HOME_CONTENT_PADDING_HORIZONTAL,
            paddingBottom: DIAL_HOME_CONTENT_PADDING_BOTTOM,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.heading}>{DIAL_HOME_HEADING}</Text>
        {MODE_ORDER.map((mode) => (
          <ModeCard
            key={mode}
            mode={mode}
            title={DIAL_HOME_MODE_LABELS[mode].title}
            subtitle={DIAL_HOME_MODE_LABELS[mode].subtitle}
            Icon={MODE_ICONS[mode]}
          />
        ))}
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
  scroll: {
    flex: 1,
  },
  scrollContent: {},
  heading: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '600',
    marginBottom: DIAL_HOME_HEADING_MARGIN_BOTTOM,
  },
  card: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: DIAL_HOME_CARD_MARGIN_BOTTOM,
    backgroundColor: 'rgba(28,28,30,0.8)',
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  cardPressed: {
    opacity: 0.9,
  },
  cardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 20,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  textWrap: {
    flex: 1,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '600',
  },
  cardSubtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: 4,
  },
});
