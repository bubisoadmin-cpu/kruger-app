// Swipe left or right for the next animal on the home screen. Up and down still scrolls.
import type { ReactNode } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

export type SwipeProps = { onTurn: (step: number) => void; drag: SharedValue<number>; children: ReactNode };

export function Swipe({ onTurn, drag, children }: SwipeProps) {
  const swipe = usePanGesture({
    activeOffsetX: [-14, 14],
    failOffsetY: [-12, 12],
    onUpdate: (event) => {
      drag.set(event.translationX);
    },
    onDeactivate: (event) => {
      if (Math.abs(event.translationX) > 40 || Math.abs(event.velocityX) > 500) scheduleOnRN(onTurn, event.translationX < 0 ? 1 : -1);
    },
    onFinalize: () => {
      drag.set(withTiming(0, { duration: 260 }));
    },
  });
  return <GestureDetector gesture={swipe}>{children}</GestureDetector>;
}
