// Finds the address of every photo, sticker and ink drawing on a page.
import { Asset } from 'expo-asset';
import { useEffect, useState } from 'react';

import type { Page, Picture } from '@/lib/book/draw';
import { inkFrom, inkPicture } from '@/lib/ink';
import { dotsOf } from '@/lib/paint';
import { photoUri } from '@/lib/photo-files';
import { pictureUri } from '@/lib/picture';

export const keyOf = (item: Picture) => (item.kind === 'photo' ? item.name : item.kind === 'ink' ? `ink ${item.photo ?? item.species}` : `sticker ${item.id}`);
export const picturesOn = (page: Page) => [...new Map(page.items.flatMap((item) => ('w' in item ? [[keyOf(item), item] as const] : []))).values()];

// Turns a photo into lines. On paper they are drawn sharper than on the screen.
async function drawInk(item: { photo?: string; species?: string }, longest: number) {
  const dots = await dotsOf(await pictureUri(item), longest);
  await new Promise((resolve) => setTimeout(resolve, 0)); // lets the screen show how far it is
  return inkPicture(inkFrom(dots.data, dots.width, dots.height, longest / 1000, true));
}

const known = new Map<string, string>();
export async function addressOf(item: Picture, forPaper = false) {
  const key = keyOf(item);
  if (item.kind === 'photo') return photoUri(item.name);
  if (item.kind === 'ink') {
    if (forPaper) return drawInk(item, 1280);
    if (!known.has(key)) known.set(key, await drawInk(item, 800));
    return known.get(key)!;
  }
  if (!known.has(key)) {
    const { STICKER_PICTURES } = await import('@/constants/sticker-pictures');
    const asset = Asset.fromModule(STICKER_PICTURES[item.id]);
    if (!asset.localUri) await asset.downloadAsync().catch(() => {});
    known.set(key, asset.localUri ?? asset.uri);
  }
  return known.get(key)!;
}

// Draws every page's lines beforehand, so turning the pages is quick. Says which ones didn't work.
export async function readyInk(pages: Page[], onProgress: (done: number, of: number) => void, stop: () => boolean) {
  const all = [...new Map(pages.flatMap(picturesOn).flatMap((item) => (item.kind === 'ink' ? [[keyOf(item), item] as const] : []))).values()];
  const failed: string[] = [];
  for (const [i, item] of all.entries()) {
    if (stop()) return failed;
    if (!known.has(keyOf(item))) onProgress(i + 1, all.length);
    await addressOf(item).catch(() => failed.push(item.photo ?? ''));
  }
  return failed;
}

export function usePictures(page: Page) {
  const [found, setFound] = useState<{ page: Page; map: Map<string, string> }>();
  useEffect(() => {
    let current = true;
    Promise.all(picturesOn(page).map(async (item) => [keyOf(item), await addressOf(item).catch(() => '')] as const)).then((list) => current && setFound({ page, map: new Map(list) }));
    return () => {
      current = false;
    };
  }, [page]);
  return found?.page === page ? found.map : undefined;
}
