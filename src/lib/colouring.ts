// The colouring book: every animal you photographed becomes a page of lines to colour in.
import { useMemo } from 'react';

import { FACTS } from '@/constants/facts';
import { getSpecies } from '@/constants/species';
import { factOf } from '@/lib/book/content';
import { box, fit, ring, soft, type Item, type Look, type Page } from '@/lib/book/draw';
import { marked } from '@/lib/book/mark';
import { block, INK, MIXES, PAPER, printed, star, tape } from '@/lib/book/look';
import { isDrawn } from '@/lib/drawings';
import { dropPhoto, keepPhoto } from '@/lib/photo-files';
import { HIGH, WIDE } from '@/lib/scenery';
import { sightings } from '@/lib/sightings';
import { createStore } from '@/lib/store';
import type { Chosen } from '@/lib/take-photo';
import { dateText } from '@/lib/dates';

type Settings = {
  title: string;
  left: string[]; // photos you took out
  added: string[]; // photos chosen from the phone, only for this book
} & Partial<Look>;
export const colouring = createStore<Settings>('colouring', { title: '', left: [], added: [] });

// Which of the four books it is: to colour in or to paint by number, for kids or for adults.
export const lookOf = ({ kind = 'colour', level = 'adults' }: Partial<Look>): Look => ({ kind, level });
export function useLook() {
  const { kind, level } = colouring.use();
  return useMemo(() => lookOf({ kind, level }), [kind, level]);
}
export const bookName = ({ kind }: Look) => (kind === 'numbers' ? 'Paint by number book' : 'Colouring book');

export type ColouringPhoto = { name: string; species?: string; at?: number; own?: boolean };

// All photos of your sightings, oldest first, and then the ones you added.
export function useColouringPhotos() {
  const seen = sightings.use();
  const { left, added } = colouring.use();
  return useMemo(() => {
    const all: ColouringPhoto[] = [
      ...seen.flatMap((item) => (item.photo ? [{ name: item.photo, species: item.species, at: item.at }] : [])).reverse(),
      ...added.map((name) => ({ name, own: true })),
    ];
    return { all, chosen: all.filter((photo) => !left.includes(photo.name)) };
  }, [seen, left, added]);
}

export const titleNow = (title: string) => title.trim() || 'My Kruger animals';
export const switchPhoto = (name: string) => colouring.set((old) => ({ ...old, left: old.left.includes(name) ? old.left.filter((one) => one !== name) : [...old.left, name] }));
export function dropAdded(name: string) {
  colouring.set((old) => ({ ...old, added: old.added.filter((one) => one !== name), left: old.left.filter((one) => one !== name) }));
  dropPhoto(name);
}
export async function addToColouring(chosen: Chosen[], onProgress: (done: number) => void) {
  let failed = 0;
  for (const [i, photo] of chosen.entries()) {
    onProgress(i + 1);
    try {
      const { name } = await keepPhoto(photo.uri);
      colouring.set((old) => ({ ...old, added: [...old.added, name] }));
    } catch {
      failed++;
    }
  }
  return failed;
}

const LINE = '#241A1C';
const WHITE = '#FFFFFF';
const day = (at: number) => dateText(at, { day: 'numeric', month: 'long' });

// An animal without a drawing of its own: your photo, and room to draw it yourself.
function drawItPage(photo: ColouringPhoto): Page {
  const name = getSpecies(photo.species)?.name;
  const head = fit(name ?? 'Mystery animal', 'funky', 50, 330, 2);
  const top = 92 - (head.lines.length - 1) * 22;
  return {
    key: photo.name,
    ground: WHITE,
    items: [
      { kind: 'photo', name: photo.name, x: 24, y: 24, w: 176, h: 176, cut: 'soft' },
      ...head.lines.map((text, i): Item => ({ kind: 'words', text, x: 396, y: top + i * head.size, size: head.size, font: 'funky', color: LINE, hollow: 3, align: 'middle' })),
      { kind: 'words', text: name ? 'Now you draw it! Look closely at your photo.' : 'Which animal is it? Draw it here.', x: 396, y: 172, size: 20, font: 'hand', color: LINE, align: 'middle' },
      { kind: 'shape', d: soft(24, 218, 552, 358, 18), fill: WHITE, line: LINE, thick: 3 },
    ],
  };
}

