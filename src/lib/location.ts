// Asks the phone where it is. GPS works with no signal.
import * as Location from 'expo-location';
import { useSyncExternalStore } from 'react';

import { toast } from '@/components/toast';
import { inClaude } from '@/lib/disk';
import { currentDrive } from '@/lib/drive';
import { fromMap, insidePark, toMap, type Point } from '@/lib/geo';
import { createStore, newId } from '@/lib/store';

export type Fix = { latitude: number; longitude: number };
export type Where = { fix: Fix; problem?: undefined } | { fix?: undefined; problem: string };

const NOT_ALLOWED = inClaude()
  ? 'Your phone’s location can’t be used here. Choose a place instead.'
  : 'The app isn’t allowed to see where you are. You can allow it in your phone’s Settings.';
export const NOT_FOUND = 'Your phone couldn’t find where you are. Try again with a clear view of the sky.';

// ---- A practice spot: try the app at home, as if you were in the park ----
// Only while the app is open, so it can never hide where you really are on the next drive.

export type Practice = { name: string; point: Point };
let practice: Practice | undefined;
const practiceListeners = new Set<() => void>();
export const isPractice = () => practice !== undefined;
export function setPractice(next?: Practice) {
  practice = next;
  practiceListeners.forEach((listener) => listener());
}
export const usePractice = () =>
  useSyncExternalStore(
    (listener) => {
      practiceListeners.add(listener);
      return () => practiceListeners.delete(listener);
    },
    () => practice,
    () => undefined,
  );

// Pretends to drive along the route on the map, fast enough to finish in about a minute and a half.
function pretendToDrive(moved: (point: Point) => void) {
  let line: Point[] | undefined;
  let i = 0;
  let step = 12;
  const timer = setInterval(() => {
    const next = currentDrive.get()?.points;
    if (next !== line) {
      [line, i] = [next, 0];
      step = Math.max(12, ((currentDrive.get()?.km ?? 0) * 100) / 180);
    }
    if (!practice || !line) return;
    if (i === 0) {
      // Start from the part of the route closest to the practice spot.
      let closest = Infinity;
      for (let j = 0; j < line.length / 2; j++) {
        const away = Math.hypot(line[j].x - practice.point.x, line[j].y - practice.point.y);
        if (away < closest) [closest, i] = [away, j];
      }
    }
    let from = practice.point;
    let room = step;
    while (i < line.length - 1) {
      const to = line[i + 1];
      const away = Math.hypot(to.x - from.x, to.y - from.y);
      if (away > room) {
        from = { x: from.x + ((to.x - from.x) * room) / away, y: from.y + ((to.y - from.y) * room) / away };
        break;
      }
      room -= away;
      from = to;
      i++;
    }
    practice = { ...practice, point: from };
    moved(from);
  }, 500);
  return () => clearInterval(timer);
}

// Tells you each time you have moved. Returns a way to stop.
export async function watch(moved: (point: Point) => void) {
  if (practice) return pretendToDrive(moved);
  const watching = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, distanceInterval: 30, timeInterval: 5000 },
    ({ coords }) => {
      if ((coords.accuracy ?? 0) <= 60) moved(toMap(coords.latitude, coords.longitude));
    },
  );
  return () => watching.remove();
}

export async function whereAmI(): Promise<Where> {
  if (practice) return { fix: fromMap(practice.point) };
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return { problem: NOT_ALLOWED };
    // A recent position is instant. Only wait for the GPS when there isn't one.
    const recent = await Location.getLastKnownPositionAsync({ maxAge: 60000, requiredAccuracy: 100 });
    const found =
      recent ??
      (await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 15000)),
      ]));
    return found
      ? { fix: { latitude: found.coords.latitude, longitude: found.coords.longitude } }
      : { problem: NOT_FOUND };
  } catch {
    return { problem: NOT_FOUND };
  }
}

// ---- Your trail: the roads you drove, saved as you go while the app is open ----

export type Trail = { id: string; start: number; end: number; km: number; points: Point[]; practice?: boolean };
export const trails = createStore<Trail[]>('trails', []);

let stopWatching: (() => void) | undefined;
let recording = false;
const listeners = new Set<() => void>();
const setRecording = (on: boolean) => {
  recording = on;
  listeners.forEach((listener) => listener());
};

export const isRecording = () => recording;

export const useRecording = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => recording,
    () => false,
  );

export async function startTrail(): Promise<string | undefined> {
  if (recording) return;
  const where = await whereAmI();
  if (!where.fix) return where.problem;
  const first = toMap(where.fix.latitude, where.fix.longitude);
  if (!insidePark(first)) return 'You’re outside the park right now. Start your trail once you are through the gate.';
  const id = newId();
  const now = Date.now();
  trails.set((old) => [{ id, start: now, end: now, km: 0, points: [first], ...(practice ? { practice: true } : null) }, ...old]);
  setRecording(true);
  try {
    stopWatching = await watch((point) =>
      trails.set((old) =>
        old.map((trail) => {
          if (trail.id !== id) return trail;
          const last = trail.points[trail.points.length - 1];
          const moved = Math.hypot(point.x - last.x, point.y - last.y);
          if (moved < 2.5) return trail; // less than 25 metres
          const rounded = { x: Math.round(point.x * 10) / 10, y: Math.round(point.y * 10) / 10 };
          return { ...trail, end: Date.now(), km: trail.km + moved / 100, points: [...trail.points, rounded] };
        }),
      ),
    );
  } catch {
    setRecording(false);
    return NOT_FOUND;
  }
}

export function removeTrail(trail: Trail) {
  trails.set((old) => old.filter((one) => one.id !== trail.id));
  toast('Drive deleted', { undo: () => trails.set((old) => [trail, ...old].sort((a, b) => b.start - a.start)) });
}

export function stopTrail() {
  stopWatching?.();
  stopWatching = undefined;
  setRecording(false);
  // Forget trails that never went anywhere.
  trails.set((old) => old.filter((trail) => trail.points.length > 1));
}
