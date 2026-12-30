// The elegant trip book: big quiet photos with room around them, Roman letters, and the colours of
// winter grass, river reeds and leadwood. Nothing is tilted and nothing shouts.
import { FACTS } from '@/constants/facts';
import { STICKERS } from '@/constants/stickers';
import { factOf, nextCount, photosPerPage, said, shape, starsOf, sumUp, type BookContent } from '@/lib/book/content';
import { box, fit, n, SIZE, type Item, type Page } from '@/lib/book/draw';
import { acacia, dice, grass, savanna, type Mix } from '@/lib/book/look';
import { parkItems, routeItems } from '@/lib/book/routes';
import { clock } from '@/lib/sightings';
import type { AlbumPhoto } from '@/lib/trips';

const [REED, LEADWOOD, RIVER, STRAW, BARK] = ['#E9E8DD', '#2B332C', '#5E6B55', '#B99B5F', '#443A30'];
const DAY: Mix = { ground: REED, print: '#DAD9CA', big: LEADWOOD, small: '#5B5A4C', pop: RIVER, popText: REED, fine: true };
const DUSK: Mix = { ground: LEADWOOD, print: '#374137', big: '#EFE7D0', small: '#C9C3AC', pop: STRAW, popText: LEADWOOD, fine: true };

const photo = (one: AlbumPhoto, x: number, y: number, w: number, h: number): Item => ({ kind: 'photo', name: one.name, x, y, w, h });
type Way = 'middle' | 'end';
const roman = (text: string, x: number, y: number, size: number, color: string, align?: Way): Item => ({ kind: 'words', text, x, y, size, font: 'roman', color, align });
const italic = (text: string, x: number, y: number, size: number, color: string, align?: Way): Item => ({ kind: 'words', text, x, y, size, font: 'italic', color, align });
const rule = (x: number, y: number, w: number, color: string): Item => ({ kind: 'shape', d: `M${n(x)} ${n(y)}h${n(w)}`, line: color, thick: 1 });
const captions = (some: AlbumPhoto[]) => [...new Set(some.map(said).filter(Boolean))].join(', ');
const under = (text: string, x: number, y: number, width: number, align?: Way): Item[] => {
  if (!text) return [];
  const line = fit(text, 'italic', 21, width, 1, 13);
  return [italic(line.lines[0], x, y, line.size, DAY.small, align)];
};
function animal(id: string, cx: number, foot: number, most: number): Item[] {
  const art = STICKERS[id];
  if (!art) return [];
  const scale = most / Math.max(art.width, art.height);
  return [{ kind: 'sticker', id, x: cx - (art.width * scale) / 2, y: foot - art.height * scale, w: art.width * scale, h: art.height * scale }];
}

// One photo is never cropped. Two or more share a tidy grid.
type Layout = { count: number; fits?: (some: AlbumPhoto[]) => boolean; draw: (some: AlbumPhoto[]) => Item[] };
const [M, GAP] = [46, 10]; // the edge of the page, and between photos
const wide = (one: AlbumPhoto) => shape(one) >= 1.1;
const LAYOUTS: Layout[] = [
  {
    count: 1,
    draw: ([a]) => {
      const text = said(a);
      const [mw, mh] = [SIZE - M * 2, SIZE - M * 2 - (text ? 26 : 0)];
      const w = Math.min(mw, mh * shape(a));
      const h = w / shape(a);
      const y = (SIZE - h - (text ? 30 : 0)) / 2;
      return [photo(a, (SIZE - w) / 2, y, w, h), ...under(text, 300, y + h + 30, 500, 'middle')];
    },
  },
  { count: 1, fits: ([a]) => shape(a) > 0.75 && shape(a) < 1.4 && !said(a), draw: ([a]) => [photo(a, 0, 0, SIZE, SIZE)] },
  { count: 2, fits: (all) => all.every(wide), draw: (all) => [photo(all[0], M, 34, 508, 252), photo(all[1], M, 34 + 252 + GAP, 508, 252), ...under(captions(all), M, 574, 508)] },
  { count: 2, fits: (all) => !all.some(wide), draw: (all) => [photo(all[0], M, 92, 249, 390), photo(all[1], M + 259, 92, 249, 390), ...under(captions(all), M, 516, 508)] },
  { count: 3, fits: ([a]) => wide(a), draw: (all) => [photo(all[0], 0, 0, SIZE, 352), photo(all[1], M, 352 + 30, 249, 166), photo(all[2], M + 259, 352 + 30, 249, 166), ...under(captions(all), M, 578, 508)] },
  { count: 3, fits: ([a]) => !wide(a), draw: (all) => [photo(all[0], M, 46, 300, 484), photo(all[1], M + 310, 46, 198, 237), photo(all[2], M + 310, 293, 198, 237), ...under(captions(all), M, 564, 508)] },
  { count: 4, draw: (all) => [...all.map((one, i) => photo(one, M + (i % 2) * 259, 40 + (i > 1 ? 253 : 0), 249, 243)), ...under(captions(all), M, 572, 508)] },
  { count: 5, fits: ([a]) => wide(a), draw: (all) => [photo(all[0], M, 40, 508, 290), ...all.slice(1).map((one, i) => photo(one, M + i * 129.5, 340, 119.5, 190)), ...under(captions(all), M, 564, 508)] },
  { count: 6, draw: (all) => [...all.map((one, i) => photo(one, M + (i % 2) * 259, 34 + Math.floor(i / 2) * 172, 249, 162)), ...under(captions(all), M, 576, 508)] },
  { count: 9, draw: (all) => [...all.map((one, i) => photo(one, M + (i % 3) * 172.7, 40 + Math.floor(i / 3) * 166, 162.7, 156)), ...under(captions(all), M, 566, 508)] },
  { count: 16, draw: (all) => all.map((one, i) => photo(one, M + (i % 4) * 129.5, M + Math.floor(i / 4) * 129.5, 119.5, 119.5)) },
];

