// What is chosen on the map, and asking for a place when the phone can't tell where you are.
import { router } from 'expo-router';
import { useSyncExternalStore } from 'react';

import { ask } from '@/components/message';
import type { Found } from '@/lib/find';
import { setPractice } from '@/lib/location';

let pick: Found | undefined;
const listeners = new Set<() => void>();
export function setPick(next?: Found) {
  pick = next;
  listeners.forEach((listener) => listener());
}
export const usePick = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => pick,
    () => undefined,
  );

// Opens the search to choose a starting place. `then` gets what was chosen.
let waiting: ((found: Found) => void) | undefined;
export function chooseStart(then: (found: Found) => void) {
  waiting = then;
  router.push({ pathname: '/search', params: { start: 'yes' } });
}
export function startChosen(found: Found) {
  const then = waiting;
  waiting = undefined;
  then?.(found);
}

// When you are not in the park, everything can still be tried from a place you choose.
export function askWhere(problem: string, then: () => void) {
  ask('Can’t see you in the park', `${problem}\n\nTo try this out, choose a place and the app will act as if you’re there.`, 'Choose a place', () =>
    chooseStart((found) => {
      setPractice({ name: found.name, point: found.point });
      then();
    }),
  );
}
