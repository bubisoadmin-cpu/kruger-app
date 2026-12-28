// The frame every screen shares: a full-screen scene, a big title in its sky,
// and glass content that scrolls up over it.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';

import { Scenes, type SceneName } from '@/constants/art';
import { Colors, Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';

type Props = {
  scene: SceneName;
  title: string;
  intro: string;
  // Sits next to the title on computers and between the title and the tiles on phones.
  figure?: ReactNode;
  action?: ReactNode;
  corner?: ReactNode;
  children: ReactNode;
};

export function Scene({ scene, title, intro, figure, action, corner, children }: Props) {
  const { height, insets, wide, gutter, barSpace } = useLayout();
  const reducedMotion = useReducedMotion();
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.y);
  });

  // The scenery moves slower than the glass, and grows a little when you pull down.
  const backdrop = useAnimatedStyle(() => {
    if (reducedMotion) return {};
    return {
      transform: [
        { translateY: interpolate(scroll.get(), [0, 900], [0, -70], Extrapolation.CLAMP) },
        { scale: interpolate(scroll.get(), [-200, 0], [1.18, 1], Extrapolation.CLAMP) },
      ],
    };
  });
  const dim = useAnimatedStyle(() => ({
    opacity: interpolate(scroll.get(), [0, height * 0.6], [0, 0.45], Extrapolation.CLAMP),
  }));

  return (
    <View style={styles.screen}>
      <Animated.View style={[styles.backdrop, backdrop]}>
        <Image
          source={Scenes[scene]}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={250}
        />
      </Animated.View>
      <LinearGradient
        colors={['rgba(21,16,28,0.5)', 'rgba(21,16,28,0.12)', 'rgba(21,16,28,0)', 'rgba(21,16,28,0.5)']}
        locations={[0, 0.3, 0.5, 1]}
        style={[StyleSheet.absoluteFill, styles.untouchable]}
      />
      {wide ? (
        // On computers the words sit on the left, so that side gets some extra shade.
        <LinearGradient
          colors={['rgba(40,14,20,0.42)', 'rgba(40,14,20,0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.46, y: 0 }}
          style={[StyleSheet.absoluteFill, styles.untouchable]}
        />
      ) : null}
      <Animated.View style={[StyleSheet.absoluteFill, styles.untouchable, styles.dim, dim]} />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + (wide ? 120 : Spacing.md),
          paddingBottom: barSpace + Spacing.xl,
          paddingHorizontal: gutter,
        }}>
        <View style={styles.content}>
          {!wide && corner ? <View style={styles.corner}>{corner}</View> : null}
          <View
            style={[
              wide ? styles.heroWide : styles.hero,
              { minHeight: height * (wide ? 0.56 : 0.6) - insets.top },
            ]}>
            <View style={wide ? styles.words : null}>
              <Text accessibilityRole="header" style={[styles.title, wide && styles.titleWide]}>
                {title}
              </Text>
              <Text style={[styles.intro, wide && styles.introWide]}>{intro}</Text>
              {action ? <View style={styles.action}>{action}</View> : null}
            </View>
            {figure ? <View style={wide ? null : styles.figure}>{figure}</View> : null}
          </View>
          {children}
        </View>
      </Animated.ScrollView>
    </View>
  );
}

const shade = { textShadowColor: 'rgba(21,10,24,0.45)', textShadowRadius: 18 };

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.night, overflow: 'hidden' },
  // Taller than the screen, so there is spare picture for the slow scroll.
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: -70 },
  untouchable: { pointerEvents: 'none' },
  dim: { backgroundColor: Colors.night },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  corner: { flexDirection: 'row', marginBottom: Spacing.md },
  // Above the glass, so a figure can stand on its top edge.
  hero: { zIndex: 1, pointerEvents: 'box-none' },
  heroWide: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  words: { flex: 1, maxWidth: 560, alignSelf: 'center', paddingBottom: Spacing.xl },
  title: {
    fontFamily: Fonts.display,
    fontSize: 50,
    lineHeight: 52,
    letterSpacing: -1.6,
    color: Colors.text,
    ...shade,
  },
  titleWide: { fontSize: 88, lineHeight: 88, letterSpacing: -3.2 },
  intro: {
    marginTop: Spacing.sm,
    maxWidth: 480,
    fontFamily: Fonts.medium,
    fontSize: 18,
    lineHeight: 26,
    color: Colors.text,
    ...shade,
  },
  introWide: { marginTop: Spacing.md, fontSize: 22, lineHeight: 32 },
  action: { marginTop: Spacing.lg, flexDirection: 'row' },
  figure: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', pointerEvents: 'box-none' },
});
