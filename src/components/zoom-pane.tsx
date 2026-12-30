// A picture you can pinch to zoom, drag around and tap. Used by the jigsaw and the painting.
import { useEffect, useImperativeHandle, type ReactNode, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

export type ZoomHandle = {
  zoom: (by: number) => void;
  // Brings one spot of the picture to the middle, close by.
  show: (x: number, y: number, zoom: number) => void;
  // Turns a spot in the pane into a spot on the picture, both in the pane's own units.
  locate: (x: number, y: number) => { x: number; y: number; zoom: number };
};

type Props = {
  width: number;
  height: number;
  most?: number; // how far you can zoom in
  sharpness?: number; // draws the picture this much larger, so it stays sharp when zoomed
  onTap?: (x: number, y: number) => void;
  children: ReactNode;
  ref?: Ref<ZoomHandle>;
};

export function ZoomPane({ width, height, most = 6, sharpness = 1, onTap, children, ref }: Props) {
  const zoom = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const before = useSharedValue(1);

  useEffect(() => {
    zoom.set(1);
    x.set(0);
    y.set(0);
  }, [width, height, zoom, x, y]);

  const limit = (value: number, size: number, scale: number) => {
    'worklet';
    return Math.min(0, Math.max(size * (1 - scale), value));
  };

  useImperativeHandle(ref, () => ({
    zoom: (by) => {
      const next = Math.max(1, Math.min(most, zoom.get() * by));
      const grow = next / zoom.get();
      const timing = { duration: 200 };
      x.set(withTiming(limit(width / 2 - (width / 2 - x.get()) * grow, width, next), timing));
      y.set(withTiming(limit(height / 2 - (height / 2 - y.get()) * grow, height, next), timing));
      zoom.set(withTiming(next, timing));
    },
    show: (px, py, close) => {
      const next = Math.max(1, Math.min(most, close));
      const timing = { duration: 350 };
      x.set(withTiming(limit(width / 2 - px * next, width, next), timing));
      y.set(withTiming(limit(height / 2 - py * next, height, next), timing));
      zoom.set(withTiming(next, timing));
    },
    locate: (px, py) => ({ x: (px - x.get()) / zoom.get(), y: (py - y.get()) / zoom.get(), zoom: zoom.get() }),
  }));

  const pan = usePanGesture({
    minDistance: 6,
    averageTouches: true,
    onUpdate: (event) => {
      x.set(limit(x.get() + event.changeX, width, zoom.get()));
      y.set(limit(y.get() + event.changeY, height, zoom.get()));
    },
  });
  const pinch = usePinchGesture({
    onActivate: () => {
      before.set(zoom.get());
    },
    onUpdate: (event) => {
      const next = Math.max(1, Math.min(most, before.get() * event.scale));
      const grow = next / zoom.get();
      zoom.set(next);
      x.set(limit(event.focalX - (event.focalX - x.get()) * grow, width, next));
      y.set(limit(event.focalY - (event.focalY - y.get()) * grow, height, next));
    },
  });
  const tap = useTapGesture({
    maxDuration: 400,
    maxDistance: 10,
    onDeactivate: (event) => {
      if (onTap && !event.canceled) scheduleOnRN(onTap, (event.x - x.get()) / zoom.get(), (event.y - y.get()) / zoom.get());
    },
  });
  const gesture = useSimultaneousGestures(pan, pinch, tap);

  const moved = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: zoom.get() / sharpness }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <View collapsable={false} style={[styles.pane, { width, height }]}>
        <Animated.View style={[styles.inside, { width: width * sharpness, height: height * sharpness }, moved]}>
          {children}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  pane: { overflow: 'hidden', borderRadius: 14, backgroundColor: '#FFFFFF' },
  inside: { position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', pointerEvents: 'none' },
});