// One animal: the picture, its name in hollow letters, and something to remember.
export function animalPage(photo: { name?: string; species?: string; at?: number }, look: Look, key: string): Page {
  const species = getSpecies(photo.species);
  const numbers = look.kind === 'numbers';
  const items: Item[] = [
    { kind: 'drawing', id: photo.species!, look, x: 24, y: numbers ? 16 : 24, w: 552 },
  ];
  const words = (text: string, x: number, y: number, size: number, align: 'middle' | 'end' = 'middle') => items.push({ kind: 'words', text, x, y, size, font: 'hand', color: LINE, align });
  if (species) {
    // Your own photo beside the name shows the real colours. By number, the paints need the room.
    const own = !numbers && photo.name;
    const x = own ? 344 : 300;
    if (own) items.push({ kind: 'photo', name: photo.name!, x: 24, y: 464, w: 116, h: 116, cut: 'circle' }, { kind: 'shape', d: ring(82, 522, 58), line: LINE, thick: 2.4 });
    const name = fit(species.name, 'funky', numbers ? 44 : 60, own ? 410 : 520, 1);
    items.push({ kind: 'words', text: name.lines[0], x, y: numbers ? 545 : 516, size: name.size, font: 'funky', color: LINE, hollow: numbers ? 2 : 3, align: 'middle' });
    const write = (text: string) => fit(text, 'hand', numbers ? 18 : 21, own ? 410 : 530, numbers ? 1 : 2, 13);
    const long = write(FACTS[species.id] ? factOf(species.id, true) : species.clue);
    const fact = long.lines.at(-1)?.endsWith('…') ? write(species.clue) : long;
    fact.lines.forEach((line, i) => words(line, x, (numbers ? 571 : 544) + i * fact.size * 1.1, fact.size));
    if (photo.at && !numbers) words(`I saw it on ${day(photo.at)}`, 576, 592, 14, 'end');
  }
  return { key, ground: WHITE, items };
}

const STARS = ['leopard', 'elephant', 'lion', 'giraffe', 'zebra', 'cheetah', 'buffalo', 'wild-dog'];

