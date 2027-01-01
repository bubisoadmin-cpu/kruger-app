// Jigsaws and paintings you've started, so you can carry on later.
import { inBasket } from '@/lib/basket';
import { dropPhoto } from '@/lib/photo-files';
import type { PictureRef } from '@/lib/picture';
import { createStore, newId } from '@/lib/store';

export type Craft = PictureRef & {
  id: string;
  kind: 'jigsaw' | 'paint' | 'colour';
  size: number; // pieces, or colours
  total?: number;
  done: number[];
  paints?: Record<number, string>; // colouring in: the colour you gave each shape
  at: number;
  drawn?: 'kids' | 'adults'; // painted on a drawing from the colouring books
  fine?: boolean; // for adults, with the detailed background. Paintings from before that keep their own
  ownPhoto?: boolean; // chosen only for this, so it is deleted with it
};

export const crafts = createStore<Craft[]>('crafts', []);

export function startCraft(craft: Pick<Craft, 'kind' | 'size' | 'photo' | 'species' | 'ownPhoto' | 'drawn'>) {
  const id = newId();
  crafts.set((old) => [{ ...craft, fine: craft.drawn === 'adults' || undefined, id, done: [], at: Date.now() }, ...old]);
  return id;
}

export const saveCraft = (id: string, part: Partial<Craft>) =>
  crafts.set((old) => old.map((craft) => (craft.id === id ? { ...craft, ...part, at: Date.now() } : craft)));

export function removeCraft(id: string) {
  const gone = crafts.get().find((craft) => craft.id === id);
  if (gone?.ownPhoto && gone.photo && !inBasket(gone.photo)) dropPhoto(gone.photo);
  crafts.set((old) => old.filter((craft) => craft.id !== id));
}

export const craftName = ({ kind, size }: Craft) => (kind === 'jigsaw' ? `${size}-piece jigsaw` : 'Painting');
export const craftRoute = ({ kind, id }: Craft) => ({ pathname: kind === 'jigsaw' ? '/jigsaw' : '/paint', params: { id } }) as const;
