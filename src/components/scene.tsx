// The frame every screen shares: a full-screen photo, a big title,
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
  type AnimatedRef,
} from 'react-native-reanimated';

import { Scenes, type SceneName } from '@/constants/photos';
import { SideBySide } from '@/components/buttons';
import { Colors, Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';

type Props = {
  scene: SceneName;
  title: string;
  intro: string;
  // On phones the title sits low, clear of the animal's face. Some photos need it at the top.
  titleOnTop?: boolean;
  // A small photo header, for screens where the content matters most.
  short?: boolean;
  // No room for the photo at all: straight to the content.
  tiny?: boolean;
  action?: ReactNode;
  corner?: ReactNode;
  top?: ReactNode; // above the title
  scroller?: AnimatedRef<Animated.ScrollView>;
  children: ReactNode;
};

export function Scene({ scene, title, intro, titleOnTop, short, tiny, action, corner, top, scroller, children }: Props) {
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
      <View style={styles.frame}>
        <Animated.View style={[styles.backdrop, backdrop]}>
        <Image
          source={wide ? Scenes[scene].wide : Scenes[scene].tall}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          priority="high"
          transition={120}
        />
        </Animated.View>
      </View>
      <LinearGradient
        colors={
          wide
            ? ['rgba(34,18,24,0.25)', 'rgba(34,18,24,0)', 'rgba(34,18,24,0.1)', 'rgba(34,18,24,0.7)']
            : titleOnTop
            ? ['rgba(34,18,24,0.72)', 'rgba(34,18,24,0.4)', 'rgba(34,18,24,0)', 'rgba(34,18,24,0.6)']
            : ['rgba(34,18,24,0.3)', 'rgba(34,18,24,0)', 'rgba(34,18,24,0.5)', 'rgba(34,18,24,0.82)']
        }
        locations={titleOnTop && !wide ? [0, 0.3, 0.5, 1] : [0, 0.24, 0.64, 1]}
        style={[StyleSheet.absoluteFill, styles.untouchable]}
      />
      {wide ? (
        // On computers the words sit on the left, so that side gets some extra shade.
        <LinearGradient
          colors={['rgba(34,18,24,0.72)', 'rgba(34,18,24,0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.55, y: 0 }}
          style={[StyleSheet.absoluteFill, styles.untouchable]}
        />
      ) : null}
      {tiny ? <View style={[StyleSheet.absoluteFill, styles.untouchable, styles.shaded]} /> : null}
      <Animated.View style={[StyleSheet.absoluteFill, styles.untouchable, styles.dim, dim]} />

      <Animated.ScrollView
        ref={scroller}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + (wide ? 120 : Spacing.md),
          paddingBottom: barSpace + Spacing.xl,
          paddingHorizontal: gutter,
        }}>
        <View style={styles.content}>
          {corner ? <View style={styles.corner}>{corner}</View> : null}
          {top}
          <View
            style={[
              wide ? styles.heroWide : styles.hero,
              !wide && !titleOnTop && styles.heroLow,
              !tiny && { minHeight: height * (short ? (wide ? 0.4 : 0.36) : wide ? 0.62 : titleOnTop ? 0.78 : 0.7) - insets.top },
            ]}>
            <View style={wide ? styles.words : null}>
              <Text accessibilityRole="header" style={[styles.title, wide && styles.titleWide]}>
                {title}
              </Text>
              <Text style={[styles.intro, wide && styles.introWide]}>{intro}</Text>
              {action ? <View style={styles.action}>{wide ? action : <SideBySide>{action}</SideBySide>}</View> : null}
            </View>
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
  // Its own frame, so that a browser jumping to a text box can't slide the photo away.
  frame: { ...StyleSheet.flatten(StyleSheet.absoluteFill), overflow: 'hidden', pointerEvents: 'none' },
  // Taller than the screen, so there is spare picture for the slow scroll.
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: -70 },
  untouchable: { pointerEvents: 'none' },
  // The content starts right at the top, so the photo steps back a little.
  shaded: { backgroundColor: 'rgba(52,24,30,0.42)' },
  dim: { backgroundColor: Colors.night },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  corner: { flexDirection: 'row', marginBottom: Spacing.md },
  hero: { paddingBottom: Spacing.lg },
  heroLow: { justifyContent: 'flex-end' },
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
  introWide: { marginTop: Spacing.md, maxWidth: 400, fontSize: 22, lineHeight: 32 },
  action: { marginTop: Spacing.lg, flexDirection: 'row' },
});
