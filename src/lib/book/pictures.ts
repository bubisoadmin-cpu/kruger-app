// Finds the address of every photo, sticker and ink drawing on a page.
import { Asset } from 'expo-asset';
import { useEffect, useState } from 'react';

import type { Page, Picture } from '@/lib/book/draw';
import { canDraw, draw } from '@/lib/drawer';
import { withDrawings } from '@/lib/drawings';
import { inkFrom, inkPicture } from '@/lib/ink';
import { numbered } from '@/lib/numbers';
import { dotsOf } from '@/lib/paint';
import { findAnimal, inked, penLines, type Dots, type Found, type PenDrawing } from '@/lib/pen';
import { photoUri } from '@/lib/photo-files';
import { pictureUri } from '@/lib/picture';

type InkItem = Extract<Picture, { kind: 'ink' }>;
const inkKey = ({ look, whole, photo, species }: InkItem) => `ink ${look.kind} ${look.level} ${whole ? 'whole ' : ''}${photo ?? species}`;
export const keyOf = (item: Picture) => (item.kind === 'photo' ? item.name : item.kind === 'ink' ? inkKey(item) : `sticker ${item.id}`);
export const picturesOn = (page: Page) => [...new Map(page.items.flatMap((item) => ('h' in item ? [[keyOf(item), item] as const] : []))).values()];

const breathe = () => new Promise((resolve) => setTimeout(resolve, 0)); // keeps the screen moving

// What was found in a photo. Finding it takes a few seconds, drawing it again doesn't.
const finds = new Map<string, Promise<{ found: Found; lines?: PenDrawing }>>();
const animals = new Map<string, Promise<Found>>(); // the same for all four books
async function look(item: InkItem, dots: Dots) {
  const whole = { x: 0, y: 0, w: dots.width, h: dots.height };
  // Without the engine (in Expo Go), or if it can't be loaded, the simpler way of drawing still works.
  const simple = { found: { from: whole, mask: new Float32Array(320 * 320).fill(1) } };
  if (!canDraw()) return simple;
  try {
    const key = `${item.whole ? 'whole ' : ''}${item.photo ?? item.species}`;
    if (!animals.has(key)) animals.set(key, findAnimal(dots, draw, item.whole));
    const found = await animals.get(key)!.catch((problem) => {
      animals.delete(key);
      throw problem;
    });
    await breathe();
    // By number, the lines only help to see the face, so a few are enough.
    return { found, lines: await penLines(dots, found, item.look.kind === 'numbers' ? 'kids' : item.look.level, draw) };
  } catch {
    return simple;
  }
}

const colours = new Map<string, string[]>();
// The paints of a page to paint by number, once it is drawn.
export const coloursOf = (item: InkItem) => colours.get(keyOf(item));

// Turns a photo into a page to colour in. On paper it is drawn sharper than on the screen.
async function drawInk(item: InkItem, longest: number) {
  const key = keyOf(item);
  const dots = await dotsOf(await pictureUri(item), 1300);
  await breathe();
  if (!finds.has(key)) finds.set(key, look(item, dots));
  const { found, lines } = await finds.get(key)!;
  await breathe();
  const width = Math.round(longest * Math.min(1, found.from.w / found.from.h));
  if (item.look.kind === 'numbers') {
    const page = numbered(dots, found, lines, item.look.level, width);
    colours.set(key, page.colors);
    return inkPicture(page.ink);
  }
  if (lines) return inkPicture(inked(lines, width));
  const few = await dotsOf(await pictureUri(item), 1000);
  return inkPicture(inkFrom(few.data, few.width, few.height, 1, true));
}

const known = new Map<string, string>();
const busy = new Map<string, Promise<string>>();
export async function addressOf(item: Picture, forPaper = false) {
  const key = keyOf(item);
  if (item.kind === 'photo') return photoUri(item.name);
  if (item.kind === 'ink') {
    if (forPaper) return drawInk(item, 1700);
    if (known.has(key)) return known.get(key)!;
    if (!busy.has(key)) busy.set(key, drawInk(item, 1000).finally(() => busy.delete(key)));
    const drawn = await busy.get(key)!;
    known.set(key, drawn);
    return drawn;
  }
  if (!known.has(key)) {
    const { STICKER_PICTURES } = await import('@/constants/sticker-pictures');
    const asset = Asset.fromModule(STICKER_PICTURES[item.id]);
    if (!asset.localUri) await asset.downloadAsync().catch(() => {});
    known.set(key, asset.localUri ?? asset.uri);
  }
  return known.get(key)!;
}

// The lines of the animal, to lay over the whole photo.
export const linesOf = (picture: Pick<InkItem, 'photo' | 'species'>) =>
  addressOf({ kind: 'ink', ...picture, whole: true, look: { kind: 'colour', level: 'adults' }, x: 0, y: 0, w: 1, h: 1 } as InkItem);

export const inksOn = (page: Page) => page.items.filter((item) => item.kind === 'ink');

// Draws the pages, two at a time, and says when each is there and whether it worked.
export async function drawPages(pages: Page[], onDrawn: (page: Page, worked: boolean) => void, stop: () => boolean) {
  let next = 0;
  const one = async () => {
    while (next < pages.length && !stop()) {
      const page = pages[next++];
      let worked = true;
      for (const item of inksOn(page)) await addressOf(item).catch(() => (worked = false));
      if (!stop()) onDrawn(page, worked);
    }
  };
  await Promise.all([one(), one()]);
}

// The page as it can be shown: with its drawings made into shapes, and the address of every picture.
export function usePictures(plain: Page) {
  const [found, setFound] = useState<{ plain: Page; page: Page; map: Map<string, string> }>();
  useEffect(() => {
    let current = true;
    (async () => {
      const page = await withDrawings(plain);
      const list = await Promise.all(picturesOn(page).map(async (item) => [keyOf(item), await addressOf(item).catch(() => '')] as const));
      if (current) setFound({ plain, page, map: new Map(list) });
    })();
    return () => {
      current = false;
    };
  }, [plain]);
  return found?.plain === plain ? found : { plain, page: plain, map: undefined };
}
