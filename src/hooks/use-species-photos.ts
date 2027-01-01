import { useEffect, useState } from 'react';

import type { MorePhotos } from '@/constants/more-photos';
import type { Species } from '@/constants/species';
import { unpack, type Source } from '@/lib/unpack';

export type SpeciesPhoto = { source: Source; by: string; id: number };

// The list of extra photos is only read by a screen that shows them, so the app starts just as quickly.
let more: MorePhotos | undefined;
export function useMorePhotos() {
  const [list, setList] = useState(more);
  useEffect(() => {
    if (more) return;
    let current = true;
    import('@/constants/more-photos').then(({ MORE_PHOTOS }) => {
      more = MORE_PHOTOS;
      if (current) setList(more);
    });
    return () => {
      current = false;
    };
  }, []);
  return list;
}

// Every photo of one animal: the one you know from the rest of the app first.
export function useSpeciesPhotos(species: Species | undefined): SpeciesPhoto[] {
  const list = useMorePhotos();
  const id = species?.id ?? '';
  const [extra, setExtra] = useState<{ id: string; photos: SpeciesPhoto[] }>();
  useEffect(() => {
    let current = true;
    Promise.all((list?.[id] ?? []).map(async (photo) => ({ source: await unpack(photo.photo), by: photo.by, id: photo.photoId })))
      .then((photos) => current && setExtra({ id, photos }))
      .catch(() => {}); // no signal: the first photo is always there
    return () => {
      current = false;
    };
  }, [list, id]);
  if (!species) return [];
  return [{ source: species.photo, by: species.by, id: species.photoId }, ...(extra?.id === id ? extra.photos : [])];
}
