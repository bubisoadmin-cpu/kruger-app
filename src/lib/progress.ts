// How far along a drive you are, and what comes next.
import type { Point } from '@/lib/geo';
import type { Drive, Leg } from '@/lib/route';

export type Progress = {
  leftKm: number;
  leftMinutes: number;
  off: boolean; // more than 400 metres from the road you should be on
  next?: Leg & { inKm: number };
  index: number;
};

// `from` is how far you were last time, so a drive that crosses itself doesn't jump ahead.
export function progressOn(drive: Drive, me: Point, from = 0): Progress {
  const { points, legs } = drive;
  let index = from;
  let closest = Infinity;
  for (let i = Math.max(0, from - 3); i < points.length; i++) {
    const away = Math.hypot(points[i].x - me.x, points[i].y - me.y);
    if (away < closest - 1) [closest, index] = [away, i];
    if (i > index + 60 && closest < 40) break; // found it: don't look at the way back
  }
  let left = closest;
  let toNext = closest;
  const coming = legs.find((leg) => leg.start > index);
  for (let i = index + 1; i < points.length; i++) {
    const step = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    left += step;
    if (coming && i <= coming.start) toNext += step;
  }
  const leftKm = left / 100;
  return {
    leftKm,
    leftMinutes: drive.km ? (leftKm / drive.km) * drive.minutes : 0,
    off: closest > 60,
    next: coming && { ...coming, inKm: toNext / 100 },
    index,
  };
}
