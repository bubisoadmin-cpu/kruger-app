// The map pages of the trip book: your real drives on Kruger's real roads.
import { STICKERS } from '@/constants/stickers';
import { fit, n, ring, soft, wide, type Item } from '@/lib/book/draw';
import { INK, PAPER, type Mix } from '@/lib/book/look';
import { BORDER, PLACES, ROADS, toMap, type Point } from '@/lib/geo';
import type { Sighting } from '@/lib/sightings';

export type Route = { id: string; points: Point[]; km: number; name?: string };

type View = { x: number; y: number; w: number; h: number; place: (point: Point) => [number, number]; scale: number };

function trace(points: Point[], { place, x, y, w, h }: View, least = 2) {
  let d = '';
  let last: [number, number] | undefined;
  let drawing = false;
  points.forEach((point, i) => {
    const at = place(point);
    // Far outside the frame there is nothing to draw.
    const inside = at[0] > x - 60 && at[0] < x + w + 60 && at[1] > y - 60 && at[1] < y + h + 60;
    if (!inside) {
      drawing = false;
      return;
    }
    if (drawing && last && i < points.length - 1 && Math.abs(at[0] - last[0]) + Math.abs(at[1] - last[1]) < least) return;
    d += `${drawing ? 'L' : 'M'}${n(at[0])} ${n(at[1])}`;
    drawing = true;
    last = at;
  });
  return d;
}

const LINES = ['#F4512F', '#26309A', '#E63F6E', '#0F7F62', '#7A3FC4', '#1390C9'];
const located = (seen: Sighting[]) => seen.flatMap((item) => (item.latitude === undefined || item.longitude === undefined ? [] : [{ item, point: toMap(item.latitude, item.longitude) }]));

