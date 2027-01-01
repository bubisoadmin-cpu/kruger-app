// What stands on the map: which animals, names and road signs there is room for.
import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

import { EDGES } from '@/components/map/edges';
import type { View3 } from '@/components/map/view';
import type { Figure } from '@/constants/figures';
import { PLACES, type Place, type PlaceKind, type Point } from '@/lib/geo';

export type Pin = Point & { id: string; photo: number; figure?: Figure; count?: number; label: string; faded?: boolean; example?: boolean };
export type Sign = Point & { key: string; name: string; tar: boolean };
export type Label = { place: Place; named: boolean };

export const FIGURE = { width: 76, height: 66 };

export const PLACE_ICONS: Record<PlaceKind, ComponentProps<typeof Ionicons>['name']> = {
  camp: 'home',
  small: 'bonfire',
  gate: 'enter',
  picnic: 'restaurant',
  water: 'water',
  view: 'telescope',
  hide: 'eye',
};
export const placeIcon = (kind: PlaceKind) => PLACE_ICONS[kind];

// Which names and signs fit on the screen: most important first, and a name is left out when it
// would cover another. It looks a bit further than the screen, so there are names while you slide.
export function chooseNames(view: View3, width: number, height: number, pins: Pin[]) {
  const { s } = view;
  const [w, h] = [width * 1.8, height * 1.8];
  const place = (point: Point) => [(point.x - view.cx) * s + w / 2, (point.y - view.cy) * s + h / 2];
  const taken: [number, number, number, number][] = [];
  const free = (x: number, y: number, bw: number, bh: number) => {
    if (x < 0 || y < 0 || x > w || y > h) return false;
    if (taken.some(([tx, ty, tw, th]) => Math.abs(tx - x) < (tw + bw) / 2 && Math.abs(ty - y) < (th + bh) / 2)) return false;
    taken.push([x, y, bw, bh]);
    return true;
  };
  for (const pin of pins) {
    const [x, y] = place(pin);
    taken.push([x, y - 24, 48, 52]);
  }
  const labels: Label[] = [];
  const show: PlaceKind[][] = [
    ['camp'],
    ['gate'],
    ...(s > 0.045 ? [['picnic', 'small'] as PlaceKind[]] : []),
    ...(s > 0.075 ? [['hide', 'view'] as PlaceKind[], ['water'] as PlaceKind[]] : []),
  ];
  for (const kinds of show)
    for (const item of PLACES) {
      if (!kinds.includes(item.kind)) continue;
      const [x, y] = place(item);
      const minor = item.kind === 'water' || item.kind === 'view';
      const wideName = item.name.length * (minor ? 6.4 : 7.6) + 30;
      const named = (!minor || s > 0.12) && free(x + wideName / 2 - 12, y, wideName, 24);
      if (named || free(x, y, 20, 20)) labels.push({ place: item, named });
    }
  const signs: Sign[] = [];
  if (s > 0.03) {
    const [halfX, halfY] = [w / 2 / s, h / 2 / s];
    const near = EDGES.filter(({ left, right, top, bottom }) => right > view.cx - halfX && left < view.cx + halfX && bottom > view.cy - halfY && top < view.cy + halfY);
    // One sign for about every screen's width of the same road.
    for (const { road } of near.sort((a, b) => b.road.length - a.road.length)) {
      if (!road.name || (s < 0.05 && !road.name.startsWith('H'))) continue;
      const middle = road.points[road.points.length >> 1];
      const [x, y] = place(middle);
      if (signs.some((sign) => sign.name === road.name && Math.hypot(sign.x - middle.x, sign.y - middle.y) * s < 210)) continue;
      if (free(x, y, road.name.length * 8 + 10, 20)) signs.push({ key: `${road.name}/${middle.x}/${middle.y}`, name: road.name, ...middle, tar: road.tar });
    }
  }
  return { labels, signs };
}

// Animals that would stand on top of a newer one become a small dot, until you zoom in.
export function inTheWay(s: number, pins: Pin[]) {
  const shown: Pin[] = [];
  const crowded = new Set<string>();
  for (let i = pins.length - 1; i >= 0; i--) {
    const pin = pins[i];
    if (shown.some((one) => Math.abs(one.x - pin.x) * s < 40 && Math.abs(one.y - pin.y) * s < 36)) crowded.add(pin.id);
    else shown.push(pin);
  }
  return crowded;
}
