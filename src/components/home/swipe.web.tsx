// The browser version of swipe.tsx. It only listens and never holds a touch back, so the page always
// scrolls when you move up or down, wherever your finger is.
import { useRef } from 'react';
import { View } from 'react-native';
import { withTiming } from 'react-native-reanimated';

import type { SwipeProps } from '@/components/home/swipe';

export function Swipe({ onTurn, drag, children }: SwipeProps) {
  const from = useRef<{ x: number; y: number; at: number; sideways?: boolean }>(undefined);
  const end = () => {
    from.current = undefined;
    drag.set(withTiming(0, { duration: 260 }));
  };
  return (
    <View
      onTouchStart={({ nativeEvent: { touches } }) => {
        from.current = touches.length === 1 ? { x: touches[0].pageX, y: touches[0].pageY, at: Date.now() } : undefined;
      }}
      onTouchMove={({ nativeEvent: { touches } }) => {
        const start = from.current;
        if (!start) return;
        const [dx, dy] = [touches[0].pageX - start.x, touches[0].pageY - start.y];
        // Up or down first: this one is for scrolling.
        if (start.sideways === undefined && Math.hypot(dx, dy) > 10) start.sideways = Math.abs(dx) > Math.abs(dy) * 1.3;
        if (start.sideways) drag.set(dx);
      }}
      onTouchEnd={({ nativeEvent: { changedTouches } }) => {
        const start = from.current;
        const dx = start ? changedTouches[0].pageX - start.x : 0;
        if (start?.sideways && (Math.abs(dx) > 45 || Math.abs(dx) / (Date.now() - start.at) > 0.5)) onTurn(dx < 0 ? 1 : -1);
        end();
      }}
      onTouchCancel={end}>
      {children}
    </View>
  );
}
