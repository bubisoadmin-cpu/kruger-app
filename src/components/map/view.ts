// What part of the park the map shows, and the sums every layer of it shares.
import type { SharedValue } from 'react-native-reanimated';

import { BORDER, MAP_HEIGHT, MAP_WIDTH, type Point } from '@/lib/geo';

// The place in the middle of the screen, and how many points on screen one map unit takes.
export type View3 = { cx: number; cy: number; s: number };
export type Live = { cx: SharedValue<number>; cy: SharedValue<number>; s: SharedValue<number> };

export const TILE = 2048;
export const TILES_FROM = 0.045; // the sharper pictures are used from this zoom on
const MAX_SCALE = 0.75; // about 5 km across a phone. The satellite picture is not sharp enough for more

// How far the park reaches to the left and right, from north to south. The middle of the screen
// stays inside it, so you can never slide off into the dark and lose the map.
const ROWS = 38;
const [LEFT, RIGHT] = (() => {
  const [left, right] = [Array<number>(ROWS + 1).fill(MAP_WIDTH), Array<number>(ROWS + 1).fill(0)];
  BORDER.forEach((from, i) => {
    const to = BORDER[(i + 1) % BORDER.length];
    for (let part = 0; part <= 1; part += 0.05) {
      const [x, row] = [from.x + (to.x - from.x) * part, Math.round(((from.y + (to.y - from.y) * part) / MAP_HEIGHT) * ROWS)];
      left[row] = Math.min(left[row], x);
      right[row] = Math.max(right[row], x);
    }
  });
  // Above the northern and below the southern tip: the same as at the tip.
  const [first, last] = [right.findIndex(Boolean), right.findLastIndex(Boolean)];
  for (let row = 0; row <= ROWS; row++) {
    const near = Math.max(first, Math.min(last, row));
    [left[row], right[row]] = [left[near], right[near]];
  }
  return [left, right];
})();
export const [NORTH, SOUTH] = [Math.min(...BORDER.map(({ y }) => y)), Math.max(...BORDER.map(({ y }) => y))];
export function sidesAt(cy: number, s: number): [number, number] {
  'worklet';
  const at = Math.max(0, Math.min(ROWS, (cy / MAP_HEIGHT) * ROWS));
  const [row, part] = [Math.min(ROWS - 1, Math.floor(at)), at - Math.min(ROWS - 1, Math.floor(at))];
  return [LEFT[row] + (LEFT[row + 1] - LEFT[row]) * part - 30 / s, RIGHT[row] + (RIGHT[row + 1] - RIGHT[row]) * part + 30 / s];
}

export function clampView(view: View3, width: number, height: number): View3 {
  'worklet';
  const least = Math.min(width / MAP_WIDTH, height / MAP_HEIGHT) * 0.96;
  const s = Math.max(least, Math.min(MAX_SCALE, view.s));
  const cy = Math.max(NORTH, Math.min(SOUTH, view.cy));
  const [left, right] = sidesAt(cy, s);
  return { s, cx: Math.max(left, Math.min(right, view.cx)), cy };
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
