// Finds a loop on real roads that suits the animals you hope for and fits the time you have.
// It runs on the phone, so it needs no signal.
import { PLACES, ROADS, TARGETS, type Place, type Point, type Road } from '@/lib/geo';

// Slower than the speed limits (50 on tar, 40 on gravel), to leave time to stop and look.
export const PACES = {
  slow: { label: 'Slow, lots of stops', tar: 25, gravel: 20 },
  steady: { label: 'Steady', tar: 38, gravel: 30 },
};
export type Pace = keyof typeof PACES;

export type Turn = 'left' | 'right' | 'on';
// `start` is where in the drive's points this road begins, and `turn` how you get onto it.
export type Leg = { road: string; km: number; tar: boolean; start: number; turn: Turn };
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
// A start halfway along a road is both its ends, each with what it costs to get there.
function explore(start: number | [cost: number, node: number][], costOf: (road: Road) => number): Trip {
  const cost = new Float64Array(LINKS.length).fill(Infinity);
  const via: Trip['via'] = [];
  const heap: [number, number][] = [];
  for (const [spent, node] of typeof start === 'number' ? [[0, start] as [number, number]] : start) {
    if (spent >= cost[node]) continue;
    cost[node] = spent;
    push(heap, [spent, node]);
  }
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

function pathTo(trip: Trip, end: number) {
  if (trip.cost[end] === Infinity) return undefined;
  const path: Trip['via'] = [];
  for (let node = end; trip.via[node]; node = trip.via[node].from) path.push(trip.via[node]);
  return path.reverse();
}

type Piece = { road: Road; points: Point[]; length: number };
const pieces = (path: Trip['via']): Piece[] =>
  path.map(({ road, from }) => ({
    road,
    length: road.length,
    points: road.from === from ? road.points : [...road.points].reverse(),
  }));

// Which way you turn at a point, from the line 80 metres before it and after it.
function turnAt(points: Point[], at: number): Turn {
  const step = (by: 1 | -1) => {
    let i = at;
    while (points[i + by] && Math.hypot(points[i].x - points[at].x, points[i].y - points[at].y) < 8) i += by;
    return { x: (points[i].x - points[at].x) * by, y: (points[i].y - points[at].y) * by };
  };
  const before = step(-1);
  const after = step(1);
  const angle = Math.atan2(before.x * after.y - before.y * after.x, before.x * after.x + before.y * after.y);
  return Math.abs(angle) < 0.6 ? 'on' : angle > 0 ? 'right' : 'left'; // down the map is a bigger y
}

function build(path: Piece[], pace: Pace): Drive {
  const points: Point[] = [];
  const legs: Leg[] = [];
  let minutes = 0;
  let km = 0;
  let gravelKm = 0;
  for (const { road, points: line, length } of path) {
    const start = points.length;
    points.push(...line);
    const long = length / 100;
    minutes += (long / (road.tar ? PACES[pace].tar : PACES[pace].gravel)) * 60;
    km += long;
    if (!road.tar) gravelKm += long;
    const last = legs[legs.length - 1];
    // Tiny unnumbered links between two pieces of the same road are not worth a line of their own.
    if (last && (last.road === road.name || (!road.name && length < 60))) last.km += long;
    else legs.push({ road: road.name, km: long, tar: road.tar, start, turn: 'on' });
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
  const worthSaying = legs.filter((leg) => leg.km >= 0.3);
  for (const leg of worthSaying) if (leg.start) leg.turn = turnAt(points, leg.start);
  return { km, minutes, legs: worthSaying, points, passes: named, gravelKm };
}

// ---- Driving to a place ----

// SANParks' speed limits: 50 km/h on tar and 40 on gravel.
const atLimit = (drive: Drive) => ((drive.km - drive.gravelKm) / 50 + drive.gravelKm / 40) * 60;

// Where you can drive to: a named place, any point on the map, or a road by its number.
export type Goal = { node: number } | { point: Point } | { road: string };
export type Way = Drive & { label: string; least: number }; // least: minutes at the speed limit, without a stop

type Spot = { road: Road; before: Point[]; after: Point[] }; // the road either side of a point on it
const lengthOf = (line: Point[]) => {
  let total = 0;
  for (let i = 1; i < line.length; i++) total += Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y);
  return total;
};

function spotNear(p: Point): Spot {
  let best: Spot | undefined;
  let closest = Infinity;
  for (const road of ROADS)
    for (let i = 1; i < road.points.length; i++) {
      const [a, b] = [road.points[i - 1], road.points[i]];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const along = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
      const on = { x: a.x + dx * along, y: a.y + dy * along };
      const away = Math.hypot(on.x - p.x, on.y - p.y);
      if (away >= closest) continue;
      closest = away;
      best = { road, before: [...road.points.slice(0, i), on], after: [on, ...road.points.slice(i)] };
    }
  return best!;
}

const pieceOf = (road: Road, points: Point[]): Piece => ({ road, points, length: lengthOf(points) });

function wayTo(from: Point, goal: Goal, costOf: (road: Road) => number): Piece[] | undefined {
  const start = spotNear(from);
  const share = (piece: Piece) => (costOf(piece.road) * piece.length) / (piece.road.length || 1);
  const toFrom = pieceOf(start.road, [...start.before].reverse());
  const toTo = pieceOf(start.road, start.after);
  const trip = explore(
    [
      [share(toFrom), start.road.from],
      [share(toTo), start.road.to],
    ],
    costOf,
  );
  const reach = (node: number) => {
    const path = pathTo(trip, node);
    if (!path) return undefined;
    const first = path[0]?.from ?? node;
    const lead = first === start.road.from && (first !== start.road.to || share(toFrom) < share(toTo)) ? toFrom : toTo;
    return [lead, ...pieces(path)];
  };
  if ('node' in goal) return reach(goal.node);
  if ('road' in goal) {
    if (start.road.name === goal.road) return [];
    const ends = ROADS.filter((road) => road.name === goal.road).flatMap((road) => [road.from, road.to]);
    if (!ends.length) return undefined;
    return reach(ends.reduce((a, b) => (trip.cost[b] < trip.cost[a] ? b : a)));
  }
  const end = spotNear(goal.point);
  if (end.road === start.road) {
    const [a, b] = [lengthOf(start.before), lengthOf(end.before)];
    const between =
      a < b
        ? [start.after[0], ...start.road.points.slice(start.before.length - 1, end.before.length - 1), end.after[0]]
        : [start.after[0], ...start.road.points.slice(end.before.length - 1, start.before.length - 1).reverse(), end.after[0]];
    return [pieceOf(start.road, between)];
  }
  const last = [
    { node: end.road.from, piece: pieceOf(end.road, end.before) },
    { node: end.road.to, piece: pieceOf(end.road, [...end.after].reverse()) },
  ].sort((a, b) => trip.cost[a.node] + share(a.piece) - trip.cost[b.node] - share(b.piece))[0];
  const path = reach(last.node);
  return path && [...path, last.piece];
}

// The quickest way, and the shortest one too when that is a different road.
export function waysTo(from: Point, goal: Goal): Way[] {
  // Unnumbered tracks and guests-only roads are a last resort.
  const care = (road: Road) => (PRIVATE.has(road.name) ? 4 : road.name ? 1 : 1.5);
  const quick = wayTo(from, goal, (road) => minutesOn(road, 'steady') * care(road));
  const short = wayTo(from, goal, (road) => road.length * care(road));
  if (!quick || !short) return [];
  const [fast, near] = [build(quick, 'steady'), build(short, 'steady')];
  // The shorter one can only be quicker as well by using guests-only roads, so leave it out.
  if (near.km < fast.km && near.minutes < fast.minutes) return [{ ...fast, label: 'Best way', least: atLimit(fast) }];
  if (fast.km - near.km < 0.5) return [{ ...fast, label: 'Quickest and shortest', least: atLimit(fast) }];
  return [
    { ...fast, label: 'Quickest', least: atLimit(fast) },
    { ...near, label: 'Shortest', least: atLimit(near) },
  ];
}

// The quickest way between two places, for "how long to get back?"
export function quickest(from: number, to: number, pace: Pace = 'steady') {
  const trip = explore(from, (road) => minutesOn(road, pace) * (road.name ? 1 : 1.5));
  const path = pathTo(trip, to);
  return path?.length ? build(pieces(path), pace) : undefined;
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

// Up to three different drives, best first. `minutes` is the most time a drive may take.
// It comes back to where it started, or ends at another place. From a spot halfway along a road
// it starts right there.
export function planLoops(from: { node: number } | { point: Point }, minutes: number, animals: string[], pace: Pace, end?: number): Drive[] {
  const start = 'node' in from ? from.node : nearestNode(from.point).node;
  const lead = 'point' in from ? (wayTo(from.point, { node: start }, (road) => minutesOn(road, pace)) ?? []) : [];
  minutes -= lead.length ? build(lead, pace).minutes : 0;
  const finish = end ?? start;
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
  const ownRoads = new Set([...explorePrivate(start), ...explorePrivate(finish)]);
  const cost = (road: Road) =>
    minutesOn(road, pace) * (road.name && (!PRIVATE.has(road.name) || ownRoads.has(road.name)) ? 1.7 - liked.get(road)! : 4);

  const out = explore(start, cost);
  const real = explore(start, (road) => minutesOn(road, pace));
  const realEnd = finish === start ? real : explore(finish, (road) => minutesOn(road, pace));
  const far: number[] = [];
  for (let node = 0; node < LINKS.length; node++) {
    const both = real.cost[node] + realEnd.cost[node];
    if (LINKS[node] && both > minutes * 0.4 && both < minutes) far.push(node);
  }
  type Option = { drive: Trip['via']; score: number; roads: Set<Road> };
  function tryTurns(places: number[], step: number, direct = false) {
    const options: Option[] = [];
    for (let i = 0; i < places.length; i += step) {
      const there = pathTo(direct ? real : out, places[i]);
      if (!there) continue;
      const used = new Set(there.map((link) => link.road));
      const home = explore(places[i], (road) => (direct ? minutesOn(road, pace) : cost(road)) * (used.has(road) ? (direct ? 1.5 : 5) : 1));
      const back = pathTo(home, finish);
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

  // Only just enough time to get to the other place: go straight there.
  if (!found.length && finish !== start && real.cost[finish] <= minutes) {
    const drive = pathTo(real, finish) ?? [];
    found.push({ drive, score: 0, roads: new Set(drive.map(({ road }) => road)) });
  }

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
  return best.map((option) => build([...lead, ...pieces(option.drive)], pace));
}

// The camp or gate that is quickest to reach from a point.
export function nearestCamp(from: Point) {
  const { node, km } = nearestNode(from);
  const trip = explore(node, (road) => minutesOn(road, 'steady'));
  let best: { name: string; minutes: number } | undefined;
  for (const place of PLACES) {
    const minutes = trip.cost[place.node] + (km / 38) * 60;
    if (['camp', 'gate'].includes(place.kind) && minutes < (best?.minutes ?? Infinity)) best = { name: place.name, minutes };
  }
  return best;
}
