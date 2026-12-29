// Every road with the box it fits in, so roads far off the screen can be skipped.
import { ROADS } from '@/lib/geo';

export const EDGES = ROADS.map((road) => {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { x, y } of road.points) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  return { road, left, top, right, bottom };
});
