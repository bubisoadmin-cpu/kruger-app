// Photos side by side, filling the screen. Swipe to the next one, pinch or double-tap to look closer.
import { useEffect, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

type StripProps = {
  names: string[];
  index: number;
  width: number;
  height: number;
  onTurn: (to: number) => void;
  onTap: () => void;
  onClose: () => void; // the Escape key
  children: (index: number) => ReactNode;
};
export function PhotoStrip({ names, index, width, height, onTurn, onTap, onClose, children }: StripProps) {
  // `strip` is how far along the row of photos we are.
  const strip = useSharedValue(index * width);
  const zoom = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const before = useSharedValue(1);
  const count = names.length;

  useEffect(() => {
    strip.set(withTiming(index * width, { duration: 240 }));
    zoom.set(1);
    x.set(0);
    y.set(0);
  }, [index, width, strip, zoom, x, y]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).tagName === 'TEXTAREA') return;
      if (event.key === 'ArrowRight' && index < count - 1) onTurn(index + 1);
      if (event.key === 'ArrowLeft' && index > 0) onTurn(index - 1);
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const limit = (value: number, size: number, scale: number) => {
    'worklet';
    const room = (size * (scale - 1)) / 2;
    return Math.max(-room, Math.min(room, value));
  };
  const pan = usePanGesture({
    minDistance: 8,
    averageTouches: true,
    onUpdate: (event) => {
      if (zoom.get() > 1.01) {
        x.set(limit(x.get() + event.changeX, width, zoom.get()));
        y.set(limit(y.get() + event.changeY, height, zoom.get()));
        return;
      }
      const end = (index === 0 && event.translationX > 0) || (index === count - 1 && event.translationX < 0);
      strip.set(index * width - event.translationX * (end ? 0.25 : 1));
    },
    onDeactivate: (event) => {
      if (zoom.get() > 1.01) return;
      const far = Math.abs(event.translationX) > width * 0.22 || Math.abs(event.velocityX) > 600;
      const step = !far ? 0 : event.translationX < 0 ? 1 : -1;
      const to = Math.max(0, Math.min(count - 1, index + step));
      strip.set(withTiming(to * width, { duration: 220 }));
      if (to !== index) scheduleOnRN(onTurn, to);
    },
  });
  const pinch = usePinchGesture({
    onActivate: () => {
      before.set(zoom.get());
    },
    onUpdate: (event) => {
      const next = Math.max(1, Math.min(5, before.get() * event.scale));
      const grow = next / zoom.get();
      const [fx, fy] = [event.focalX - width / 2, event.focalY - height / 2];
      zoom.set(next);
      x.set(limit(fx - (fx - x.get()) * grow, width, next));
      y.set(limit(fy - (fy - y.get()) * grow, height, next));
    },
  });
  const twice = useTapGesture({
    numberOfTaps: 2,
    maxDistance: 24,
    onDeactivate: (event) => {
      if (event.canceled) return;
      const next = zoom.get() > 1.01 ? 1 : 2.6;
      const [fx, fy] = [event.x - width / 2, event.y - height / 2];
      x.set(withTiming(limit(fx - fx * next, width, next)));
      y.set(withTiming(limit(fy - fy * next, height, next)));
      zoom.set(withTiming(next));
    },
  });
  const once = useTapGesture({
    maxDistance: 10,
    onDeactivate: (event) => {
      if (!event.canceled) scheduleOnRN(onTap);
    },
  });
  const gesture = useSimultaneousGestures(pan, pinch, useExclusiveGestures(twice, once));
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: -strip.get() }] }));
  const closer = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: zoom.get() }] }));

  return (
    <GestureDetector gesture={gesture}>
      <View collapsable={false} style={StyleSheet.absoluteFill}>
        <Animated.View style={[StyleSheet.absoluteFill, slide]}>
          {names.slice(Math.max(0, index - 1), index + 2).map((name, step) => {
            const at = Math.max(0, index - 1) + step;
            return (
              <Animated.View key={name} style={[styles.slot, { left: at * width, width, height }, at === index && closer]}>
                {children(at)}
              </Animated.View>
            );
          })}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({ slot: { position: 'absolute', top: 0, pointerEvents: 'none' } });
