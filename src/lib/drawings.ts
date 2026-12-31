// The animals of the colouring and paint by number books, drawn as smooth lines. Each one loads only
// when a page needs it, and is put in a scene that suits it.
import { DRAWINGS } from '@/constants/drawings';
import { paintDots } from '@/lib/book/paints';
import { ring, soft, type Item, type Look, type Move, type Page, type Shape } from '@/lib/book/draw';
import { cover, DOT } from '@/lib/cover';
import { roomiest } from '@/lib/paint';
import { fineScene } from '@/lib/scenery-fine';
import { HIGH, PAINTS, sceneOf, WIDE, type Part } from '@/lib/scenery';

type Numbers = { colors: string[]; areas: string[]; spots: [x: number, y: number, room: number, color: number][] };
export type Animal = { box: [x: number, y: number, w: number, h: number]; body: string; lines: string; numbers: Numbers };
export type Drawing = { k: Animal; a: Animal };

export const isDrawn = (id: string | undefined) => Boolean(id && DRAWINGS[id]);

const LINE = '#241A1C';
const loaded = new Map<string, Promise<Drawing>>();
const load = (id: string) => {
  if (!loaded.has(id))
    loaded.set(id, DRAWINGS[id].load().then((file) => file.default).catch((problem) => {
      loaded.delete(id);
      throw problem;
    }));
  return loaded.get(id)!;
};

