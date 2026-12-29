// The drive shown on the map, remembered until you clear it.
import type { Drive } from '@/lib/route';
import { createStore } from '@/lib/store';

export type SavedDrive = Drive & { from: string; backBy: string };
export const currentDrive = createStore<SavedDrive | null>('drive', null);
