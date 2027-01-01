// Fingers on the map, on a phone: slide, pinch and tap twice. (In a browser, hands.web.tsx is used.)
import { type ReactNode, type RefObject } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import { cancelAnimation, Easing, useSharedValue, withDecay, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { clampView, NORTH, sidesAt, SOUTH, type Live } from '@/components/map/view';

export type HandsProps = {
  live: Live;
  fly: SharedValue<number>; // the app's own movement, stopped as soon as you touch the map
  width: number;
  height: number;
  style: StyleProp<ViewStyle>;
  onDrag?: () => void;
  onSettle: () => void;
  hit?: RefObject<((x: number, y: number) => (() => void) | undefined) | undefined>; // what is on this spot of the screen? Only used in a browser
  children: ReactNode;
};

export function Hands({ live: { cx, cy, s }, fly, width, height, style, onDrag, onSettle, children }: HandsProps) {
  const before = useSharedValue(1);
  const pinching = useSharedValue(false);

  const pan = usePanGesture({
    minDistance: 4,
    averageTouches: true,
    onBegin: () => {
      cancelAnimation(fly);
      cancelAnimation(cx);
      cancelAnimation(cy);
    },
    onUpdate: (event) => {
      const next = clampView({ cx: cx.get() - event.changeX / s.get(), cy: cy.get() - event.changeY / s.get(), s: s.get() }, width, height);
      cx.set(next.cx);
      cy.set(next.cy);
    },
    onActivate: () => {
      if (onDrag) scheduleOnRN(onDrag);
    },
    onDeactivate: (event) => {
      // Coast to a stop, but not when a second finger was just lifted.
      if (pinching.get()) return;
      const scale = s.get();
      cx.set(withDecay({ velocity: -event.velocityX / scale, clamp: sidesAt(cy.get(), scale), deceleration: 0.994 }));
      cy.set(
        withDecay({ velocity: -event.velocityY / scale, clamp: [NORTH, SOUTH], deceleration: 0.994 }, () => {
          scheduleOnRN(onSettle);
        }),
      );
    },
  });

  const pinch = usePinchGesture({
    onActivate: () => {
      pinching.set(true);
      before.set(s.get());
    },
    onUpdate: (event) => {
      // Zoom around the fingers, so what you pinch stays under them.
      const old = s.get();
      const next = clampView({ cx: cx.get(), cy: cy.get(), s: before.get() * event.scale }, width, height);
      const shift = 1 / old - 1 / next.s;
      s.set(next.s);
      cx.set(cx.get() + (event.focalX - width / 2) * shift);
      cy.set(cy.get() + (event.focalY - height / 2) * shift);
    },
    onFinalize: () => {
      pinching.set(false);
      scheduleOnRN(onSettle);
    },
  });

  const twice = useTapGesture({
    numberOfTaps: 2,
    maxDistance: 24,
    onActivate: (event) => {
      const old = s.get();
      const next = clampView({ cx: cx.get(), cy: cy.get(), s: old * 2.2 }, width, height);
      const shift = 1 / old - 1 / next.s;
      const timing = { duration: 260, easing: Easing.out(Easing.cubic) };
      cx.set(withTiming(cx.get() + (event.x - width / 2) * shift, timing));
      cy.set(withTiming(cy.get() + (event.y - height / 2) * shift, timing));
      s.set(withTiming(next.s, timing, () => scheduleOnRN(onSettle)));
    },
  });

  return (
    <GestureDetector gesture={useSimultaneousGestures(pan, pinch, twice)}>
      <View collapsable={false} style={style}>
        {children}
      </View>
    </GestureDetector>
  );
}
