// Every kind of animal and bird you have seen: from your sightings, or ticked by hand.
import { useMemo } from 'react';

import { sightings } from '@/lib/sightings';
import { createStore } from '@/lib/store';

const ticks = createStore<Record<string, boolean>>('ticks', {});

export function useSeen() {
  const logged = sightings.use();
  const ticked = ticks.use();
  return useMemo(() => {
    const seen = new Set(Object.keys(ticked).filter((id) => ticked[id]));
    for (const item of logged) seen.add(item.species);
    return seen;
  }, [logged, ticked]);
}

export const useTicked = (id: string) => Boolean(ticks.use()[id]);
export const setTick = (id: string, on: boolean) => ticks.set((old) => ({ ...old, [id]: on }));