export function colouringPages(photos: ColouringPhoto[], title: string, look: Look): Page[] {
  if (!photos.length) return [];
  const numbers = look.kind === 'numbers';
  const cover = MIXES[3];
  // The best known animal goes on the cover.
  const first = STARS.map((id) => photos.find((photo) => photo.species === id)).find(Boolean) ?? photos.find((photo) => isDrawn(photo.species)) ?? photos[0];
  const head = fit(titleNow(title), 'funky', 78, 520, 2);
  const line = head.size * 0.98;
  const top = 88 + (head.lines.length === 1 ? 10 : 0);
  const drawn = isDrawn(first.species);
  // Every animal has one page, however many photos you took of it.
  const each = photos.filter((photo, i) => !isDrawn(photo.species) || photos.findIndex((one) => one.species === photo.species) === i);
  // The cover: half of the picture is already coloured in.
  const [x, y, w, h] = [74, top + line * head.lines.length - 28, 452, 0];
  const tall = 548 - y - h;
  const half = `M${x + w * 0.56} ${y}H${x + w}V${y + tall}H${x + w * 0.4}z`;
  const span = Math.max(w, (tall * WIDE) / HIGH);
  const plain: Look = { kind: 'colour', level: look.level };
  const pages: Page[] = [
    {
      key: 'cover',
      ground: cover.ground,
      items: [
        printed('leopard', cover.print),
        ...head.lines.flatMap((text, i): Item[] => [
          { kind: 'words', text, x: 304, y: top + i * line + 4, size: head.size, font: 'funky', color: INK, align: 'middle' },
          { kind: 'words', text, x: 300, y: top + i * line, size: head.size, font: 'funky', color: cover.big, align: 'middle' },
        ]),
        block(x - 2, y + 8, w + 16, tall + 8, INK, 0, 0.35),
        block(x - 12, y - 8, w + 24, tall + 20, WHITE),
        ...(drawn
          ? ([
              { kind: 'drawing', id: first.species!, look: plain, x: x + w / 2 - span / 2, y, w: span, done: true, inside: box(x, y, w, tall) },
              { kind: 'drawing', id: first.species!, look: plain, x: x + w / 2 - span / 2, y, w: span, inside: half },
              { kind: 'shape', d: `M${x + w * 0.56} ${y}L${x + w * 0.4} ${y + tall}`, line: LINE, thick: 3 },
            ] as Item[])
          : ([{ kind: 'photo', name: first.name, x, y, w, h: tall }] as Item[])),
        { kind: 'shape', d: star(498, 520, 62), fill: cover.pop },
        { kind: 'words', text: numbers ? 'Paint' : 'Colour', x: 498, y: 516, size: 27, font: 'funky', color: cover.popText, align: 'middle', turn: -8 },
        { kind: 'words', text: 'me in!', x: 502, y: 541, size: 27, font: 'funky', color: cover.popText, align: 'middle', turn: -8 },
      ],
    },
    {
      key: 'name',
      ground: WHITE,
      items: [
        { kind: 'words', text: 'This book', x: 300, y: 120, size: 66, font: 'funky', color: LINE, hollow: 3, align: 'middle' },
        { kind: 'words', text: 'belongs to', x: 300, y: 186, size: 66, font: 'funky', color: LINE, hollow: 3, align: 'middle' },
        { kind: 'shape', d: 'M90 282H510', line: LINE, thick: 2.5, dash: [2, 8] },
        { kind: 'words', text: numbers ? 'Find the number, use the paint with that number' : 'Try out your pencils here', x: 300, y: 372, size: 27, font: 'hand', color: LINE, align: 'middle' },
        ...Array.from({ length: 10 }, (_, i): Item => ({ kind: 'shape', d: ring(108 + (i % 5) * 96, 432 + Math.floor(i / 5) * 92, 36), fill: WHITE, line: LINE, thick: 2.5 })),
      ],
    },
    ...each.map((photo) => (isDrawn(photo.species) ? animalPage(photo, look, photo.name) : drawItPage(photo))),
  ];
  // What they look like in real life, to compare.
  for (let i = 0; i < photos.length; i += 6) {
    const mix = MIXES[(i / 6) % MIXES.length];
    const items: Item[] = [printed('tracks', mix.print), { kind: 'words', text: 'The real colours', x: 300, y: 76, size: 52, font: 'funky', color: mix.big, align: 'middle' }];
    const some = photos.slice(i, i + 6);
    const [across, height] = some.length <= 2 ? [some.length, 300] : [some.length === 4 ? 2 : Math.min(3, some.length), some.length === 3 ? 260 : 190];
    const wide = across === 1 ? 420 : 540 / across - 14;
    some.forEach((photo, k) => {
      const row = Math.floor(k / across);
      const rows = Math.ceil(some.length / across);
      const inRow = Math.min(across, some.length - row * across);
      const cx = 300 + ((k % across) - (inRow - 1) / 2) * (wide + 14);
      const cy = 340 + (row - (rows - 1) / 2) * (height + 48);
      const turn = k % 2 ? 1.5 : -1.5;
      items.push(block(cx - wide / 2, cy - height / 2, wide, height + 26, PAPER, turn), { kind: 'photo', name: photo.name, x: cx - wide / 2 + 8, y: cy - height / 2 + 8, w: wide - 16, h: height - 16, turn });
      const name = fit(getSpecies(photo.species)?.name ?? 'Mystery animal', 'hand', 22, wide - 16, 1, 11);
      items.push({ kind: 'words', text: name.lines[0], x: cx, y: cy + height / 2 + 13, size: name.size, font: 'hand', color: INK, align: 'middle', turn, at: [cx, cy] });
      items.push(tape(cx, cy - height / 2, 58, mix.pop, turn * 2));
    });
    pages.push({ key: `real ${i}`, ground: mix.ground, items });
  }
  pages.push({
    key: 'end',
    ground: cover.ground,
    items: [printed('leopard', cover.print), { kind: 'shape', d: star(300, 300, 190), fill: cover.big }, { kind: 'words', text: 'Well done!', x: 300, y: 318, size: 62, font: 'funky', color: INK, align: 'middle', turn: -6 }],
  });
  return marked(pages);
}
