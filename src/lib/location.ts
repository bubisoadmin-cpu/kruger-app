// Asks the phone where it is. GPS works with no signal.
import * as Location from 'expo-location';
import { useSyncExternalStore } from 'react';

import { insidePark, toMap, type Point } from '@/lib/geo';
import { createStore, newId } from '@/lib/store';

export type Fix = { latitude: number; longitude: number };
export type Where = { fix: Fix; problem?: undefined } | { fix?: undefined; problem: string };

const NOT_ALLOWED = 'The app isn’t allowed to see where you are. You can allow it in your phone’s Settings.';
const NOT_FOUND = 'Your phone couldn’t find where you are. Try again with a clear view of the sky.';

export async function whereAmI(): Promise<Where> {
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

export type Trail = { id: string; start: number; end: number; km: number; points: Point[] };
export const trails = createStore<Trail[]>('trails', []);

let watching: Location.LocationSubscription | undefined;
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
  trails.set((old) => [{ id, start: now, end: now, km: 0, points: [first] }, ...old]);
  setRecording(true);
  try {
    watching = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, distanceInterval: 30, timeInterval: 5000 },
      ({ coords }) => {
        if ((coords.accuracy ?? 0) > 60) return; // too vague to draw
        const point = toMap(coords.latitude, coords.longitude);
        trails.set((old) =>
          old.map((trail) => {
            if (trail.id !== id) return trail;
            const last = trail.points[trail.points.length - 1];
            const moved = Math.hypot(point.x - last.x, point.y - last.y);
            if (moved < 2.5) return trail; // less than 25 metres
            const rounded = { x: Math.round(point.x * 10) / 10, y: Math.round(point.y * 10) / 10 };
            return { ...trail, end: Date.now(), km: trail.km + moved / 100, points: [...trail.points, rounded] };
          }),
        );
      },
    );
  } catch {
    setRecording(false);
    return NOT_FOUND;
  }
}

export function stopTrail() {
  watching?.remove();
  watching = undefined;
  setRecording(false);
  // Forget trails that never went anywhere.
  trails.set((old) => old.filter((trail) => trail.points.length > 1));
}
