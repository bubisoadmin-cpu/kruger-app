// Lays out the whole trip book. Photos are spread over many kinds of pages: tilted prints, taped
// snapshots, circles, film strips and full pages, so no two next to each other look alike.
import { FACTS } from '@/constants/facts';
import { getSpecies } from '@/constants/species';
import { STICKERS } from '@/constants/stickers';
import { box, fit, ring, SIZE, soft, wide, type Item, type Page } from '@/lib/book/draw';
import { block, dice, INK, MIXES, PAPER, PRINT_NAMES, printed, star, tape, type Mix } from '@/lib/book/look';
import { metOn, numberItems, parkItems, routeItems, type Met, type Route } from '@/lib/book/routes';
import { clock, type Sighting } from '@/lib/sightings';
import type { AlbumPhoto } from '@/lib/trips';

export type BookDay = { key: string; number: number; date: string; note: string; photos: AlbumPhoto[]; sightings: Sighting[]; routes: Route[] };
export type BookContent = { title: string; when?: string; cover?: string; days: BookDay[]; extra: Route[]; seed: number };

type Tools = { random: () => number; mix: Mix };
const pickOne = <T,>(list: T[], random: () => number) => list[Math.floor(random() * list.length) % list.length];
const shape = (photo: AlbumPhoto) => photo.width / photo.height;

const said = (photo: AlbumPhoto) => photo.caption?.trim() ?? '';

// A paper print with a white edge, never cropped. Words go on the wide edge underneath.
function print(photo: AlbumPhoto, cx: number, cy: number, maxW: number, maxH: number, turn: number, edge = 12): Item[] {
  const words = said(photo);
  const foot = words ? 40 : edge;
  let [w, h] = [maxW - edge * 2, (maxW - edge * 2) / shape(photo)];
  if (h > maxH - edge - foot) [w, h] = [(maxH - edge - foot) * shape(photo), maxH - edge - foot];
  const [pw, ph] = [w + edge * 2, h + edge + foot];
  const [x, y] = [cx - pw / 2, cy - ph / 2];
  const at: [number, number] = [cx, cy];
  const items: Item[] = [
    { kind: 'shape', d: box(x + 6, y + 8, pw, ph), fill: INK, fade: 0.3, turn, at },
    { kind: 'shape', d: box(x, y, pw, ph), fill: '#FFFFFF', turn, at },
  ];
  // The photo turns round the middle of the print, not its own.
  const away = turned(cx, y + edge + h / 2, cx, cy, turn);
  items.push({ kind: 'photo', name: photo.name, x: away[0] - w / 2, y: away[1] - h / 2, w, h, turn });
  if (words) {
    const text = fit(words, 'hand', 25, w, 1, 13);
    items.push({ kind: 'words', text: text.lines[0], x: cx, y: y + ph - 13, size: text.size, font: 'hand', color: INK, align: 'middle', turn, at });
  }
  return items;
}
function turned(x: number, y: number, cx: number, cy: number, degrees: number): [number, number] {
  const a = (degrees * Math.PI) / 180;
  const [dx, dy] = [x - cx, y - cy];
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
}
const filled = (photo: AlbumPhoto, x: number, y: number, w: number, h: number, cut?: 'circle' | 'soft', turn?: number): Item => ({ kind: 'photo', name: photo.name, x, y, w, h, cut, turn });

// Words on a strip of coloured paper, over a photo.
function label(text: string, x: number, y: number, width: number, { mix }: Tools, turn = -3, align: 'start' | 'end' = 'start'): Item[] {
  if (!text) return [];
  const { size, lines } = fit(text, 'hand', 33, width - 36, 2, 15);
  const w = Math.max(...lines.map((line) => wide(line, 'hand', size))) + 36;
  const h = lines.length * size * 1.1 + 18;
  const left = align === 'end' ? x - w : x;
  const at: [number, number] = [left + w / 2, y - h / 2];
  return [
    block(left + 5, y - h + 6, w, h, INK, turn, 0.35),
    { ...block(left, y - h, w, h, mix.pop, turn) },
    ...lines.map((line, i): Item => ({ kind: 'words', text: line, x: left + w / 2, y: y - h + 9 + size * (0.8 + i * 1.1), size, font: 'hand', color: mix.popText, align: 'middle', turn, at })),
  ];
}

