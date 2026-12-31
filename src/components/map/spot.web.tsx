// The browser version of spot.tsx: one loop moves everything on the map, straight on the page, in
// the same frame as the ground is drawn. That is much lighter than an animation for each one.
import { createContext, use, useLayoutEffect, useMemo, useRef, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAnimatedReaction } from 'react-native-reanimated';

import { onceAFrame } from '@/components/map/frame';
import type { SpotLayer as NativeLayer, SpotProps } from '@/components/map/spot';

type One = { x: number; y: number; dx: number; dy: number; element: HTMLElement };
type Crowd = { all: Set<One>; put: (one: One) => void; current: () => void };
const Here = createContext<Crowd | undefined>(undefined);

export function SpotLayer({ live, width, height, children }: Parameters<typeof NativeLayer>[0]) {
  const { cx, cy, s } = live;
  const crowd = useMemo<Crowd>(() => {
    const put = ({ x, y, dx, dy, element }: One) => {
      const [left, top] = [width / 2 + (x - cx.get()) * s.get(), height / 2 + (y - cy.get()) * s.get()];
      const away = left < -200 || top < -80 || left > width + 80 || top > height + 120;
      // Far off the page, not just invisible: things that are fading in would show anyway.
      element.style.transform = away ? 'translate3d(-9999px,0,0)' : `translate3d(${(left + dx).toFixed(1)}px,${(top + dy).toFixed(1)}px,0)`;
    };
    const all = new Set<One>();
    return { all, put, current: () => all.forEach(put) };
  }, [cx, cy, s, width, height]);
  useAnimatedReaction(
    () => [cx.get(), cy.get(), s.get()],
    () => onceAFrame(crowd),
    [crowd],
  );
  return (
    <Here value={crowd}>
      <View style={[StyleSheet.absoluteFill, styles.layer]}>{children}</View>
    </Here>
  );
}

export function Spot({ x, y, dx = 0, dy = 0, untouched, children }: SpotProps) {
  const crowd = use(Here);
  const box = useRef<ComponentRef<typeof View>>(null);
  useLayoutEffect(() => {
    if (!crowd) return;
    const one = { x, y, dx, dy, element: box.current as unknown as HTMLElement };
    crowd.all.add(one);
    crowd.put(one);
    return () => {
      crowd.all.delete(one);
    };
  }, [crowd, x, y, dx, dy]);
  return (
    <View ref={box} style={[styles.spot, untouched && styles.untouched]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { pointerEvents: 'box-none', overflow: 'hidden' },
  spot: { position: 'absolute', left: 0, top: 0, pointerEvents: 'box-none' },
  untouched: { pointerEvents: 'none' },
});
