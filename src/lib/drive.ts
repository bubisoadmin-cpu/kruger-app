// The drive shown on the map, remembered until you clear it.
import type { Drive, Goal } from '@/lib/route';
import { createStore } from '@/lib/store';

export type SavedDrive = Drive & {
  from: string;
  backBy: string;
  to?: string; // when it goes to one place, instead of round and back
  goal?: Goal;
};
export const currentDrive = createStore<SavedDrive | null>('drive', null);