export function sticker(id: string, cx: number, cy: number, most: number, turn = 0): Item[] {
  const art = STICKERS[id];
  if (!art) return [];
  const scale = most / Math.max(art.width, art.height);
  return [{ kind: 'sticker', id, x: cx - (art.width * scale) / 2, y: cy - (art.height * scale) / 2, w: art.width * scale, h: art.height * scale, turn }];
}

type Layout = { name: string; count: number; fits?: (photos: AlbumPhoto[]) => boolean; full?: boolean; draw: (photos: AlbumPhoto[], tools: Tools) => Item[] };
const tall = (photo: AlbumPhoto) => shape(photo) < 0.95;
const flat = (photo: AlbumPhoto) => shape(photo) > 1.15;
const nearSquare = (photo: AlbumPhoto) => shape(photo) > 0.66 && shape(photo) < 1.52;
const bare = (photos: AlbumPhoto[]) => photos.every((photo) => nearSquare(photo) && !said(photo));
const words = (photos: AlbumPhoto[], from: number) => photos.slice(from).map(said).filter(Boolean).join(', ');

const LAYOUTS: Layout[] = [
  { name: 'whole', count: 1, full: true, fits: ([a]) => nearSquare(a), draw: ([a], tools) => [filled(a, 0, 0, SIZE, SIZE), ...label(said(a), 30, 566, 430, tools)] },
  {
    name: 'onePrint',
    count: 1,
    draw: ([a], { mix, random }) => {
      const turn = random() < 0.5 ? -4 : 4;
      return [{ kind: 'shape', d: star(300, 300, 290, 16, 0.8), fill: mix.pop }, ...print(a, 300, 300, 480, 500, turn, 16), tape(300, tall(a) ? 56 : 300 - Math.min(480 / shape(a), 500) / 2 + 4, 120, mix.big, turn - 3)];
    },
  },
  {
    name: 'band',
    count: 1,
    fits: ([a]) => shape(a) > 1.25 && shape(a) < 2.4,
    draw: ([a], tools) => {
      const h = Math.min(450, SIZE / shape(a));
      const y = (SIZE - h) / 2;
      return [block(0, y - 16, SIZE, h + 32, tools.mix.pop), filled(a, 0, y, SIZE, h), ...label(said(a), 570, y + h + 30, 420, tools, 2, 'end')];
    },
  },
  {
    name: 'moon',
    count: 1,
    fits: ([a]) => nearSquare(a),
    draw: ([a], tools) => [{ kind: 'shape', d: ring(312, 296, 262), fill: tools.mix.pop }, { kind: 'shape', d: ring(290, 306, 262), fill: PAPER }, filled(a, 40, 56, 500, 500, 'circle'), ...label(said(a), 40, 578, 430, tools)],
  },
  // Where prints overlap, only the ones on top can have words underneath.
  { name: 'twoPrints', count: 2, fits: ([a]) => !said(a), draw: ([a, b], { mix }) => [...print(a, 218, 190, 390, 345, -5), ...print(b, 382, 408, 390, 345, 4), tape(150, 32, 100, mix.pop, -14), ...(said(b) ? [] : [tape(500, 575, 100, mix.pop, -10)])] },
  {
    name: 'halves',
    count: 2,
    full: true,
    fits: (all) => all.every((a) => flat(a) && shape(a) < 2.3),
    draw: ([a, b], tools) => [filled(a, 0, 0, SIZE, 297), filled(b, 0, 303, SIZE, 297), ...label(words([a, b], 0), 300 - 170, 322, 400, tools, -2)],
  },
  { name: 'doors', count: 2, full: true, fits: (all) => all.every(tall), draw: ([a, b], tools) => [filled(a, 0, 0, 297, SIZE), filled(b, 303, 0, 297, SIZE), ...label(words([a, b], 0), 24, 572, 420, tools)] },
  {
    name: 'moonAndPrints',
    count: 3,
    fits: ([a, b]) => nearSquare(a) && !said(b),
    draw: ([a, b, c], { mix }) => [{ kind: 'shape', d: ring(216, 226, 206), fill: mix.pop }, filled(a, 22, 32, 388, 388, 'circle'), ...print(b, 448, 176, 262, 262, 6, 10), ...print(c, 372, 440, 330, 270, -4, 10), ...(said(a) ? label(said(a), 20, 560, 200, { mix, random: Math.random }) : [])],
  },
  {
    name: 'oneAndTwo',
    count: 3,
    full: true,
    fits: ([a, b, c]) => tall(a) && nearSquare(b) && nearSquare(c),
    draw: ([a, b, c], tools) => [filled(a, 0, 0, 337, SIZE), filled(b, 343, 0, 257, 297), filled(c, 343, 303, 257, 297), ...label(words([a, b, c], 0), 22, 574, 420, tools)],
  },
  { name: 'pile', count: 3, fits: ([a, b]) => !said(a) && !said(b), draw: ([a, b, c], { mix }) => [...print(a, 186, 180, 330, 320, -8), ...print(b, 414, 232, 330, 320, 7), ...print(c, 296, 430, 350, 310, -3), tape(300, 292, 84, mix.pop, 8)] },
  {
    name: 'window',
    count: 4,
    full: true,
    fits: (all) => all.every(nearSquare),
    draw: (all, tools) => [
      ...all.map((photo, i) => filled(photo, (i % 2) * 303, i > 1 ? 303 : 0, 297, 297)),
      { kind: 'shape', d: star(300, 300, 74), fill: tools.mix.pop },
      { kind: 'words', text: pickOne(['Wow!', 'Lekker!', 'Yebo!', 'Look!'], tools.random), x: 300, y: 312, size: 33, font: 'hand', color: tools.mix.popText, align: 'middle', turn: -10, at: [300, 300] },
      ...label(words(all, 0), 24, 578, 540, tools, -2),
    ],
  },
  {
    name: 'taped',
    count: 4,
    draw: (all, { mix, random }) =>
      all.flatMap((photo, i) => {
        const [x, y, turn] = [[156, 158, -6], [444, 146, 5], [150, 444, 4], [446, 440, -5]][i];
        const top = Math.min(136, 136 / shape(photo));
        return [...print(photo, x, y, 284, 284, turn + random() * 2, 10), tape(x, y - top + 4, 70, i % 2 ? mix.pop : mix.big, turn * 2)];
      }),
  },
  {
    name: 'bigAndThree',
    count: 4,
    fits: ([a, ...rest]) => flat(a) && rest.every((photo) => nearSquare(photo) && !said(photo)),
    draw: ([a, ...rest], tools) => [
      block(0, 0, SIZE, 372, tools.mix.pop),
      filled(a, 0, 0, SIZE, 360),
      ...rest.map((photo, i) => filled(photo, 24 + i * 190, 392, 172, 184, 'soft')),
      ...label(said(a), 24, 350, 420, tools),
    ],
  },
  {
    name: 'film',
    count: 6,
    fits: bare,
    draw: (all) =>
      [0, 1].flatMap((row): Item[] => {
        const cy = row ? 446 : 156;
        const turn = row ? 4 : -4;
        const at: [number, number] = [300, cy];
        let holes = '';
        for (let x = -30; x < 640; x += 26) holes += soft(x, cy - 124, 13, 15, 4) + soft(x, cy + 109, 13, 15, 4);
        return [
          { kind: 'shape', d: box(-60, cy - 134, 720, 268), fill: '#15101F', turn, at },
          { kind: 'shape', d: holes, fill: PAPER, turn, at },
          ...[0, 1, 2].map((i): Item => {
            const [x, y] = turned(98 + i * 202, cy, 300, cy, turn);
            return { ...(filled(all[row * 3 + i], x - 95, y - 98, 190, 196) as Extract<Item, { kind: 'photo' }>), turn };
          }),
        ];
      }),
  },
  {
    name: 'mosaic',
    count: 5,
    full: true,
    fits: (all) => nearSquare(all[0]) && all.slice(1).every(nearSquare),
    draw: ([a, b, c, d, e], tools) => [
      filled(a, 0, 0, 397, 397),
      filled(b, 403, 0, 197, 197),
      filled(c, 403, 203, 197, 194),
      filled(d, 0, 403, 297, 197),
      filled(e, 303, 403, 297, 197),
      ...label(words([a, b, c, d, e], 0), 26, 384, 360, tools),
    ],
  },
  {
    name: 'balls',
    count: 5,
    fits: bare,
    draw: (all, { mix }) =>
      ([[172, 172, 150], [446, 142, 116], [130, 452, 112], [356, 398, 140], [516, 316, 68]] as const).flatMap(([x, y, r], i): Item[] => [{ kind: 'shape', d: ring(x + 7, y + 8, r + 9), fill: INK, fade: 0.35 }, { kind: 'shape', d: ring(x, y, r + 9), fill: i % 2 ? mix.pop : PAPER }, filled(all[i], x - r, y - r, r * 2, r * 2, 'circle')]),
  },
  {
    name: 'nine',
    count: 9,
    fits: bare,
    draw: (all, { mix }) => all.flatMap((photo, i): Item[] => {
      const [x, y] = [24 + (i % 3) * 188, 24 + Math.floor(i / 3) * 188];
      return [block(x + 5, y + 6, 176, 176, i % 2 ? mix.pop : INK), filled(photo, x, y, 176, 176)];
    }),
  },
];

