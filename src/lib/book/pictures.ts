// Finds the address of every photo and sticker on a page.
import { Asset } from 'expo-asset';
import { useEffect, useState } from 'react';

import type { Item, Page } from '@/lib/book/draw';
import { photoUri } from '@/lib/photo-files';

type Picture = Extract<Item, { kind: 'photo' | 'sticker' }>;
export const keyOf = (item: Picture) => (item.kind === 'photo' ? item.name : `sticker ${item.id}`);
export const picturesOn = (page: Page) => [...new Map(page.items.flatMap((item) => (item.kind === 'photo' || item.kind === 'sticker' ? [[keyOf(item), item] as const] : []))).values()];

const known = new Map<string, string>();
export async function addressOf(item: Picture) {
  const key = keyOf(item);
  if (item.kind === 'photo') return photoUri(item.name);
  if (!known.has(key)) {
    const { STICKER_PICTURES } = await import('@/constants/sticker-pictures');
    const asset = Asset.fromModule(STICKER_PICTURES[item.id]);
    if (!asset.localUri) await asset.downloadAsync().catch(() => {});
    known.set(key, asset.localUri ?? asset.uri);
  }
  return known.get(key)!;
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