// One day close by: every bend you drove, the camps, and your animals where you saw them.
export function routeItems(routes: Route[], seen: Sighting[], mix: Mix, title: string, under: string, side: number): Item[] {
  const spots = located(seen);
  const all = [...routes.flatMap((route) => route.points), ...spots.map(({ point }) => point)];
  if (!all.length) return [];
  // Without a drive, the nearest camps show where in the park this was.
  if (!routes.length) all.push(...PLACES.filter((place) => place.kind === 'camp').sort((a, b) => Math.hypot(a.x - all[0].x, a.y - all[0].y) - Math.hypot(b.x - all[0].x, b.y - all[0].y)).slice(0, 2));
  const [xs, ys] = [all.map((point) => point.x), all.map((point) => point.y)];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const frame = { x: 34, y: 120, w: 532, h: 420 };
  const scale = Math.min((frame.w - 130) / Math.max(900, right - left), (frame.h - 120) / Math.max(700, bottom - top));
  const [cx, cy] = [(left + right) / 2, (top + bottom) / 2];
  const view: View = { ...frame, scale, place: ({ x, y }) => [frame.x + frame.w / 2 + (x - cx) * scale, frame.y + frame.h / 2 + 12 + (y - cy) * scale] };
  const inside = ([x, y]: [number, number], edge = 0) => x > frame.x + edge && x < frame.x + frame.w - edge && y > frame.y + edge && y < frame.y + frame.h - edge;

  const roads = { tar: '', gravel: '' };
  const signs: { name: string; at: [number, number] }[] = [];
  for (const road of ROADS) {
    if (!road.name) continue;
    const d = trace(road.points, view);
    if (!d) continue;
    roads[road.tar ? 'tar' : 'gravel'] += d;
    const at = view.place(road.points[road.points.length >> 1]);
    if (inside(at, 34) && signs.length < 14 && signs.every((sign) => sign.name !== road.name && Math.hypot(sign.at[0] - at[0], sign.at[1] - at[1]) > 74)) signs.push({ name: road.name, at });
  }
  const items: Item[] = [
    { kind: 'shape', d: soft(frame.x + 7, frame.y + 8, frame.w, frame.h, 26), fill: INK },
    { kind: 'shape', d: soft(frame.x, frame.y, frame.w, frame.h, 26), fill: '#CFE3A4' },
  ];
  const map: Item[] = [
    { kind: 'shape', d: roads.gravel, line: '#F3DDAE', thick: 3.4 },
    { kind: 'shape', d: roads.tar, line: '#FFFFFF', thick: 6 },
  ];
  routes.forEach((route, i) => {
    const d = trace(route.points, view, 1);
    map.push({ kind: 'shape', d, line: INK, thick: 12 }, { kind: 'shape', d, line: LINES[(side + i) % LINES.length], thick: 7 });
  });
  const edge = soft(frame.x, frame.y, frame.w, frame.h, 26);
  items.push(...map.map((item) => ({ ...item, inside: edge })));
  items.push({ kind: 'shape', d: soft(frame.x, frame.y, frame.w, frame.h, 26), line: INK, thick: 5 });

  const taken: { x: number; y: number; w: number; h: number }[] = []; // nothing is drawn over anything else
  const free = (x: number, y: number, w: number, h: number) => taken.every((one) => x + w < one.x || x > one.x + one.w || y + h < one.y || y > one.y + one.h);
  const dots = spots.map(({ point }) => view.place(point)).filter((at) => inside(at));
  for (const [x, y] of dots) items.push({ kind: 'shape', d: ring(x, y, 6), fill: mix.pop, line: '#FFFFFF', thick: 2.5 });
  // The camps where you started and stopped come first, then the others if there is room.
  const ends = routes.flatMap((route) => [route.points[0], route.points[route.points.length - 1]]).filter(Boolean);
  const toEnd = (camp: Point) => Math.min(...ends.map((end) => Math.hypot(end.x - camp.x, end.y - camp.y)), 9999);
  const camps = PLACES.filter((place) => place.kind === 'camp' || place.kind === 'gate').sort((one, two) => toEnd(one) - toEnd(two));
  for (const camp of camps) {
    const [x, y] = view.place(camp);
    if (!inside([x, y], 14)) continue;
    const name = camp.name.replace(/ (Rest Camp|Camp)$/, '');
    const w = wide(name, 'hand', 21);
    const over = x + w + 20 > frame.x + frame.w;
    const from = over ? x - w - 12 : x + 12;
    if (!free(from, y - 14, w, 26)) continue;
    taken.push({ x: Math.min(from, x - 8), y: y - 14, w: w + 20, h: 26 });
    items.push({ kind: 'shape', d: ring(x, y, 7), fill: PAPER, line: INK, thick: 4 });
    for (const [a, b] of [[-1.6, 0], [1.6, 0], [0, -1.6], [0, 1.6]]) items.push({ kind: 'words', text: name, x: from + a, y: y + 7 + b, size: 21, font: 'hand', color: '#EAF4D0' });
    items.push({ kind: 'words', text: name, x: from, y: y + 7, size: 21, font: 'hand', color: INK });
  }
  for (const { point, item } of spots.slice(-9)) {
    const [x, y] = view.place(point);
    const art = STICKERS[item.species];
    if (!art || !inside([x, y])) continue;
    const size = 92 / Math.max(art.width, art.height);
    const [w, h] = [art.width * size, art.height * size];
    const spot = [
      [x - w / 2, y - h + 6],
      [x + 14, y - h / 2],
      [x - w - 14, y - h / 2],
      [x - w / 2, y + 12],
    ].find(([a, b]) => free(a, b, w, h) && inside([a + 4, b + 4]) && inside([a + w - 4, b + h - 4]));
    if (!spot) continue;
    taken.push({ x: spot[0], y: spot[1], w, h });
    items.push({ kind: 'sticker', id: item.species, x: spot[0], y: spot[1], w, h });
  }
  // Signs only go where nothing else is, on the roads.
  for (const { name, at } of signs) {
    const w = wide(name, 'bold', 12) + 14;
    if (!free(at[0] - w / 2, at[1] - 10, w, 19)) continue;
    taken.push({ x: at[0] - w / 2 - 14, y: at[1] - 24, w: w + 28, h: 48 });
    items.push({ kind: 'shape', d: soft(at[0] - w / 2, at[1] - 10, w, 19, 5), fill: '#1C6B45', line: '#FFFFFF', thick: 1.5 }, { kind: 'words', text: name, x: at[0], y: at[1] + 4, size: 12, font: 'bold', color: '#FFD04A', align: 'middle' });
  }
  const head = fit(title, 'funky', 58, 532, 1);
  items.push({ kind: 'words', text: head.lines[0] ?? '', x: 36, y: 74, size: head.size, font: 'funky', color: mix.big });
  const line = fit(under, 'hand', 27, 526, 1);
  items.push({ kind: 'words', text: line.lines[0] ?? '', x: 38, y: 106, size: line.size, font: 'hand', color: mix.small });
  return items;
}

