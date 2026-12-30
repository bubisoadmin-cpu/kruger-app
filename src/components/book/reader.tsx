// The trip book, open in your hands: swipe, tap an edge or drag the bar to turn the pages.
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { PageView } from '@/components/book/page-view';
import { RoundButton } from '@/components/buttons';
import { Colors, Fonts } from '@/constants/theme';
import type { Page } from '@/lib/book/draw';
import { buzz } from '@/lib/buzz';

const TURN = { duration: 420, easing: Easing.bezier(0.3, 0.1, 0.2, 1) };

export function Reader({ pages, size }: { pages: Page[]; size: number }) {
  const last = pages.length - 1;
  const at = useSharedValue(0); // which page is on top; 3.5 is halfway through turning page 3
  const from = useSharedValue(0);
  const barWidth = useSharedValue(1);
  const [here, setHere] = useState(0);
  useAnimatedReaction(
    () => Math.floor(at.get() + 0.001),
    (now, before) => {
      if (now !== before) scheduleOnRN(setHere, now);
    },
  );
  // A book that got shorter: don't stay beyond the back cover.
  useEffect(() => {
    if (at.get() > last) at.set(last);
  }, [at, last]);

  const go = (to: number) => {
    buzz();
    at.set(withTiming(Math.max(0, Math.min(last, to)), TURN));
  };
  const swipe = usePanGesture({
    activeOffsetX: [-10, 10],
    onActivate: () => from.set(Math.round(at.get())),
    onUpdate: (event) => at.set(Math.max(0, Math.min(last, from.get() - Math.max(-1, Math.min(1, (event.translationX / size) * 1.15))))),
    onDeactivate: (event) => {
      const far = Math.abs(event.translationX) > size * 0.22 || Math.abs(event.velocityX) > 450;
      const to = far ? from.get() - Math.sign(event.translationX) : from.get();
      at.set(withTiming(Math.max(0, Math.min(last, to)), TURN));
    },
  });
  const tap = useTapGesture({
    maxDistance: 9, // further than that is a swipe
    maxDuration: 600,
    onDeactivate: (event) => {
      if (!event.canceled) scheduleOnRN(go, Math.round(at.get()) + (event.x > size / 2 ? 1 : -1));
    },
  });
  const both = useSimultaneousGestures(swipe, tap);
  const seek = (x: number) => {
    'worklet';
    at.set(Math.round(Math.max(0, Math.min(1, x / barWidth.get())) * last));
  };
  const drag = usePanGesture({ minDistance: 0, onActivate: (event) => seek(event.x), onUpdate: (event) => seek(event.x) });
  const done = useAnimatedStyle(() => ({ width: `${(at.get() / Math.max(1, last)) * 100}%` }));

  // Only the pages around the open one are drawn, so a book of any length stays quick.
  const near = pages.map((page, index) => ({ page, index })).filter(({ index }) => index >= here - 1 && index <= here + 2);
  const now = Math.min(last, here);
  return (
    <View style={styles.all}>
      <GestureDetector gesture={both}>
        <View collapsable={false} accessibilityLabel={`Page ${now + 1} of ${pages.length}`} style={{ width: size, height: size }}>
          <View style={[styles.block, { width: size, height: size }]} />
          {near.map(({ page, index }) => (
            <Leaf key={page.key} page={page} index={index} at={at} size={size} />
          ))}
        </View>
      </GestureDetector>
      <View style={[styles.row, { width: size }]}>
        <RoundButton icon="chevron-back" label="Previous page" onPress={() => go(Math.round(at.get()) - 1)} />
        <View style={styles.middle}>
          <Text style={styles.count}>
            {now + 1} of {pages.length}
          </Text>
          <GestureDetector gesture={drag}>
            <View collapsable={false} accessibilityLabel="Drag to any page" onLayout={(event) => barWidth.set(event.nativeEvent.layout.width)} style={styles.touch}>
              <View style={styles.bar}>
                <Animated.View style={[styles.done, done]} />
              </View>
            </View>
          </GestureDetector>
        </View>
        <RoundButton icon="chevron-forward" label="Next page" onPress={() => go(Math.round(at.get()) + 1)} />
      </View>
    </View>
  );
}

// One sheet. It turns round its left edge, like paper round the back of the book.
function Leaf({ page, index, at, size }: { page: Page; index: number; at: SharedValue<number>; size: number }) {
  const turn = useAnimatedStyle(() => {
    const part = Math.max(0, Math.min(1, at.get() - index));
    return {
      opacity: part > 0.9 ? Math.max(0, (1 - part) * 10) : 1,
      transform: [{ perspective: size * 4.5 }, { rotateY: `${-part * 118}deg` }],
    };
  });
  const shade = useAnimatedStyle(() => {
    const part = at.get() - index;
    // Darker while it lifts, and the next one is in its shadow until it is gone.
    return { opacity: part > 0 ? Math.min(0.45, part * 0.6) : Math.max(0, Math.min(1, -part)) * 0.35 };
  });
  return (
    <Animated.View style={[styles.leaf, { width: size, height: size, zIndex: 1000 - index }, turn]}>
      <PageView page={page} size={size} />
      <Animated.View style={[StyleSheet.absoluteFill, styles.shade, shade]} />
      <View style={styles.fold} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  all: { alignItems: 'center', gap: 18 },
  block: { position: 'absolute', borderRadius: 3, backgroundColor: '#EADBC0', boxShadow: '3px 3px 0 #F9EFDC, 6px 6px 0 #D8C6A6, 0 26px 50px rgba(0,0,0,0.5)' },
  leaf: { position: 'absolute', overflow: 'hidden', borderRadius: 3, transformOrigin: 'left center', backgroundColor: '#EADBC0', backfaceVisibility: 'hidden' },
  shade: { backgroundColor: '#1A0E1E', pointerEvents: 'none' },
  fold: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5, backgroundColor: 'rgba(20,10,30,0.16)', pointerEvents: 'none' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  middle: { flex: 1 },
  count: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 20, textAlign: 'center', color: Colors.text, fontVariant: ['tabular-nums'] },
  touch: { height: 44, marginVertical: -8, justifyContent: 'center' },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.22)', pointerEvents: 'none' },
  done: { height: 8, borderRadius: 4, backgroundColor: Colors.sign },
});
