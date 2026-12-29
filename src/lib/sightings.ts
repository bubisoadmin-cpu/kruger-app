// The sightings you log. They stay on your phone until sharing is built.
import { dropPhoto } from '@/lib/photo-files';
import { createStore, newId } from '@/lib/store';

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

export function ago(at: number, now = Date.now()) {
  const minutes = Math.round((now - at) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 60 * 24 && new Date(at).getDate() === new Date(now).getDate())
    return `${Math.round(minutes / 60)} h ago`;
  return new Date(at).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
}

export const clock = (at: number) => {
  const time = new Date(at);
  return `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`;
};
