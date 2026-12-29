// The drive shown on the map, remembered until you clear it.
import type { Drive, Goal } from '@/lib/route';
import { toast } from '@/components/toast';
import { createStore, newId } from '@/lib/store';

export type SavedDrive = Drive & {
  from: string;
  backBy: string;
  to?: string; // when it goes to one place, instead of round and back
  goal?: Goal;
};
export const currentDrive = createStore<SavedDrive | null>('drive', null);

// Drives you want to do again.
export type KeptDrive = SavedDrive & { id: string; at: number };
export const keptDrives = createStore<KeptDrive[]>('drives', []);

const same = (a: Drive, b: Drive) => a.km === b.km && a.points.length === b.points.length;
export const isKept = (list: KeptDrive[], drive: Drive) => list.some((one) => same(one, drive));
export function keepDrive(drive: SavedDrive) {
  if (isKept(keptDrives.get(), drive)) return;
  keptDrives.set((old) => [{ ...drive, id: newId(), at: Date.now(), backBy: '' }, ...old]);
  toast('Drive saved');
}
export function dropDrive(drive: KeptDrive) {
  keptDrives.set((old) => old.filter((one) => one.id !== drive.id));
  toast('Drive removed', { undo: () => keptDrives.set((old) => [drive, ...old]) });
}
