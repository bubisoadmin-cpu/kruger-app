// The frame the main screens share: a photo that melts into the ground, a title on it, and flat
// content below. The photo scrolls away with the page, so what you read is never on top of a picture.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { startTransition, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, Extrapolation, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, type AnimatedRef } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { MyButtons } from '@/components/avatar';
import { SideBySide } from '@/components/buttons';
import { TopBar, useTop } from '@/components/top-bar';
import { Scenes, type SceneName } from '@/constants/photos';
import { Colors, Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';

type Props = {
  scene: SceneName;
  title: string;
  intro?: string;
  // Less photo, for screens where the content matters most.
  tiny?: boolean;
  action?: ReactNode;
  top?: ReactNode; // between the title and the content, like a switch
  scroller?: AnimatedRef<Animated.ScrollView>;
  onEnd?: () => void; // you are nearly at the bottom: put more there
  children: ReactNode;
};

// The same shade at the top of every photo, and the ground colour at the bottom.
export const MELT = ['rgba(30,22,25,0.5)', 'rgba(30,22,25,0.05)', 'rgba(30,22,25,0.55)', Colors.ground] as const;

export function Scene({ scene, title, intro, tiny, action, top, scroller, onEnd, children }: Props) {
  const { height, insets, wide, gutter, barSpace } = useLayout();
  const reducedMotion = useReducedMotion();
  const scroll = useSharedValue(0);
  const asked = useSharedValue(0);
  // In small steps, so the page keeps moving while more is added.
  const more = () => onEnd && startTransition(onEnd);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.y);
    if (!onEnd || event.contentSize.height === asked.get()) return;
    if (event.contentSize.height - event.contentOffset.y - event.layoutMeasurement.height > 2400) return;
    // Once for each length of the page.
    asked.set(event.contentSize.height);
    scheduleOnRN(more);
  });
  const bar = wide ? 72 : insets.top;
  const under = useTop(wide ? 72 : 0); // below the back button
  const tall = bar + (tiny ? (wide ? 190 : 172) : Math.min(wide ? 380 : 330, height * 0.42));

  // Moves up a little slower than the page, and grows when you pull down.
  const backdrop = useAnimatedStyle(() => {
    const y = scroll.get();
    if (reducedMotion) return { transform: [{ translateY: -y }] };
    return { transform: [{ translateY: interpolate(y, [0, 600], [0, -420], Extrapolation.CLAMP) }, { scale: interpolate(y, [-200, 0], [1.3, 1], Extrapolation.CLAMP) }] };
  });

  return (
    <View style={styles.screen}>
      <Animated.View style={[styles.backdrop, { height: tall }, backdrop]}>
        <Image source={wide ? Scenes[scene].wide : Scenes[scene].tall} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={wide ? 'center' : FOCUS[scene]} priority="high" transition={120} />
        <LinearGradient colors={MELT} locations={[0, 0.3, 0.7, 1]} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <TopBar scroll={scroll} bar={wide ? 72 : 0} most={MaxContentWidth} right={wide ? null : <MyButtons />} />
      <Animated.ScrollView
        ref={scroller}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: barSpace + Spacing.xl, paddingHorizontal: gutter }}>
        <View style={styles.content}>
          <View style={[styles.hero, { minHeight: tall - 8, paddingTop: under }]}>
            <View>
              <Text accessibilityRole="header" style={[styles.title, wide && styles.titleWide]}>
                {title}
              </Text>
              {intro ? <Text style={[styles.intro, wide && styles.introWide]}>{intro}</Text> : null}
            </View>
          </View>
          {top}
          {action ? <View style={styles.action}>{wide ? action : <SideBySide>{action}</SideBySide>}</View> : null}
          {children}
        </View>
      </Animated.ScrollView>
    </View>
  );
}

// Which part of the tall photos to keep when only a strip shows.
const FOCUS: Record<SceneName, { top: `${number}%`; left: `${number}%` }> = {
  sightings: { top: '30%', left: '50%' },
  plan: { top: '78%', left: '50%' },
  create: { top: '45%', left: '50%' },
  birds: { top: '35%', left: '50%' },
  memories: { top: '45%', left: '50%' },
  map: { top: '50%', left: '50%' },
};

const shade = { textShadowColor: 'rgba(20,12,14,0.6)', textShadowRadius: 12 };

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ground, overflow: 'hidden' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden', pointerEvents: 'none' },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  hero: { justifyContent: 'space-between', gap: Spacing.lg, paddingBottom: Spacing.md },
  title: { fontFamily: Fonts.display, fontSize: 36, lineHeight: 41, letterSpacing: -1.1, color: Colors.text, ...shade },
  titleWide: { fontSize: 54, lineHeight: 60, letterSpacing: -1.9 },
  intro: { marginTop: 4, maxWidth: 520, fontFamily: Fonts.medium, fontSize: 17, lineHeight: 24, color: Colors.text, ...shade },
  introWide: { fontSize: 19, lineHeight: 28 },
  action: { flexDirection: 'row', marginBottom: Spacing.lg },
});
