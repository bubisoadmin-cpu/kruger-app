// Something that stands on the map: an animal, a name, a road sign. It keeps its size, and stays on
// its place while the map moves under it. (In a browser, spot.web.tsx is used instead.)
import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import type { Live } from '@/components/map/view';

type LayerProps = { live: Live; width: number; height: number; children: ReactNode };
export function SpotLayer({ children }: LayerProps) {
  return <View style={[StyleSheet.absoluteFill, styles.layer]}>{children}</View>;
}

export type SpotProps = { x: number; y: number; dx?: number; dy?: number; live: Live; width: number; height: number; untouched?: boolean; children: ReactNode };
export function Spot({ x, y, dx = 0, dy = 0, live: { cx, cy, s }, width, height, untouched, children }: SpotProps) {
  const place = useAnimatedStyle(() => ({
    transform: [{ translateX: width / 2 + (x - cx.get()) * s.get() + dx }, { translateY: height / 2 + (y - cy.get()) * s.get() + dy }],
  }));
  return <Animated.View style={[styles.spot, untouched && styles.untouched, place]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  layer: { pointerEvents: 'box-none', overflow: 'hidden' },
  spot: { position: 'absolute', left: 0, top: 0, pointerEvents: 'box-none' },
  untouched: { pointerEvents: 'none' },
});
