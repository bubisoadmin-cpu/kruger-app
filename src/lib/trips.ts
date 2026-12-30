// Trips: albums of your photos, sorted into days, next to what you saw and where you drove.
import { useMemo } from 'react';

import { toast } from '@/components/toast';
import { trails, type Trail } from '@/lib/location';
import { dropPhoto, keepPhoto } from '@/lib/photo-files';
import { sightings, type Sighting } from '@/lib/sightings';
import { createStore, newId } from '@/lib/store';
import type { Chosen } from '@/lib/take-photo';

export type AlbumPhoto = { name: string; width: number; height: number; at: number; caption?: string; file?: string };
export type Trip = {
  id: string;
  title: string;
  // The first and last day, like "2026-12-29". Without them, the photos decide.
  from?: string;
  to?: string;
  cover?: string;
  photos: AlbumPhoto[];
  notes: Record<string, string>; // one per day
};

// Before there were several trips, the app kept one album in the same place.
type OldAlbum = Omit<Trip, 'id'>;
export type SavedTrips = { trips: Trip[] } | OldAlbum;

const store = createStore<SavedTrips>('album', { trips: [] });

export function tripsIn(saved: SavedTrips): Trip[] {
  if ('trips' in saved) return saved.trips;
  const used = saved.photos.length || Object.values(saved.notes).some(Boolean) || saved.title !== 'Our Kruger trip';
  return used ? [{ ...saved, id: 'first' }] : [];
}

export const getTrips = () => tripsIn(store.get());
export function useTrips() {
  const saved = store.use();
  return useMemo(() => tripsIn(saved), [saved]);
}
export const useTrip = (id: string | undefined) => useTrips().find((trip) => trip.id === id);

export const tripsRead = () => store.settled();
export const changeAll = (change: (old: Trip[]) => Trip[]) => store.set((old) => ({ trips: change(tripsIn(old)) }));
const change = (id: string, how: (old: Trip) => Trip) =>
  changeAll((old) => old.map((trip) => (trip.id === id ? how(trip) : trip)));

export function newTrip(trip: Pick<Trip, 'title' | 'from' | 'to'>) {
  const id = newId();
  changeAll((old) => [{ ...trip, id, photos: [], notes: {} }, ...old]);
  return id;
}
export const changeTrip = (id: string, part: Partial<Omit<Trip, 'id'>>) => change(id, (old) => ({ ...old, ...part }));
export function removeTrip(id: string) {
  const gone = getTrips().find((trip) => trip.id === id);
  changeAll((old) => old.filter((trip) => trip.id !== id));
  gone?.photos.forEach((photo) => dropPhoto(photo.name));
}
export const setNote = (id: string, day: string, note: string) =>
  change(id, (old) => ({ ...old, notes: { ...old.notes, [day]: note } }));
export const setCaption = (id: string, name: string, caption: string) =>
  change(id, (old) => ({ ...old, photos: old.photos.map((photo) => (photo.name === name ? { ...photo, caption } : photo)) }));

const byTime = (a: AlbumPhoto, b: AlbumPhoto) => a.at - b.at;
const withPhotos = (trip: Trip, more: AlbumPhoto[]) => ({ ...trip, photos: [...trip.photos, ...more].sort(byTime) });
const withoutPhotos = (trip: Trip, names: string[]) => ({
  ...trip,
  cover: trip.cover && names.includes(trip.cover) ? undefined : trip.cover,
  photos: trip.photos.filter((photo) => !names.includes(photo.name)),
});
const some = (count: number) => (count === 1 ? '1 photo' : `${count} photos`);

// The files are only thrown away once it's too late to press Undo.
export function removePhotos(id: string, names: string[]) {
  const before = getTrips().find((trip) => trip.id === id);
  if (!before) return;
  const gone = before.photos.filter((photo) => names.includes(photo.name));
  change(id, (old) => withoutPhotos(old, names));
  toast(`${some(gone.length)} removed`, {
    undo: () => change(id, (old) => ({ ...withPhotos(old, gone), cover: old.cover ?? before.cover })),
    otherwise: () => gone.forEach((photo) => dropPhoto(photo.name)),
  });
}