// Mirrors a page, so every layout has two faces. Words are never turned the wrong way round.
function flip(items: Item[]): Item[] {
  return items.map((item) => (item.kind === 'photo' ? { ...item, x: SIZE - item.x - item.w } : item));
}
const CAN_FLIP = ['oneAndTwo', 'doors', 'window'];

// Portrait photos go where there is height, wide ones where there is width: try a few orders.
function suited(layout: Layout, photos: AlbumPhoto[]) {
  if (!layout.fits || layout.fits(photos)) return photos;
  for (let i = 1; i < photos.length; i++) {
    const order = [...photos.slice(i), ...photos.slice(0, i)];
    if (layout.fits(order)) return order;
  }
}

function photoPages(photos: AlbumPhoto[], perPage: number, used: string[], nextMix: () => Mix, random: () => number): Omit<Page, 'key'>[] {
  const pages: Omit<Page, 'key'>[] = [];
  for (let i = 0; i < photos.length; ) {
    const left = photos.length - i;
    const choices = LAYOUTS.flatMap((layout) => {
      if (layout.count > left || used.slice(-3).includes(layout.name)) return [];
      const order = suited(layout, photos.slice(i, i + layout.count));
      if (!order) return [];
      const [before] = LAYOUTS.filter((one) => one.name === used[used.length - 1]);
      const weight = Math.exp(-Math.abs(layout.count - perPage) / 1.6) * (before?.count === layout.count ? 0.4 : 1) * (before?.full && layout.full ? 0.3 : 1);
      return [{ layout, order, weight }];
    });
    const all = choices.length ? choices : [{ layout: LAYOUTS.find((one) => one.name === 'onePrint')!, order: photos.slice(i, i + 1), weight: 1 }];
    let at = random() * all.reduce((sum, one) => sum + one.weight, 0);
    const { layout, order } = all.find((one) => (at -= one.weight) <= 0) ?? all[0];
    const mix = nextMix();
    let items = layout.draw(order, { random, mix });
    if (CAN_FLIP.includes(layout.name) && random() < 0.5 && !order.some(said)) items = flip(items);
    pages.push({ ground: layout.full ? PAPER : mix.ground, items: layout.full ? items : [printed(pickOne(PRINT_NAMES, random), mix.print), ...items] });
    used.push(layout.name);
    i += layout.count;
  }
  return pages;
}