function photoPages(photos: AlbumPhoto[], perPage: number, random: () => number) {
  const pages: Item[][] = [];
  let before: Layout | undefined;
  for (let i = 0; i < photos.length; ) {
    const left = photos.length - i;
    const goal = nextCount(left, perPage);
    const choices = LAYOUTS.flatMap((layout) => {
      if (layout.count > left) return [];
      // The first of the group decides the layout, so try each of them in front.
      const some = photos.slice(i, i + layout.count);
      const order = some.map((_, k) => [...some.slice(k), ...some.slice(0, k)]).find((one) => !layout.fits || layout.fits(one));
      return order ? [{ layout, order, weight: Math.exp(-Math.abs(layout.count - goal) / Math.max(0.55, perPage / 9)) * (layout === before ? 0.15 : 1) }] : [];
    });
    let at = random() * choices.reduce((sum, one) => sum + one.weight, 0);
    const { layout, order } = choices.find((one) => (at -= one.weight) <= 0) ?? choices[0];
    pages.push(layout.draw(order));
    before = layout;
    i += layout.count;
  }
  return pages;
}

export function elegantPages(content: BookContent, far: (km: number) => string): Page[] {
  const random = dice(content.seed);
  const { photos, seen, kinds, routes, cutOuts, km, birds, animals, cover } = sumUp(content);
  const pages: Page[] = [];
  const add = (key: string, { ground }: Mix, items: Item[]) => pages.push({ key, ground, items });
  const QUIET = { sun: STRAW, glow: '#4A5243', far: '#3B453B', near: '#1D231E' };

  // ---- The cover: one photo, one name
  {
    const items: Item[] = cover ? [photo(cover, 0, 0, SIZE, 404)] : savanna(330, 2, QUIET);
    if (!cover) items.push({ kind: 'shape', d: box(0, 404, SIZE, 196), fill: LEADWOOD });
    const name = fit(content.title, 'roman', 62, 508, 2, 22);
    // Two lines of about the same length look better.
    for (let width = 490; name.lines.length > 1 && width > 200; width -= 15) {
      const tighter = fit(content.title, 'roman', name.size, width, name.lines.length, name.size);
      if (tighter.lines.some((line) => line.endsWith('…'))) break;
      name.lines = tighter.lines;
    }
    const top = 404 + (196 - (name.lines.length * name.size * 1.08 + (content.when ? 38 : 0))) / 2;
    name.lines.forEach((line, i) => items.push(roman(line, 300, top + name.size * (0.8 + i * 1.08), name.size, DUSK.big, 'middle')));
    if (content.when) items.push(italic(content.when, 300, top + name.lines.length * name.size * 1.08 + 26, 26, STRAW, 'middle'));
    add('cover', DUSK, items);
  }

  // ---- The park, with every road you took
  if (km && routes.length > 1) {
    const items = parkItems(routes, seen, DAY, far);
    const sums = [[animals, animals === 1 ? 'animal' : 'animals'], [birds, birds === 1 ? 'bird' : 'birds'], [photos.length, 'photos']].filter(([count]) => count);
    const line = fit(sums.map(([count, word]) => `${count} ${word}`).join(', '), 'italic', 25, 262, 1, 14);
    if (routes.length < 7) items.push(rule(304, 536, 60, STRAW), italic(line.lines[0], 304, 566, line.size, DAY.small));
    add('park', DAY, items);
  }

  // ---- The days
  const perPage = photosPerPage(photos.length - content.days.length);
  let side = 0;
  for (const day of content.days) {
    const [first, ...rest] = day.photos;
    const note = day.note.trim();
    const items: Item[] = [];
    const high = first ? (note.length > 200 ? 330 : 404) : 0;
    if (first) items.push(photo(first, 0, 0, SIZE, high));
    else items.push({ kind: 'shape', d: grass(SIZE, 60, day.number + 2), fill: '#CFCDB8' }, { kind: 'shape', d: acacia(440, 592, 210), fill: '#CFCDB8' });
    const top = first ? high + 62 : 150;
    items.push(roman(day.number ? `Day ${day.number}` : 'And also', M, top, 46, DAY.big), italic(day.date, SIZE - M, top, 24, RIVER, 'end'), rule(M, top + 18, SIZE - M * 2, STRAW));
    if (note) {
      const text = fit(note, 'italic', first ? 23 : 32, 508, first ? Math.floor((SIZE - top - 40) / 24) : 8, 14);
      text.lines.forEach((line, i) => items.push(italic(line, M, top + 26 + text.size * (0.95 + i * 1.24), text.size, BARK)));
    }
    add(`day ${day.key}`, DAY, items);
    if (day.routes.length || day.sightings.some((item) => item.latitude !== undefined)) {
      const length = day.routes.reduce((sum, route) => sum + route.km, 0);
      add(`route ${day.key}`, DAY, routeItems(day.routes, day.sightings, DAY, length ? 'The road we took' : 'Where we met them', `${day.number ? `Day ${day.number}` : day.date}${length ? `, ${far(length)}` : ''}`, side++));
    }
    photoPages(rest, perPage, random).forEach((page, i) => add(`photos ${day.key} ${i}`, DAY, page));
  }
  for (const route of content.extra) add(`extra ${route.id}`, DAY, routeItems([route], [], DAY, route.name ?? 'The road we took', far(route.km), side++));

  // ---- Three to remember
  const stars = starsOf(content);
  if (stars.length) {
    const items: Item[] = [roman('To remember', M, 92, 46, DUSK.big), rule(M, 112, 508, STRAW)];
    const h = Math.min(150, 450 / stars.length);
    stars.forEach(({ item, name }, i) => {
      const y = 134 + i * h;
      if (item.photo) items.push({ kind: 'photo', name: item.photo, x: M, y, w: 150, h: h - 22 });
      else items.push(...animal(item.species, M + 75, y + h - 22, Math.min(150, (h - 22) * 1.2)));
      const head = fit(name, 'roman', 28, 336, 1, 15);
      items.push(roman(head.lines[0], 218, y + 24, head.size, DUSK.big));
      const place = fit([item.place, clock(item.at)].filter(Boolean).join(', '), 'italic', 18, 336, 1, 12);
      items.push(italic(place.lines[0], 218, y + 46, place.size, STRAW));
      if (FACTS[item.species]) {
        const fact = fit(factOf(item.species, true), 'italic', 21, 336, 3, 13);
        fact.lines.forEach((line, k) => items.push(italic(line, 218, y + 72 + k * fact.size * 1.16, fact.size, DUSK.small)));
      }
    });
    add('stars', DUSK, items);
  }

  // ---- Everyone we met: a list, like at the back of a field guide
  if (kinds.length > 1) {
    const shown = kinds.slice(0, 44);
    const columns = shown.length > 12 ? 2 : 1;
    const rows = Math.ceil(shown.length / columns);
    const art = cutOuts.length ? 150 : 0;
    const line = Math.min(34, (440 - art) / rows);
    const items: Item[] = [roman('We met', M, 92, 46, DAY.big), rule(M, 112, 508, STRAW)];
    shown.forEach(({ name, count }, i) => {
      const x = M + Math.floor(i / rows) * 264;
      const text = fit(name, 'italic', line * 0.72, columns > 1 ? 206 : 440, 1, 9);
      const y = 118 + ((i % rows) + 0.85) * line;
      items.push(italic(text.lines[0], x, y, text.size, BARK), roman(String(count), x + (columns > 1 ? 244 : 508), y, line * 0.55, RIVER, 'end'));
    });
    if (kinds.length > shown.length) items.push(italic(`and ${kinds.length - shown.length} more`, M, 118 + (rows + 0.85) * line, line * 0.6, RIVER));
    // The herd walks along the bottom of the page.
    const walk = cutOuts.slice(0, 4);
    walk.forEach((id, i) => items.push(...animal(id, 300 + (i - (walk.length - 1) / 2) * (500 / walk.length), 574, Math.min(138, 480 / walk.length))));
    if (walk.length) items.push({ kind: 'shape', d: grass(SIZE, 38, 4), fill: '#BDBBA2' });
    add('met', DAY, items);
  }

  add('back', DUSK, [...savanna(400, 5, QUIET), roman('Hamba kahle', 300, 130, 50, DUSK.big, 'middle'), italic('Go well, in Zulu', 300, 166, 24, STRAW, 'middle')]);
  return pages;
}