export function movePhotos(from: string, names: string[], to: string) {
  const trips = getTrips();
  const moved = trips.find((trip) => trip.id === from)?.photos.filter((photo) => names.includes(photo.name)) ?? [];
  const move = (away: string, there: string) =>
    changeAll((old) =>
      old.map((trip) => (trip.id === away ? withoutPhotos(trip, names) : trip.id === there ? withPhotos(trip, moved) : trip)),
    );
  move(from, to);
  toast(`${some(moved.length)} moved to ${trips.find((trip) => trip.id === to)?.title ?? 'the other trip'}`, { undo: () => move(to, from) });
}

// For photos with the wrong date, or no date at all.
export function setPhotoDay(id: string, names: string[], day: string) {
  const before = new Map(getTrips().find((trip) => trip.id === id)?.photos.map((photo) => [photo.name, photo.at]));
  const [year, month, date] = day.split('-').map(Number);
  const put = (when: (photo: AlbumPhoto) => number) =>
    change(id, (old) => ({
      ...old,
      photos: old.photos.map((photo) => (names.includes(photo.name) ? { ...photo, at: when(photo) } : photo)).sort(byTime),
    }));
  put((photo) => {
    const time = new Date(photo.at);
    return new Date(year, month - 1, date, time.getHours(), time.getMinutes(), time.getSeconds()).getTime();
  });
  toast(`${some(names.length)} moved to ${dayText(day)}`, { undo: () => put((photo) => before.get(photo.name) ?? photo.at) });
}

// Copies the chosen photos in two at a time, so hundreds of photos don't fill the phone's memory.
// Each one is saved as it is ready: nothing is lost if you leave halfway.
let adding = 0;
export const addingPhotos = () => adding > 0;

// The same photo chosen twice is only added once.
export async function addPhotos(id: string, all: Chosen[], onProgress: (done: number, of: number) => void) {
  const have = new Set(getTrips().find((trip) => trip.id === id)?.photos.map((photo) => `${photo.file}/${photo.at}`));
  const chosen = all.filter((photo) => !photo.file || !have.has(`${photo.file}/${photo.at}`));
  let next = 0;
  let done = 0;
  let failed = 0;
  const start = Date.now();
  const worker = async () => {
    while (next < chosen.length) {
      const index = next++;
      const photo = chosen[index];
      try {
        const kept = await keepPhoto(photo.uri);
        // Without a date, keep the order they were chosen in.
        const saved: AlbumPhoto = { ...kept, at: photo.at ?? start + index, file: photo.file };
        change(id, (old) => withPhotos(old, [saved]));
      } catch {
        failed++;
      }
      onProgress(++done, chosen.length);
    }
  };
  adding++;
  try {
    await Promise.all([worker(), worker()]);
  } finally {
    adding--;
  }
  return { failed, added: chosen.length - failed, twice: all.length - chosen.length };
}

export const dayKey = (at: number) => {
  const day = new Date(at);
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
};