const title = (text: string, x: number, y: number, size: number, color: string, turn = 0, at?: [number, number], align?: 'middle'): Item[] => [
  { kind: 'words', text, x: x + size * 0.05, y: y + size * 0.055, size, font: 'funky', color: INK, turn, at, align },
  { kind: 'words', text, x, y, size, font: 'funky', color, turn, at, align },
];

const small = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
export function factOf(id: string) {
  const { more, young, eats, age } = FACTS[id];
  const first = more ?? young ?? (age && `Lives ${small(age)}`);
  return [first, `Eats ${small(eats)}`].filter(Boolean).map((words) => words!.replace(/\.$/, '')).join('. ') + '.';
}

// Up to three cards: the photo you took or the animal cut out, its name, where, and something to remember.
function factItems(met: Met[], heading: string, mix: Mix): Item[] {
  const head = fit(heading, 'funky', 50, 532, 1);
  const items: Item[] = title(head.lines[0], 36, 72, head.size, mix.big);
  const h = Math.min(200, 484 / met.length - 12);
  const top = 98 + (490 - met.length * (h + 12)) / 2;
  met.forEach(({ number, item, name }, i) => {
    const y = top + i * (h + 12);
    const turn = i % 2 ? 0.7 : -0.7;
    items.push(block(40, y + 7, 526, h, INK, turn, 0.35), block(34, y, 526, h, PAPER, turn));
    const art = STICKERS[item.species];
    const cx = 34 + h * 0.56;
    if (item.photo) items.push({ kind: 'shape', d: ring(cx, y + h / 2, h * 0.44), fill: mix.pop }, filled({ name: item.photo, width: 1, height: 1, at: 0 }, cx - h * 0.4, y + h * 0.1, h * 0.8, h * 0.8, 'circle'));
    else if (art) items.push({ kind: 'shape', d: ring(cx, y + h / 2, h * 0.42), fill: mix.pop }, ...sticker(item.species, cx, y + h / 2, h * 0.92, i % 2 ? 4 : -4));
    const x = item.photo || art ? 34 + h * 1.12 : 60;
    const width = 548 - x;
    items.push(...numberItems(number, x + 13, y + 27, 13, mix));
    const label = fit(name, 'funky', 28, width - 34, 1, 15);
    items.push({ kind: 'words', text: label.lines[0], x: x + 34, y: y + 36, size: label.size, font: 'funky', color: INK });
    const place = fit([clock(item.at), item.place].filter(Boolean).join(', '), 'hand', 19, width, 1, 13);
    items.push({ kind: 'words', text: place.lines[0], x, y: y + 59, size: place.size, font: 'hand', color: '#7A5B4A' });
    // As large as the card allows, on however many lines that takes.
    const room = h - 72;
    const fact = [1, 2, 3, 4, 5, 6].map((lines) => fit(factOf(item.species), 'hand', Math.min(29, room / (lines * 1.02)), width, lines, 9)).reduce((a, b) => (b.size > a.size && !b.lines.some((line) => line.endsWith('…')) ? b : a));
    fact.lines.forEach((line, k) => items.push({ kind: 'words', text: line, x, y: y + 62 + fact.size * (0.95 + k * 1.02), size: fact.size, font: 'hand', color: INK }));
  });
  return items;
}