// The corners of an outline, close enough to tell what is behind the animal.
function cornersOf(d: string) {
  const loops: [number, number][][] = [];
  let [x, y, sx, sy] = [0, 0, 0, 0];
  for (const [, letter, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const v = (rest.match(/-?(\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    if (letter === 'M' || letter === 'm') {
      [x, y] = letter === 'M' ? [v[0], v[1]] : [sx + v[0], sy + v[1]];
      [sx, sy] = [x, y];
      loops.push([[x, y]]);
    } else if (letter === 'l' || letter === 'c') {
      const step = letter === 'l' ? 2 : 6;
      for (let i = 0; i + step <= v.length; i += step) {
        x += v[i + step - 2];
        y += v[i + step - 1];
        loops[loops.length - 1].push([x, y]);
      }
    } else [x, y] = [sx, sy];
  }
  return loops;
}
function insideOf(loops: [number, number][][]) {
  return (x: number, y: number) => {
    let within = false;
    for (const loop of loops)
      for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
        const [[ax, ay], [bx, by]] = [loop[i], loop[j]];
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) within = !within;
      }
    return within;
  };
}

// The picture for one page, and the paints it needs when it goes by number. `done` shows it painted.
export async function pictureOf(id: string, look: Look, x: number, y: number, w: number, done = false, inside?: string, plain = false): Promise<{ items: Item[]; paints: string[] }> {
  const { place, stand = 1, wide } = DRAWINGS[id];
  const kids = look.level === 'kids';
  const animal = (await load(id))[kids ? 'k' : 'a'];
  const numbers = look.kind === 'numbers';
  const size = w / WIDE;
  const seed = [...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);

  // Where the animal stands, as large as the page allows.
  const [bx, by, bw, bh] = animal.box;
  const feet = place === 'branch' || place === 'night' ? 330 : place === 'close' ? HIGH + 8 : place === 'water' ? 388 : 386;
  const fits = Math.min((WIDE * (wide ? 1.03 : 0.9)) / bw, Math.min((feet - 14) / (bh * stand), (place === 'close' ? HIGH : HIGH - 10) / bh));
  const left = (WIDE - bw * fits) / 2;
  const top = place === 'close' ? feet - bh * fits : Math.min(feet - bh * stand * fits, HIGH - 6 - bh * fits);
  const own: Move = [left - bx * fits, top - by * fits, fits];
  const ground = top + bh * stand * fits;
  const scene = kids || plain ? sceneOf(place, seed, kids, place === 'close' ? 386 : ground) : fineScene(place, seed, place === 'close' ? 386 : ground);
  const on = insideOf(cornersOf(animal.body));
  const covered = (px: number, py: number, r: number) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => on((px + a - own[0]) / fits, (py + b - own[1]) / fits));

  const move: Move = [x, y, size];
  const both: Move = [x + own[0] * size, y + own[1] * size, fits * size];
  const frame = inside ?? soft(x, y, w, HIGH * size, 14 * size);
  const thick = kids ? 3 : 1.7;
  const paints: string[] = [];
  const paintOf = (color: string) => {
    if (!paints.includes(color)) paints.push(color);
    return paints.indexOf(color) + 1;
  };
  const items: Item[] = [];
  const signs: Item[] = [];
  const shape = (part: Omit<Shape, 'kind' | 'inside'>) => items.push({ kind: 'shape', ...part, inside: frame });
  const number = (px: number, py: number, room: number, color: string) => {
    const text = String(paintOf(color));
    const letters = Math.max(kids ? 11 : 6.2, Math.min(kids ? 19 : 12, room * (text.length > 1 ? 1.05 : 1.35)));
    signs.push({ kind: 'words', text, x: x + px * size, y: y + (py + letters * 0.36) * size, size: letters * size, font: 'bold', color: '#5B5054', align: 'middle' });
  };
  const room = numbers && !done && !kids ? roomIn([...scene.behind, { d: animal.body, move: own }, ...scene.front]) : undefined;
  const draw = (parts: Part[], behind: boolean) => {
    for (const [i, { d, paint, line = 1, spots }] of parts.entries()) {
      const places = paint ? room?.[behind ? i : scene.behind.length + 1 + i] : undefined;
      // What is too thin for a number is painted already.
      const ready = done || (places && !places.length && paint !== 'cloud');
      shape({ d, fill: paint ? (ready ? PAINTS[paint] : '#FFFFFF') : undefined, line: line ? LINE : undefined, thick: thick * line, move });
      if (places && paint !== 'cloud') for (const [a, b, r] of places) {
        signs.push({ kind: 'shape', d: ring(a, b, Math.min(r - 0.6, 7.5)), fill: '#FFFFFF', move });
        number(a, b, r, PAINTS[paint!]);
      }
      if (!numbers || done || !paint || paint === 'cloud') continue;
      const spot = spots?.find(([a, b, r]) => !behind || !covered(a, b, r));
      if (spot) number(...spot, PAINTS[paint]);
    }
  };
  draw(scene.behind, true);
  const { colors, areas, spots } = animal.numbers;
  shape({ d: animal.body, fill: done ? colors[0] : '#FFFFFF', move: both, role: 'body' });
  if (done) areas.forEach((d, i) => shape({ d, fill: colors[i], line: colors[i], thick: 1.5, move: both }));
  else if (numbers) {
    areas.slice(1).forEach((d) => shape({ d, line: '#A79C9E', thick: (kids ? 1.6 : 0.9) / fits, move: both }));
    for (const [a, b, r, color] of spots) if (r * fits > (kids ? 5 : 3)) number(a * fits + own[0], b * fits + own[1], r * fits, colors[color]);
  }
  shape({ d: animal.lines, fill: LINE, move: both, role: 'lines' });
  draw(scene.front, false);
  // The edge of the picture.
  items.push(...signs);
  if (!inside) items.push({ kind: 'shape', d: frame, line: LINE, thick: 2.4 });
  return { items, paints };
}

// Where a number fits on each part of a picture, in every place where you can still see that part.
function roomIn(parts: { d: string; paint?: unknown; move?: Move }[]): [x: number, y: number, r: number][][] {
  const [width, height] = [Math.round(WIDE / DOT), Math.round(HIGH / DOT)];
  const top = new Int16Array(width * height).fill(-1);
  parts.forEach((part, i) => {
    if (part.paint || part.move) cover(top, width, height, part, i);
  });
  // Every place on its own.
  const place = new Int32Array(top.length).fill(-1);
  const of: number[] = [];
  for (let start = 0; start < top.length; start++) {
    if (top[start] < 0 || place[start] >= 0) continue;
    const dots = [start];
    place[start] = of.length;
    for (let k = 0; k < dots.length; k++) {
      const x = dots[k] % width;
      for (const [near, ok] of [[dots[k] - 1, x > 0], [dots[k] + 1, x < width - 1], [dots[k] - width, true], [dots[k] + width, true]] as const)
        if (ok && near >= 0 && near < top.length && place[near] < 0 && top[near] === top[start]) {
          place[near] = of.length;
          dots.push(near);
        }
    }
    of.push(top[start]);
  }
  const spots = roomiest(place, of.length, width, height);
  const found: [number, number, number][][] = parts.map(() => []);
  of.forEach((part, i) => found[part].push([spots[i].x * DOT, spots[i].y * DOT, spots[i].room * DOT]));
  // One number at least, and one more in every other place with plenty of room.
  return found.map((list) => list.sort((a, b) => b[2] - a[2]).filter(([, , r], i) => r > (i ? 7.5 : 5.6)));
}

// Changes the drawings on a page into shapes.
export async function withDrawings(page: Page): Promise<Page> {
  if (!page.items.some((item) => item.kind === 'drawing')) return page;
  const items: Item[] = [];
  for (const item of page.items) {
    if (item.kind !== 'drawing') items.push(item);
    else {
      const made = await pictureOf(item.id, item.look, item.x, item.y, item.w, item.done, item.inside);
      items.push(...made.items);
      if (made.paints.length && !item.inside) items.push(...paintDots(made.paints));
    }
  }
  return { ...page, items };
}