// The whole park on one page, with every drive in its own colour.
export function parkItems(routes: (Route & { label: string })[], seen: Sighting[], mix: Mix, far: (km: number) => string): Item[] {
  const frame = { x: 20, y: 18, w: 250, h: 564 };
  const [xs, ys] = [BORDER.map((point) => point.x), BORDER.map((point) => point.y)];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min(frame.w / (right - left), frame.h / (bottom - top));
  const view: View = { ...frame, scale, place: ({ x, y }) => [frame.x + frame.w / 2 + (x - (left + right) / 2) * scale, frame.y + frame.h / 2 + (y - (top + bottom) / 2) * scale] };
  const park = `${trace(BORDER, view, 2)}z`;
  let roads = '';
  for (const road of ROADS) if (road.name) roads += trace(road.points, view, 5);
  const items: Item[] = [
    { kind: 'shape', d: park, fill: INK, line: INK, thick: 12 },
    { kind: 'shape', d: park, fill: '#CFE3A4', line: PAPER, thick: 5 },
    { kind: 'shape', d: roads, line: '#FFFFFF', thick: 1.8 },
  ];
  routes.forEach((route, i) => {
    const d = trace(route.points, view, 1);
    items.push({ kind: 'shape', d, line: INK, thick: 8 }, { kind: 'shape', d, line: LINES[i % LINES.length], thick: 4.6 });
  });
  for (const { point } of located(seen)) {
    const [x, y] = view.place(point);
    items.push({ kind: 'shape', d: ring(x, y, 4), fill: mix.pop, line: PAPER, thick: 1.5 });
  }
  const km = routes.reduce((sum, route) => sum + route.km, 0);
  const x = 300;
  const title = routes.length ? 'Our roads' : 'Our spots';
  const head = fit(title, 'funky', 54, 262, 1);
  items.push({ kind: 'words', text: title, x, y: 104, size: head.size, font: 'funky', color: mix.big, turn: -4, at: [x, 104] });
  if (km) {
    const total = fit(far(km), 'funky', 64, 262, 1);
    items.push({ kind: 'words', text: total.lines[0], x, y: 182, size: total.size, font: 'funky', color: mix.small });
    items.push({ kind: 'words', text: routes.length === 1 ? 'in one drive' : `in ${routes.length} drives`, x: x + 4, y: 212, size: 27, font: 'hand', color: mix.small });
  }
  routes.slice(0, 8).forEach((route, i) => {
    const y = 262 + i * 38;
    items.push({ kind: 'shape', d: `M${x + 4} ${y - 7}h30`, line: INK, thick: 14 }, { kind: 'shape', d: `M${x + 4} ${y - 7}h30`, line: LINES[i % LINES.length], thick: 9 });
    const text = fit(`${route.label}, ${far(route.km)}`, 'hand', 24, 215, 1, 13);
    items.push({ kind: 'words', text: text.lines[0], x: x + 50, y, size: text.size, font: 'hand', color: mix.small });
  });
  if (routes.length > 8) items.push({ kind: 'words', text: `and ${routes.length - 8} more`, x: x + 50, y: 262 + 8 * 38, size: 24, font: 'hand', color: mix.small });
  return items;
}
