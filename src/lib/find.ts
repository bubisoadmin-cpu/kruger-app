// Finds a place or a road by its name, also when it is spelled a little wrong.
import { nearestPlace, PLACES, ROADS, type Place, type PlaceKind, type Point } from '@/lib/geo';
import type { Goal } from '@/lib/route';

export type Found = {
  id: string;
  name: string;
  kind: PlaceKind | 'road';
  detail: string;
  point: Point;
  lines?: Point[][]; // the road itself
  goal: Goal;
};

export const KIND_NAMES: Record<PlaceKind, string> = {
  camp: 'Rest camp',
  small: 'Small camp',
  gate: 'Entrance gate',
  picnic: 'Picnic site',
  water: 'Waterhole',
  view: 'Viewpoint',
  hide: 'Bird hide',
};

export const fromPlace = (place: Place): Found => {
  const near = ['camp', 'gate'].includes(place.kind) ? undefined : nearestPlace(place, ['camp']);
  return {
    id: `${place.kind}/${place.name}`,
    name: place.name,
    kind: place.kind,
    detail: KIND_NAMES[place.kind] + (near && near.km < 40 ? ` near ${near.place.name}` : ''),
    point: place,
    goal: { node: place.node },
  };
};

let all: Found[] | undefined;
export function everything(): Found[] {
  if (all) return all;
  const roads = [...new Set(ROADS.map((road) => road.name))].filter(Boolean);
  roads.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  all = [
    ...PLACES.map(fromPlace),
    ...roads.map((name): Found => {
      const parts = ROADS.filter((road) => road.name === name).sort((a, b) => b.length - a.length);
      const point = parts[0].points[parts[0].points.length >> 1];
      const total = parts.reduce((sum, road) => sum + road.length, 0);
      const tar = parts.reduce((sum, road) => sum + (road.tar ? road.length : 0), 0) > total / 2;
      return {
        id: `road/${name}`,
        name: `${name} road`,
        kind: 'road',
        detail: `${tar ? 'Tar (paved)' : 'Gravel (dirt)'} road near ${nearestPlace(point, ['camp'])!.place.name}`,
        point,
        lines: parts.map((road) => road.points),
        goal: { road: name },
      };
    }),
  ];
  return all;
}

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f’'`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

// How many letters are different, up to a limit.
function mistakes(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

const ORDER: Found['kind'][] = ['camp', 'gate', 'small', 'picnic', 'road', 'hide', 'view', 'water'];

export function find(words: string): Found[] {
  const text = plain(words);
  if (!text) return [];
  // "s 100", "road s100" and "H4-1" all find the road.
  const number = text.match(/^(?:road )?([hs]) ?(\d+)(?: (\d))?(?: road)?$/);
  const road = number && number[1] + number[2] + (number[3] ? ` ${number[3]}` : '');
  const scored: { item: Found; score: number }[] = [];
  for (const item of everything()) {
    const name = plain(item.name);
    let score = -1;
    if (item.kind === 'road') {
      const own = name.replace(' road', '');
      if (road) score = own === road ? 0 : own.startsWith(`${road} `) ? 1 : own.startsWith(road) ? 2 : -1;
    } else if (name.startsWith(text)) score = 1;
    else if (name.includes(` ${text}`)) score = 2;
    else if (text.length > 2 && name.includes(text)) score = 3;
    else if (text.length > 3 && plain(item.detail).includes(text)) score = 4;
    if (score >= 0) scored.push({ item, score });
  }
  if (!scored.length && text.length > 3)
    for (const item of everything()) {
      if (item.kind === 'road') continue;
      const score = Math.min(mistakes(text, plain(item.name)), mistakes(text, plain(item.name).slice(0, text.length)));
      if (score <= (text.length > 6 ? 3 : 2)) scored.push({ item, score });
    }
  return scored
    .sort((a, b) => a.score - b.score || ORDER.indexOf(a.item.kind) - ORDER.indexOf(b.item.kind))
    .slice(0, 40)
    .map(({ item }) => item);
}
