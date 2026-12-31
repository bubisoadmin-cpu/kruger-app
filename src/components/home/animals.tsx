// The big animal at the top of the home screen, melting into the ground below it. It takes on the
// light in the park right now:
// pink at dawn, orange at dusk, blue at night.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';

import { Heroes } from '@/constants/photos';
import { Colors } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { lightNow, type Light } from '@/lib/gates';

const TINTS: Record<Light, [string, string, string]> = {
  dawn: ['rgba(255,160,120,0.28)', 'rgba(150,95,150,0.12)', 'rgba(38,26,52,0.62)'],
  day: ['rgba(16,14,20,0)', 'rgba(16,14,20,0)', 'rgba(16,14,20,0.5)'],
  dusk: ['rgba(255,120,60,0.28)', 'rgba(190,70,60,0.14)', 'rgba(44,20,38,0.66)'],
  night: ['rgba(8,18,48,0.62)', 'rgba(8,18,48,0.4)', 'rgba(6,12,32,0.8)'],
};

export const around = (index: number) => (index + Heroes.length) % Heroes.length;

export function Animals({ at, drag, scroll, tall }: { at: number; drag: SharedValue<number>; scroll: SharedValue<number>; tall: number }) {
  const { wide } = useLayout();
  const reducedMotion = useReducedMotion();
  const [light, setLight] = useState(() => lightNow());
  useEffect(() => {
    const timer = setInterval(() => setLight(lightNow()), 60000);
    return () => clearInterval(timer);
  }, []);
  const shape = wide ? 'wide' : 'tall';

  // The photo leans with your finger, and moves slower than the tiles.
  const moved = useAnimatedStyle(() => {
    if (reducedMotion) return {};
    return {
      transform: [
        { translateX: drag.get() * 0.06 },
        { scale: interpolate(scroll.get(), [-200, 0], [1.16, 1.02], Extrapolation.CLAMP) },
      ],
    };
  });
  // The whole picture goes up with the page, a little slower.
  const away = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(scroll.get(), [0, 800], [0, reducedMotion ? -800 : -600], Extrapolation.CLAMP) }] }));

  return (
    <Animated.View style={[styles.box, { height: tall }, away]}>
      <Animated.View style={[styles.photo, moved]}>
        <Image
          source={Heroes[at][shape]}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          priority="high"
          transition={reducedMotion ? 0 : 420}
          accessibilityLabel={`Photo: ${Heroes[at].label}`}
        />
      </Animated.View>
      {/* On the web, fetch the ones on either side early, so a swipe never waits. */}
      {Platform.OS === 'web'
        ? [1, -1].map((step) => <Image key={around(at + step)} source={Heroes[around(at + step)][shape]} style={styles.early} />)
        : null}
      <LinearGradient colors={TINTS[light]} locations={[0, 0.45, 0.82]} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(28,18,24,0.66)', 'rgba(28,18,24,0.36)', 'rgba(28,18,24,0)']} style={styles.top} />
      {wide ? (
        <LinearGradient colors={['rgba(32,18,24,0.62)', 'rgba(32,18,24,0)']} start={{ x: 0, y: 0 }} end={{ x: 0.6, y: 0 }} style={StyleSheet.absoluteFill} />
      ) : null}
      <LinearGradient colors={['rgba(30,22,25,0)', 'rgba(30,22,25,0.5)', Colors.ground]} locations={[0, 0.55, 1]} style={styles.melt} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', left: 0, right: 0, top: 0, overflow: 'hidden', pointerEvents: 'none', backgroundColor: Colors.night },
  photo: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  early: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  top: { position: 'absolute', left: 0, right: 0, top: 0, height: 300 },
  melt: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '46%' },
});
