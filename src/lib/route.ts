// Finds a loop on real roads that suits the animals you hope for and fits the time you have.
// It runs on the phone, so it needs no signal.
import { PLACES, ROADS, TARGETS, type Place, type Point, type Road } from '@/lib/geo';

// Slower than the speed limits (50 on tar, 40 on gravel), to leave time to stop and look.
export const PACES = {
  slow: { label: 'Slow, lots of stops', tar: 25, gravel: 20 },
  steady: { label: 'Steady', tar: 38, gravel: 30 },
};
export type Pace = keyof typeof PACES;

export type Leg = { road: string; km: number; tar: boolean };
export type Drive = {
  km: number;
  minutes: number;
  legs: Leg[];
  points: Point[];
  passes: Place[];
  gravelKm: number;
};

type Link = { road: Road; to: number };
const LINKS: Link[][] = [];
for (const road of ROADS) {
  (LINKS[road.from] ??= []).push({ road, to: road.to });
  (LINKS[road.to] ??= []).push({ road, to: road.from });
}

// Only for guests of the small bush camps they lead to.
const PRIVATE = new Set(['S139', 'S140', 'S141']);

const minutesOn = (road: Road, pace: Pace) =>
  (road.length / 100 / (road.tar ? PACES[pace].tar : PACES[pace].gravel)) * 60;

type Trip = { cost: Float64Array; via: (Link & { from: number })[] };

// Dijkstra's method: the cheapest way from one place to everywhere else.
function explore(start: number, costOf: (road: Road) => number): Trip {
  const cost = new Float64Array(LINKS.length).fill(Infinity);
  const via: Trip['via'] = [];
  const heap: [number, number][] = [[0, start]];
  cost[start] = 0;
  while (heap.length) {
    const [reached, node] = pop(heap);
    if (reached > cost[node]) continue;
    for (const link of LINKS[node] ?? []) {
      const next = reached + costOf(link.road);
      if (next < cost[link.to]) {
        cost[link.to] = next;
        via[link.to] = { ...link, from: node };
        push(heap, [next, link.to]);
      }
    }
  }
  return { cost, via };
}

function push(heap: [number, number][], item: [number, number]) {
  let i = heap.push(item) - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (heap[parent][0] <= item[0]) break;
    heap[i] = heap[parent];
    i = parent;
  }
  heap[i] = item;
}

function pop(heap: [number, number][]) {
  const first = heap[0];
  const last = heap.pop()!;
  if (!heap.length) return first;
  let i = 0;
  for (;;) {
    let child = i * 2 + 1;
    if (child >= heap.length) break;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (heap[child][0] >= last[0]) break;
    heap[i] = heap[child];
    i = child;
  }
  heap[i] = last;
  return first;
}

function pathTo(trip: Trip, start: number, end: number) {
  const path: Trip['via'] = [];
  for (let node = end; node !== start; node = trip.via[node].from) {
    if (!trip.via[node]) return undefined;
    path.push(trip.via[node]);
  }
  return path.reverse();
}

function build(path: Trip['via'], pace: Pace): Drive {
  const points: Point[] = [];
  const legs: Leg[] = [];
  let minutes = 0;
  let km = 0;
  let gravelKm = 0;
  for (const { road, from } of path) {
    points.push(...(road.from === from ? road.points : [...road.points].reverse()));
    minutes += minutesOn(road, pace);
    km += road.length / 100;
    if (!road.tar) gravelKm += road.length / 100;
    const last = legs[legs.length - 1];
    // Tiny unnumbered links between two pieces of the same road are not worth a line of their own.
    if (last && (last.road === road.name || (!road.name && road.length < 60))) last.km += road.length / 100;
    else legs.push({ road: road.name, km: road.length / 100, tar: road.tar });
  }
  const passes: Place[] = [];
  for (let i = 0; i < points.length; i += 2)
    for (const place of PLACES)
      if (
        !passes.includes(place) &&
        ['water', 'hide', 'picnic', 'view'].includes(place.kind) &&
        Math.abs(points[i].x - place.x) < 45 &&
        Math.abs(points[i].y - place.y) < 45
      )
        passes.push(place);
  const named = passes.filter((place, i) => passes.findIndex((other) => other.name === place.name) === i);
  return { km, minutes, legs: legs.filter((leg) => leg.km >= 0.3), points, passes: named, gravelKm };
}

