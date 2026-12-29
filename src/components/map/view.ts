// What part of the park the map shows, and the sums every layer of it shares.
import type { SharedValue } from 'react-native-reanimated';

import { MAP_HEIGHT, MAP_WIDTH, type Point } from '@/lib/geo';

// The place in the middle of the screen, and how many points on screen one map unit takes.
export type View3 = { cx: number; cy: number; s: number };
export type Live = { cx: SharedValue<number>; cy: SharedValue<number>; s: SharedValue<number> };

export const TILE = 2048;
export const TILES_FROM = 0.045; // the sharper pictures are used from this zoom on
const MAX_SCALE = 0.75; // about 5 km across a phone. The satellite picture is not sharp enough for more

export function clampView(view: View3, width: number, height: number): View3 {
  'worklet';
  const least = Math.min(width / MAP_WIDTH, height / MAP_HEIGHT) * 0.96;
  return {
    s: Math.max(least, Math.min(MAX_SCALE, view.s)),
    cx: Math.max(0, Math.min(MAP_WIDTH, view.cx)),
    cy: Math.max(0, Math.min(MAP_HEIGHT, view.cy)),
  };
}

export function fitView(points: Point[], width: number, height: number, padding: { top: number; bottom: number }): View3 {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { x, y } of points) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const room = Math.max(120, height - padding.top - padding.bottom);
  // The right-hand side is kept clear for the buttons.
  const s = Math.min((width - 116) / (right - left || 1), (room - 40) / (bottom - top || 1), 0.5);
  return {
    s,
    cx: (left + right) / 2 + 26 / s,
    cy: (top + bottom) / 2 + (padding.bottom - padding.top) / 2 / s,
  };
}
