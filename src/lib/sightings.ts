// The sightings you log. They stay on your phone until sharing is built.
import { toast } from '@/components/toast';
import { dropPhoto } from '@/lib/photo-files';
import { createStore, newId } from '@/lib/store';
import { timeText } from '@/lib/units';
import { dateText } from '@/lib/dates';

export type Sighting = {
  id: string;
  species: string;
  count: number;
  at: number; // when, in milliseconds
  latitude?: number;
  longitude?: number;
  place?: string; // the nearest road, or what the person typed
  note?: string;
  photo?: string;
  test?: boolean; // logged while trying bingo out in the preview, outside gate times
};

export const sightings = createStore<Sighting[]>('sightings', []);

export function addSighting(sighting: Omit<Sighting, 'id'>) {
  const id = newId();
  sightings.set((old) => [{ ...sighting, id }, ...old].sort((a, b) => b.at - a.at));
  return id;
}

export function removeSighting(id: string) {
  const gone = sightings.get().find((sighting) => sighting.id === id);
  if (gone?.photo) dropPhoto(gone.photo);
  sightings.set((old) => old.filter((sighting) => sighting.id !== id));
}

// Pass a new photo, or `photo: undefined` to take it away. The old file is thrown out.
export function changeSighting(id: string, part: Partial<Omit<Sighting, 'id'>>) {
  const old = sightings.get().find((sighting) => sighting.id === id);
  if (old?.photo && 'photo' in part && part.photo !== old.photo) dropPhoto(old.photo);
  sightings.set((all) => all.map((one) => (one.id === id ? { ...one, ...part } : one)).sort((a, b) => b.at - a.at));
}

// Takes it off the list at once, but keeps it a few seconds longer in case you press Undo.
export function deleteSighting(id: string) {
  const gone = sightings.get().find((sighting) => sighting.id === id);
  if (!gone) return;
  sightings.set((old) => old.filter((sighting) => sighting.id !== id));
  toast('Sighting deleted', {
    undo: () => sightings.set((old) => [gone, ...old].sort((a, b) => b.at - a.at)),
    otherwise: () => gone.photo && dropPhoto(gone.photo),
  });
}

export function ago(at: number, now = Date.now()) {
  const minutes = Math.round((now - at) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 60 * 24 && new Date(at).getDate() === new Date(now).getDate())
    return `${Math.round(minutes / 60)} h ago`;
  return dateText(at, { day: 'numeric', month: 'short' });
}

export const clock = (at: number) => {
  const time = new Date(at);
  return timeText(time.getHours() * 60 + time.getMinutes());
};
