// Made-up sightings and bingo players, to show how the app looks once people can share. They only
// exist in the version inside Claude, are always marked "Example", can be switched off, and are
// never saved with anything of yours.
import { inClaude } from '@/lib/disk';
import { describe, fromMap, ROADS } from '@/lib/geo';
import type { Span } from '@/lib/bingo';
import type { Sighting } from '@/lib/sightings';
import { createStore } from '@/lib/store';

export type Example = Sighting & { by: string };

export const hasExamples = () => inClaude();
export const examplesOn = createStore('examples', true, true);

// Animal, how many, the road, how far along it, minutes ago, and who saw it.
const LIST: [string, number, string, number, number, string][] = [
  ['lion', 5, 'S100', 0.4, 18, 'Thandi'],
  ['elephant', 12, 'H1-5', 0.5, 34, 'Emma'],
  ['leopard', 1, 'H4-1', 0.6, 52, 'Pieter'],
  ['giraffe', 3, 'H1-1', 0.5, 75, 'Sipho'],
  ['cheetah', 2, 'H1-3', 0.35, 96, 'Emma'],
  ['buffalo', 40, 'H1-6', 0.5, 120, 'Thandi'],
  ['southern-ground-hornbill', 4, 'H7', 0.5, 150, 'Marco'],
  ['wild-dog', 7, 'H3', 0.45, 185, 'Pieter'],
];

const HOUR = 3600000;
// Nobody drives at night: before 10:00 or after 18:00 these belong to the last full day.
function lastDrive(now: number) {
  const inPark = new Date(now + 2 * HOUR);
  const hour = inPark.getUTCHours() + inPark.getUTCMinutes() / 60;
  if (hour >= 10 && hour < 18) return now;
  return now - (hour < 10 ? hour + 6.5 : hour - 17.5) * HOUR;
}

let made: { from: number; list: Example[] } | undefined;
export function exampleSightings(now = Date.now()): Example[] {
  if (made && now - made.from < HOUR) return made.list;
  const end = lastDrive(now);
  const list = LIST.flatMap(([species, count, road, share, minutes, by]) => {
    const points = ROADS.filter((one) => one.name === road).flatMap((one) => one.points);
    const point = points[Math.floor(points.length * share)];
    if (!point) return [];
    return [{ id: `example-${species}`, species, count, at: end - minutes * 60000, ...fromMap(point), place: describe(point), by }];
  });
  made = { from: now, list };
  return list;
}

const NONE: Example[] = [];
export function useExamples() {
  const on = examplesOn.use();
  return on && hasExamples() ? exampleSightings() : NONE;
}

export const EXAMPLE_PLAYERS: { id: string; name: string; picture: string; points: Record<Span, number> }[] = [
  { id: 'example-1', name: 'Thandi', picture: 'leopard', points: { today: 14, week: 61, ever: 148 } },
  { id: 'example-2', name: 'Marco', picture: 'giraffe', points: { today: 9, week: 47, ever: 47 } },
  { id: 'example-3', name: 'Emma', picture: 'elephant', points: { today: 6, week: 38, ever: 92 } },
];