// The quickest way between two places, for "how long to get back?"
export function quickest(from: number, to: number, pace: Pace = 'steady') {
  const trip = explore(from, (road) => minutesOn(road, pace) * (road.name ? 1 : 1.5));
  const path = pathTo(trip, from, to);
  return path?.length ? build(path, pace) : undefined;
}

export function nearestNode(p: Point) {
  let best = 0;
  let closest = Infinity;
  for (const road of ROADS) {
    for (const [node, end] of [
      [road.from, road.points[0]],
      [road.to, road.points[road.points.length - 1]],
    ] as const) {
      const away = Math.hypot(end.x - p.x, end.y - p.y);
      if (away < closest) {
        closest = away;
        best = node;
      }
    }
  }
  return { node: best, km: closest / 100 };
}

// The private roads a camp's own guests may use: the ones that start at its door.
function explorePrivate(start: number) {
  const near = explore(start, (road) => road.length);
  return ROADS.filter((road) => PRIVATE.has(road.name) && near.cost[road.from] < 200).map((road) => road.name);
}

// Up to three different loops, best first. `minutes` is the most time the drive may take.
export function planLoops(start: number, minutes: number, animals: string[], pace: Pace): Drive[] {
  const wanted = TARGETS.map((target, index) => (animals.includes(target.id) ? index : -1)).filter((i) => i >= 0);
  // How promising a road is, from 0 to 1. With no animals chosen, quiet gravel roads win a little.
  const promise = (road: Road) => {
    if (!road.name || PRIVATE.has(road.name)) return 0;
    if (!wanted.length) return road.tar ? 0.45 : 0.6;
    let total = 0;
    for (const index of wanted) total += Number(road.chance[index]) / 9;
    return total / wanted.length;
  };
  const liked = new Map(ROADS.map((road) => [road, promise(road)]));
  const ownRoads = new Set(explorePrivate(start));
  const cost = (road: Road) =>
    minutesOn(road, pace) * (road.name && (!PRIVATE.has(road.name) || ownRoads.has(road.name)) ? 1.7 - liked.get(road)! : 4);

  const out = explore(start, cost);
  const real = explore(start, (road) => minutesOn(road, pace));
  const far: number[] = [];
  for (let node = 0; node < LINKS.length; node++)
    if (LINKS[node] && real.cost[node] > minutes * 0.2 && real.cost[node] < minutes * 0.5) far.push(node);
  type Option = { drive: Trip['via']; score: number; roads: Set<Road> };
  function tryTurns(places: number[], step: number, direct = false) {
    const options: Option[] = [];
    for (let i = 0; i < places.length; i += step) {
      const there = pathTo(direct ? real : out, start, places[i]);
      if (!there) continue;
      const used = new Set(there.map((link) => link.road));
      const home = explore(places[i], (road) => (direct ? minutesOn(road, pace) : cost(road)) * (used.has(road) ? (direct ? 1.5 : 5) : 1));
      const back = pathTo(home, places[i], start);
      if (!back) continue;
      const drive = [...there, ...back];
      const seen = new Set<Road>();
      let time = 0;
      let good = 0;
      for (const { road } of drive) {
        const spent = minutesOn(road, pace);
        time += spent;
        // A road you have already driven counts for little the second time.
        good += spent * (0.25 + liked.get(road)!) * (seen.has(road) ? 0.15 : 1);
        seen.add(road);
      }
      if (time <= minutes && time > minutes * 0.35) options.push({ drive, score: good, roads: seen });
    }
    return options;
  }

  // Trying about 40 turning points gives good loops in a fraction of a second.
  const found = tryTurns(far, Math.max(1, Math.floor(far.length / 40)));
  if (!found.length) found.push(...tryTurns(far, 1));
  // Still nothing: take the most direct roads there and back.
  if (!found.length) found.push(...tryTurns(far, 1, true));

  found.sort((a, b) => b.score - a.score);

  const best: typeof found = [];
  for (const option of found) {
    const fresh = best.every((other) => {
      let shared = 0;
      for (const road of option.roads) if (other.roads.has(road)) shared++;
      return shared / option.roads.size < 0.6;
    });
    if (fresh) best.push(option);
    if (best.length === 3) break;
  }
  return best.map((option) => build(option.drive, pace));
}