const noon = (key: string) => {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
};
export const nextDay = (key: string, days = 1) => {
  const date = noon(key);
  date.setDate(date.getDate() + days);
  return dayKey(date.getTime());
};
const daysBetween = (from: string, to: string) => Math.round((noon(to).getTime() - noon(from).getTime()) / 86400000);
export const dayText = (key: string, long = false) =>
  noon(key).toLocaleDateString('en-ZA', long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long' });
export const weekdayText = (key: string) => noon(key).toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' });

// "27 to 29 December 2026"
export function rangeText(from: string, to: string) {
  const [a, b] = [noon(from), noon(to)];
  const month = (date: Date) => date.toLocaleDateString('en-ZA', { month: 'long' });
  const end = `${b.getDate()} ${month(b)} ${b.getFullYear()}`;
  if (from === to) return end;
  if (a.getFullYear() !== b.getFullYear()) return `${a.getDate()} ${month(a)} ${a.getFullYear()} to ${end}`;
  return a.getMonth() === b.getMonth() ? `${a.getDate()} to ${end}` : `${a.getDate()} ${month(a)} to ${end}`;
}

// The first and last day of a trip: the ones you chose, or else those of the photos.
const notedDays = (trip: Trip) => Object.keys(trip.notes).filter((key) => trip.notes[key].trim());
export function rangeOf(trip: Trip): { from: string; to: string } | undefined {
  if (trip.from) return { from: trip.from, to: trip.to ?? trip.from };
  // A day you wrote about counts too, so its words can never go missing.
  const keys = [...notedDays(trip), ...trip.photos.map((photo) => dayKey(photo.at))].sort();
  return keys.length ? { from: keys[0], to: keys[keys.length - 1] } : undefined;
}

export type AlbumDay = {
  key: string;
  number: number; // 0 for photos from outside the trip's dates
  date: string;
  photos: AlbumPhoto[];
  sightings: Sighting[];
  trails: Trail[];
  note: string;
};

export function buildDays(trip: Trip, seen: Sighting[], driven: Trail[]): AlbumDay[] {
  const range = rangeOf(trip);
  if (!range) return [];
  const days = new Map<string, AlbumDay>();
  const day = (key: string) => {
    let found = days.get(key);
    if (!found) {
      const inside = key >= range.from && key <= range.to;
      found = { key, number: inside ? daysBetween(range.from, key) + 1 : 0, date: dayText(key, true), photos: [], sightings: [], trails: [], note: trip.notes[key] ?? '' };
      days.set(key, found);
    }
    return found;
  };
  // With chosen dates, every day up to today has its page, even before there is anything on it.
  if (trip.from && daysBetween(range.from, range.to) < 31) {
    const today = dayKey(Date.now());
    for (let key = range.from; key <= range.to && key <= today; key = nextDay(key)) day(key);
  }
  notedDays(trip).forEach(day);
  for (const photo of trip.photos) day(dayKey(photo.at)).photos.push(photo);
  const during = (at: number) => {
    const key = dayKey(at);
    return key >= range.from && key <= range.to ? day(key) : undefined;
  };
  for (const sighting of [...seen].reverse()) during(sighting.at)?.sightings.push(sighting);
  for (const trail of [...driven].reverse()) if (trail.km > 0.5 && !trail.practice) during(trail.start)?.trails.push(trail);
  // The trip's own days first, then anything from other dates.
  return [...days.values()].sort((a, b) => Number(!a.number) - Number(!b.number) || a.key.localeCompare(b.key));
}

export function useTripDays(trip: Trip | undefined) {
  const seen = sightings.use();
  const driven = trails.use();
  return useMemo(() => (trip ? buildDays(trip, seen, driven) : []), [trip, seen, driven]);
}

// Days with sightings that aren't in any trip yet: the newest run of them, to suggest a trip.
export function looseDays(trips: Trip[], seen: Sighting[]) {
  const ranges = trips.flatMap((trip) => rangeOf(trip) ?? []);
  const loose = [...new Set(seen.map((item) => dayKey(item.at)))]
    .filter((key) => !ranges.some(({ from, to }) => key >= from && key <= to))
    .sort()
    .reverse();
  if (!loose.length) return undefined;
  let from = loose[0];
  for (const key of loose) if (daysBetween(key, from) <= 3) from = key;
  return { from, to: loose[0], count: seen.filter((item) => dayKey(item.at) >= from && dayKey(item.at) <= loose[0]).length };
}

// Fits photos into rows that all reach the same width, without cutting anything off.
export function rowsOf(photos: AlbumPhoto[], width: number, ideal: number, gap: number) {
  const rows: { height: number; photos: AlbumPhoto[] }[] = [];
  let row: AlbumPhoto[] = [];
  let shape = 0;
  for (const photo of photos) {
    row.push(photo);
    shape += photo.width / photo.height;
    const height = (width - gap * (row.length - 1)) / shape;
    if (height <= ideal) {
      rows.push({ height, photos: row });
      row = [];
      shape = 0;
    }
  }
  if (row.length) rows.push({ height: Math.min(ideal * 1.25, (width - gap * (row.length - 1)) / shape), photos: row });
  return rows;
}
