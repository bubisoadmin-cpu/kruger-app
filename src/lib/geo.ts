// Where things are. The map is measured in units of 10 metres from its top-left corner,
// so a GPS position becomes a simple x and y.
import borderData from '@/data/border.json';
import placeData from '@/data/places.json';
import roadData from '@/data/roads.json';
import { far } from '@/lib/units';

export type Point = { x: number; y: number };
export type PlaceKind = 'camp' | 'small' | 'gate' | 'picnic' | 'water' | 'view' | 'hide';
export type Place = Point & { kind: PlaceKind; name: string; node: number };
export type Road = {
  from: number;
  to: number;
  length: number; // in units of 10 m
  name: string; // "H4-1", or empty for a road without a number
  tar: boolean;
  chance: string; // one digit per animal, in the order of TARGETS
  points: Point[];
};

export const MAP_WIDTH = 14336;
export const MAP_HEIGHT = 38912;

const METRES_PER_DEGREE = (6371008.8 * Math.PI) / 180;
const SQUASH = Math.cos((23.95 * Math.PI) / 180);
const LEFT = -63005;
const TOP = -2476314;

export const toMap = (latitude: number, longitude: number): Point => ({
  x: ((longitude - 31.45) * METRES_PER_DEGREE * SQUASH - LEFT) / 10,
  y: (TOP - latitude * METRES_PER_DEGREE) / 10,
});

export const fromMap = ({ x, y }: Point) => ({
  latitude: (TOP - y * 10) / METRES_PER_DEGREE,
  longitude: 31.45 + (x * 10 + LEFT) / (METRES_PER_DEGREE * SQUASH),
});

export const PLACES: Place[] = placeData.map((place) => ({
  kind: place.k as PlaceKind,
  name: place.n,
  x: place.x,
  y: place.y,
  node: place.j,
}));

// The order of the digits in each road's "chance".
export const TARGETS = [
  { id: 'lion', wide: true },
  { id: 'leopard', wide: true },
  { id: 'cheetah', wide: true },
  { id: 'wild-dog', wide: false },
  { id: 'spotted-hyena', wide: false },
  { id: 'elephant', wide: true },
  { id: 'buffalo', wide: false },
  { id: 'hippo', wide: false },
  { id: 'giraffe', wide: false },
  { id: 'zebra', wide: false },
];

export const ROADS: Road[] = roadData.edges.map((edge) => {
  const [from, to, length, ref, tar, chance, steps] = edge as [number, number, number, number, number, string, number[]];
  const points: Point[] = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i < steps.length; i += 2) {
    x += steps[i];
    y += steps[i + 1];
    points.push({ x, y });
  }
  return { from, to, length, name: roadData.refs[ref], tar: tar === 1, chance, points };
});

export const BORDER: Point[] = [];
for (let i = 0; i < borderData.length; i += 2) BORDER.push({ x: borderData[i], y: borderData[i + 1] });

export function insidePark({ x, y }: Point) {
  let inside = false;
  for (let i = 0, j = BORDER.length - 1; i < BORDER.length; j = i++) {
    const a = BORDER[i];
    const b = BORDER[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

function distanceToLine(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const along = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - a.x - along * dx, p.y - a.y - along * dy);
}

// The closest road with a number, if it is near enough to be the one you are on.
export function nearestRoad(p: Point, within = 60) {
  let best: Road | undefined;
  let closest = within;
  for (const road of ROADS) {
    for (let i = 1; i < road.points.length; i++) {
      const away = distanceToLine(p, road.points[i - 1], road.points[i]);
      // Prefer a numbered road when an unnumbered one is only a little closer.
      const cost = road.name ? away : away + 15;
      if (cost < closest) {
        closest = cost;
        best = road;
      }
    }
  }
  return best;
}

export function nearestPlace(p: Point, kinds: PlaceKind[]) {
  let best: Place | undefined;
  for (const place of PLACES)
    if (kinds.includes(place.kind) && (!best || distance(p, place) < distance(p, best))) best = place;
  return best && { place: best, km: distance(p, best) / 100 };
}

// "H4-1, 3 km from Lower Sabie"
export function describe(p: Point) {
  if (!insidePark(p) && !nearestRoad(p, 30)) return 'Outside the park';
  const road = nearestRoad(p);
  const near = nearestPlace(p, ['camp', 'small', 'gate', 'picnic', 'water', 'hide']);
  const spot = near
    ? near.km < 0.5
      ? `at ${near.place.name}`
      : `${far(near.km)} from ${near.place.name}`
    : '';
  return [road?.name, spot].filter(Boolean).join(', ').replace(/^at/, 'At');
}