export const kindsSeen = (seen: Sighting[]) => {
  const most = new Map<string, number>();
  for (const { species, count } of seen) most.set(species, Math.max(count, most.get(species) ?? 0));
  return [...most].map(([id, count]) => ({ id, count, name: getSpecies(id)?.name ?? id }));
};

export function makePages(content: BookContent, far: (km: number) => string): Page[] {
  const random = dice(content.seed);
  const { days } = content;
  const photos = days.flatMap((day) => day.photos);
  const seen = days.flatMap((day) => day.sightings);
  const kinds = kindsSeen(seen);
  const cutOuts = kinds.filter(({ id }) => STICKERS[id]).map(({ id }) => id);
  const routes = [...days.flatMap((day) => day.routes.map((route) => ({ ...route, label: day.number ? `Day ${day.number}` : day.date }))), ...content.extra.map((route) => ({ ...route, label: route.name ?? 'Another drive' }))];

  // The colours go round in a fixed order from a random start, so neighbours always differ.
  let turn = Math.floor(random() * MIXES.length);
  const step = pickOne([2, 3, 4, 5], random);
  const nextMix = () => MIXES[(turn += step) % MIXES.length];
  const pattern = (mix: Mix) => printed(pickOne(PRINT_NAMES.filter((name) => name !== 'sun'), random), mix.print);
  const pages: Page[] = [];
  const add = (key: string, ground: string, items: Item[]) => pages.push({ key, ground, items });

  // ---- The cover
  {
    const mix = nextMix();
    const cover = photos.find((photo) => photo.name === content.cover) ?? photos[0];
    const items: Item[] = [printed('sun', mix.print)];
    if (cover) items.push({ kind: 'shape', d: star(300, 372, 236, 18, 0.86), fill: mix.pop }, { kind: 'shape', d: ring(300, 372, 196), fill: PAPER }, filled(cover, 116, 188, 368, 368, 'circle'));
    // As big as it can be, on one, two or three lines.
    const text = cover ? ([[1, 104], [2, 84], [3, 55]] as const).map(([lines, size]) => fit(content.title, 'funky', size, 510, lines, 24)).sort((a, b) => b.size - a.size)[0] : fit(content.title, 'funky', 120, 510, 4, 24);
    // Lines of about the same length look better than one lonely word at the end.
    for (let width = 490; cover && width > 200; width -= 15) {
      const tighter = fit(content.title, 'funky', text.size, width, text.lines.length, text.size);
      if (tighter.lines.some((line) => line.endsWith('…'))) break;
      text.lines = tighter.lines;
    }
    const lineHeight = text.size * 0.98;
    const startY = cover ? ([128, 90, 72][text.lines.length - 1]) : 300 - ((text.lines.length - 1) * lineHeight) / 2;
    items.push(...text.lines.flatMap((line, i) => title(line, 300, startY + i * lineHeight, text.size, mix.big, -4, [300, 120], 'middle')));
    cutOuts.slice(0, 2).forEach((id, i) => items.push(...sticker(id, i ? 494 : 112, i ? 478 : 492, 190, i ? 5 : -6)));
    if (content.when) items.push(...label(content.when, 300 - (wide(content.when, 'hand', 30) + 36) / 2, 588, 500, { mix, random }, -2));
    add('cover', mix.ground, items);
  }

  // ---- The trip in numbers
  const km = routes.reduce((sum, route) => sum + route.km, 0);
  const birds = kinds.filter(({ id }) => getSpecies(id)?.kind === 'bird').length;
  const facts = [
    { big: String(days.filter((day) => day.number).length), small: days.length === 1 ? 'day' : 'days', on: days.length > 1 },
    { big: far(km), small: 'on the road', on: km > 0 },
    { big: String(kinds.length - birds), small: kinds.length - birds === 1 ? 'kind of animal' : 'kinds of animals', on: kinds.length > birds },
    { big: String(birds), small: birds === 1 ? 'kind of bird' : 'kinds of birds', on: birds > 0 },
    { big: String(photos.length), small: photos.length === 1 ? 'photo' : 'photos', on: photos.length > 0 },
  ].filter((fact) => fact.on);
  if (facts.length > 2) {
    const show = facts.slice(0, 4);
    const items: Item[] = [];
    show.forEach((fact, i) => {
      const mix = MIXES[(turn + i * 2 + 1) % MIXES.length];
      const across = show.length === 3 && i === 2 ? 600 : 300;
      const [x, y] = [(i % 2) * 300, i > 1 ? 300 : 0];
      items.push(block(x, y, across, 300, mix.ground));
      const number = fit(fact.big, 'funky', 124, across - 50, 1);
      items.push(...title(number.lines[0], x + across / 2, y + (i > 1 ? 184 : 144), number.size, mix.big, -5, [x + across / 2, y + (i > 1 ? 160 : 120)], 'middle'));
      items.push({ kind: 'words', text: fact.small, x: x + across / 2, y: y + (i > 1 ? 252 : 204), size: 33, font: 'hand', color: mix.small, align: 'middle' });
    });
    if (cutOuts.length) items.push(...sticker(cutOuts[cutOuts.length - 1], 300, 300, 150, 4));
    add('numbers', PAPER, items);
  }

  // ---- The whole park, when there is more than one drive
  if (routes.length > 1) {
    const mix = nextMix();
    add('park', mix.ground, [pattern(mix), ...parkItems(routes, seen, mix, far), ...(routes.length < 5 ? cutOuts.slice(-2).flatMap((id, i) => sticker(id, i ? 500 : 380, i ? 505 : 470, 165, i ? 5 : -5)) : [])]);
  }

  // ---- The days
  const perPage = Math.min(4.6, Math.max(2, photos.length / 16));
  const used: string[] = [];
  const told = new Set<string>(); // animals whose story is already in the book
  let side = 0;
  for (const day of days) {
    const mix = nextMix();
    const [first, ...rest] = day.photos;
    const animals = kindsSeen(day.sightings);
    const own = animals.filter(({ id }) => STICKERS[id]).map(({ id }) => id);
    const name = day.number ? `Day ${day.number}` : 'And also';
    const items: Item[] = [pattern(mix)];
    const note = day.note.trim();
    if (first) {
      const small = note.length > 130;
      items.push(...print(first, 330, small ? 412 : 372, small ? 440 : 480, small ? 330 : 400, day.number % 2 ? 3 : -3, 14));
      items.push(tape(330, small ? 262 : 178, 104, mix.pop, -5));
    }
    items.push(...title(name, 34, 104, 100, mix.big, -4, [34, 104]));
    const date = fit(day.date, 'hand', 32, 300, 1);
    items.push({ kind: 'words', text: date.lines[0], x: 40, y: 146, size: date.size, font: 'hand', color: mix.small, turn: -4, at: [34, 104] });
    let under = 210;
    if (note) {
      // Your own words, on a torn-out page.
      const long = note.length > 130;
      const w = first && !long ? 250 : 520;
      const text = fit(note, 'hand', first ? 30 : 40, w - 36, first ? (long ? 5 : 7) : own.length ? 7 : 9, 12);
      const h = text.lines.length * text.size * 1.12 + 30;
      under = 180 + h;
      const [x, y] = first ? (long ? [40, 168] : [22, 580 - h]) : [40, 180];
      items.push(block(x + 6, y + 7, w, h, INK, -2, 0.35), block(x, y, w, h, PAPER, -2));
      text.lines.forEach((line, i) => items.push({ kind: 'words', text: line, x: x + 18, y: y + 14 + text.size * (0.8 + i * 1.12), size: text.size, font: 'hand', color: INK, turn: -2, at: [x + w / 2, y + h / 2] }));
    }
    if (own.length && first) items.push(...sticker(own[0], 486, note.length > 130 ? 100 : 110, 178, 5));
    else if (own.length) own.slice(0, 2).forEach((id, i, { length }) => items.push(...sticker(id, length < 2 ? 330 : i ? 440 : 170, (under + 600) / 2, Math.min(300, 570 - under), i ? 5 : -5)));
    else if (animals.length && !first) items.push(...label(`We saw ${animals.slice(0, 3).map((one) => one.name.toLowerCase()).join(', ')}`, 60, 540, 480, { mix, random }));
    add(`day ${day.key}`, mix.ground, items);

    if (day.routes.length || day.sightings.some((item) => item.latitude !== undefined)) {
      const map = nextMix();
      const length = day.routes.reduce((sum, route) => sum + route.km, 0);
      const under = length ? `We drove ${far(length)}${own.length ? ' and look who we met' : ''}` : 'This is where we saw them';
      add(`route ${day.key}`, map.ground, [pattern(map), ...routeItems(day.routes, day.sightings, map, day.number ? `Day ${day.number}, our route`.replace(', our route', length ? ': our route' : ': who, where') : 'Our route', under, side++)]);
    }
    // Who they were: a card for each new animal of the day, with its number from the map.
    const fresh = metOn(day.sightings).filter(({ item }) => FACTS[item.species] && !told.has(item.species) && told.add(item.species));
    const stories = fresh.slice(0, 9);
    const perCard = Math.ceil(stories.length / Math.ceil(stories.length / 3));
    for (let i = 0; i < stories.length; i += perCard) {
      const map = nextMix();
      add(`facts ${day.key} ${i}`, map.ground, [pattern(map), ...factItems(stories.slice(i, i + perCard), day.number ? `Day ${day.number}: did you know?` : 'Did you know?', map)]);
    }
    photoPages(rest, perPage, used, nextMix, random).forEach((page, i) => add(`photos ${day.key} ${i}`, page.ground, page.items));
  }

  for (const route of content.extra) {
    const mix = nextMix();
    add(`extra ${route.id}`, mix.ground, [pattern(mix), ...routeItems([route], [], mix, route.name ?? 'Our route', far(route.km), side++)]);
  }

  // ---- Everyone we met
  const others = kinds.filter(({ id }) => !STICKERS[id]);
  const each = Math.ceil(cutOuts.length / Math.ceil(cutOuts.length / 9));
  for (let i = 0; i < cutOuts.length && kinds.length > 1; i += each) {
    const mix = nextMix();
    const here = kinds.filter(({ id }) => STICKERS[id]).slice(i, i + each);
    const items: Item[] = [pattern(mix), ...title(i ? 'And them' : 'We met', 300, 84, 76, mix.big, -3, [300, 70], 'middle')];
    const columns = here.length > 4 ? 3 : 2;
    const rows = Math.ceil(here.length / columns);
    const last = i + each >= cutOuts.length;
    const plus = last && others.length && others.length < 4 ? `Plus ${others.map(({ name, count }) => (count > 1 ? `${count} × ` : '') + name.toLowerCase()).join(', ')}` : '';
    const [w, h] = [560 / columns, (plus ? 430 : 460) / rows];
    if (plus) {
      const text = fit(plus, 'hand', 30, 540, 1, 13);
      items.push({ kind: 'words', text: text.lines[0], x: 300, y: 580, size: text.size, font: 'hand', color: mix.small, align: 'middle' });
    }
    here.forEach(({ id, count, name }, k) => {
      const inRow = Math.min(columns, here.length - Math.floor(k / columns) * columns);
      const x = 300 + ((k % columns) - (inRow - 1) / 2) * w;
      const y = 112 + (Math.floor(k / columns) + 0.5) * h;
      items.push(...sticker(id, x, y - 14, Math.min(w - 16, h - 40), (k % 3) * 4 - 4));
      const text = fit(count > 1 ? `${name} ×${count}` : name, 'hand', 27, w - 30, 1, 20);
      if (text.lines[0].endsWith('…')) Object.assign(text, fit(count > 1 ? `${name} ×${count}` : name, 'hand', 22, w - 30, 2, 13));
      const tag = Math.max(...text.lines.map((line) => wide(line, 'hand', text.size))) + 22;
      const high = text.lines.length * text.size * 0.95 + 8;
      const [turn, middle] = [k % 2 ? 2 : -2, y + h / 2 - 19];
      items.push(block(x - tag / 2, middle - high / 2, tag, high, mix.pop, turn));
      text.lines.forEach((line, row) => items.push({ kind: 'words', text: line, x, y: middle - high / 2 + 4 + text.size * (0.74 + row * 0.95), size: text.size, font: 'hand', color: mix.popText, align: 'middle', turn, at: [x, middle] }));
    });
    add(`met ${i}`, mix.ground, items);
  }
  if (others.length > (cutOuts.length && kinds.length > 1 ? 3 : 0)) {
    const mix = nextMix();
    const items: Item[] = [pattern(mix), ...title(cutOuts.length ? 'Also spotted' : 'We spotted', 300, 90, 66, mix.big, -3, [300, 80], 'middle')];
    const shown = others.slice(0, 24);
    const columns = shown.length > 8 ? 2 : 1;
    const rows = Math.ceil(shown.length / columns);
    const line = Math.min(86, 440 / rows);
    const top = 126 + (440 - rows * line) / 2;
    shown.forEach(({ name, count }, k) => {
      const text = fit(count > 1 ? `${name} ×${count}` : name, 'hand', line * 0.6, columns > 1 ? 236 : 470, 1, 12);
      const [x, y] = [columns > 1 ? (k < rows ? 154 : 446) : 300, top + (k % rows) * line];
      const w = wide(text.lines[0], 'hand', text.size) + line * 0.6;
      const [turn, h] = [k % 2 ? 1.6 : -1.6, line * 0.8];
      items.push(block(x - w / 2 + 4, y + 5, w, h, INK, turn, 0.35), block(x - w / 2, y, w, h, k % 3 ? PAPER : mix.pop, turn), { kind: 'words', text: text.lines[0], x, y: y + h / 2 + text.size * 0.25, size: text.size, font: 'hand', color: k % 3 ? INK : mix.popText, align: 'middle', turn, at: [x, y + h / 2] });
    });
    if (others.length > shown.length) items.push({ kind: 'words', text: `and ${others.length - shown.length} more`, x: 300, y: 590, size: 24, font: 'hand', color: mix.small, align: 'middle' });
    add('others', mix.ground, items);
  }

  // ---- The back
  {
    const mix = nextMix();
    const items: Item[] = [printed('sun', mix.print), { kind: 'shape', d: star(300, 300, 214, 18, 0.86), fill: mix.pop }];
    items.push({ kind: 'words', text: 'Hamba', x: 300, y: 290, size: 92, font: 'funky', color: mix.popText, align: 'middle', turn: -5, at: [300, 300] }, { kind: 'words', text: 'kahle', x: 300, y: 372, size: 92, font: 'funky', color: mix.popText, align: 'middle', turn: -5, at: [300, 300] });
    items.push({ kind: 'words', text: 'That’s Zulu for “go well”', x: 300, y: 566, size: 30, font: 'hand', color: mix.small, align: 'middle' });
    add('back', mix.ground, items);
  }
  return pages;
}
