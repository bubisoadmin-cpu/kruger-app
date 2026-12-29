// Being guided along the drive on the map: what comes next, and how far it still is.
import { useSyncExternalStore } from 'react';

import { currentDrive } from '@/lib/drive';
import { insidePark, toMap, type Point } from '@/lib/geo';
import { NOT_FOUND, watch, whereAmI } from '@/lib/location';
import { progressOn, type Progress } from '@/lib/progress';
import { waysTo } from '@/lib/route';

export type Guide = { point: Point; progress: Progress; arrived: boolean };

let guide: Guide | undefined;
let stop: (() => void) | undefined;
let lastNewWay = 0;
const listeners = new Set<() => void>();
const set = (next: Guide | undefined) => {
  guide = next;
  listeners.forEach((listener) => listener());
};

export const useGuide = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => guide,
    () => undefined,
  );

function moved(point: Point) {
  const drive = currentDrive.get();
  if (!drive) return endGuide();
  const progress = progressOn(drive, point, guide?.progress.index);
  // Took another road on the way to a place? Find a new way from here.
  if (progress.off && drive.goal && Date.now() - lastNewWay > 15000) {
    lastNewWay = Date.now();
    const [way] = waysTo(point, drive.goal);
    if (way) {
      currentDrive.set({ ...drive, ...way });
      return set({ point, progress: progressOn(way, point), arrived: false });
    }
  }
  const arrived = progress.leftKm < 0.15 && progress.index > drive.points.length / 2 - 1;
  if (arrived) stop?.();
  set({ point, progress, arrived });
}

// Says what went wrong, or nothing when it worked.
export async function startGuide(): Promise<string | undefined> {
  if (guide || !currentDrive.get()) return;
  const where = await whereAmI();
  if (!where.fix) return where.problem;
  const point = toMap(where.fix.latitude, where.fix.longitude);
  if (!insidePark(point)) return 'You’re outside the park right now.';
  lastNewWay = 0;
  moved(point);
  if (!guide) return;
  try {
    const next = await watch(moved);
    if (guide) stop = next;
    else next();
  } catch {
    endGuide();
    return NOT_FOUND;
  }
}

export function endGuide() {
  stop?.();
  stop = undefined;
  set(undefined);
}
