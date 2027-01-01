// Turns a planned drive, or one you recorded, into something you can watch on the map:
// the line, and what you pass or saw along the way.
import { getSpecies } from '@/constants/species';
import type { SavedDrive } from '@/lib/drive';
import { atMinute, duration } from '@/lib/gates';
import { nearestRoad, toMap, type Point } from '@/lib/geo';
import type { Trail } from '@/lib/location';
import { clock, type Sighting } from '@/lib/sightings';
import { dateText } from '@/lib/dates';

export type Stop = { at: number; text: string; species?: string; id: string };
export type Playback = {
  title: string;
  points: Point[];
  km: number;
  stops: Stop[]; // in the order you reach them, `at` runs from 0 to 1
  seen: Sighting[];
  timeAt: (part: number) => string;
};

export function partsOf(points: Point[]) {
  const along = [0];
  for (let i = 1; i < points.length; i++) along.push(along[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  const total = along[along.length - 1] || 1;
  return along.map((far) => far / total);
}

function closest(points: Point[], parts: number[], to: Point) {
  let best = { part: 0, away: Infinity };
  points.forEach((point, index) => {
    const away = Math.hypot(point.x - to.x, point.y - to.y);
    if (away < best.away) best = { part: parts[index], away };
  });
  return best;
}

export function pointAt(points: Point[], parts: number[], part: number): Point {
  let i = 1;
  while (i < parts.length - 1 && parts[i] < part) i++;
  const share = Math.max(0, Math.min(1, (part - parts[i - 1]) / (parts[i] - parts[i - 1] || 1)));
  return { x: points[i - 1].x + (points[i].x - points[i - 1].x) * share, y: points[i - 1].y + (points[i].y - points[i - 1].y) * share };
}

export const roadAt = (points: Point[], parts: number[], part: number) => nearestRoad(pointAt(points, parts, part), 40)?.name;

export function playTrail(trail: Trail, all: Sighting[]): Playback {
  const parts = partsOf(trail.points);
  const seen = all.filter((item) => item.latitude !== undefined && item.at >= trail.start - 300000 && item.at <= trail.end + 300000);
  const stops = seen.map((item) => {
    const name = getSpecies(item.species)?.name ?? 'Something';
    return { id: item.id, species: item.species, at: closest(trail.points, parts, toMap(item.latitude!, item.longitude!)).part, text: `${name}${item.count > 1 ? ` ×${item.count}` : ''}, ${clock(item.at)}` };
  });
  return {
    title: dateText(trail.start, { weekday: 'long', day: 'numeric', month: 'long' }),
    points: trail.points,
    km: trail.km,
    seen,
    stops: stops.sort((a, b) => a.at - b.at),
    timeAt: (part) => clock(trail.start + (trail.end - trail.start) * part),
  };
}

// `leaving` is in minutes after midnight, when the drive has a time.
export function playDrive(drive: SavedDrive, leaving?: number): Playback {
  const parts = partsOf(drive.points);
  const stops = drive.passes
    .map((place) => ({ place, ...closest(drive.points, parts, place) }))
    .map(({ place, part }) => ({ id: place.name, at: part, text: place.name }))
    .sort((a, b) => a.at - b.at);
  return {
    title: drive.to ? `To ${drive.to}` : `From ${drive.from} and back`,
    points: drive.points,
    km: drive.km,
    seen: [],
    stops,
    timeAt: (part) => (leaving === undefined ? duration(drive.minutes * part) : atMinute(leaving + drive.minutes * part)),
  };
}
