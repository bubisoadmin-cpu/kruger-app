// Trip books. A book is built from any mix of trips and photos chosen just for it, plus the drives
// and sightings of those days. Its pages are laid out again each time, so new photos turn up by
// themselves.
import { useEffect, useMemo, useState } from 'react';
import { Image } from 'react-native';

import { getSpecies } from '@/constants/species';
import { basket } from '@/lib/basket';
import type { BookLook } from '@/lib/book/make';
import type { BookContent, BookDay } from '@/lib/book/content';
import { keptDrives } from '@/lib/drive';
import { trails } from '@/lib/location';
import { dropPhoto, keepPhoto, photoUri } from '@/lib/photo-files';
import { sightings, type Sighting } from '@/lib/sightings';
import { createStore, newId } from '@/lib/store';
import type { Chosen } from '@/lib/take-photo';
import { buildDays, getTrips, rangeText, useTrips, type AlbumPhoto, type Trip } from '@/lib/trips';

export type Book = {
  id: string;
  title: string;
  at: number;
  trips: string[];
  photos: AlbumPhoto[]; // chosen for this book only
  drives: string[]; // saved drives to show as well
  seed: number;
  look?: BookLook; // bright unless you chose the elegant one
};
export const books = createStore<Book[]>('books', []);
// A book with nothing in it yet is only a start: it isn’t shown or counted, and it’s used again.
export const isFilled = (book: Book) => Boolean(book.trips.length || book.photos.length || book.drives.length);
export const useBook = (id: string | undefined) => books.use().find((book) => book.id === id);

const seed = () => Math.floor(Math.random() * 1e9);
export function newBook(part: Partial<Pick<Book, 'title' | 'trips'>> = {}) {
  const id = newId();
  books.set((old) => [{ title: '', trips: [], ...part, id, at: Date.now(), photos: [], drives: [], seed: seed() }, ...old.filter(isFilled)]);
  return id;
}
export const changeBook = (id: string, part: Partial<Omit<Book, 'id'>>) => books.set((old) => old.map((book) => (book.id === id ? { ...book, ...part } : book)));
export const shuffle = (id: string) => changeBook(id, { seed: seed() });
export function removeBook(id: string) {
  const gone = books.get().find((book) => book.id === id);
  books.set((old) => old.filter((book) => book.id !== id));
  basket.set((old) => old.filter((one) => one.book !== id));
  gone?.photos.forEach((photo) => dropPhoto(photo.name));
}
// The book of one trip: the one you made before, or a new one.
export const bookOfTrip = (trip: Trip) => books.get().find((book) => book.trips.length === 1 && book.trips[0] === trip.id && !book.photos.length)?.id ?? newBook({ title: trip.title, trips: [trip.id] });

export const titleOf = (book: Book, trips: Trip[] = getTrips()) => book.title.trim() || trips.find((trip) => book.trips.includes(trip.id))?.title || 'Our Kruger trip';

const byTime = (a: AlbumPhoto, b: AlbumPhoto) => a.at - b.at;

let busy = 0;
export const addingToBook = () => busy > 0;
// Two at a time, like in trips: each photo is safe as soon as it is copied.
export async function addToBook(id: string, all: Chosen[], onProgress: (done: number, of: number) => void) {
  const have = new Set(books.get().find((book) => book.id === id)?.photos.map((photo) => `${photo.file}/${photo.at}`));
  const chosen = all.filter((photo) => !photo.file || !have.has(`${photo.file}/${photo.at}`));
  const start = Date.now();
  let [next, done, failed] = [0, 0, 0];
  const worker = async () => {
    while (next < chosen.length) {
      const index = next++;
      const photo = chosen[index];
      try {
        const kept = await keepPhoto(photo.uri);
        const saved: AlbumPhoto = { ...kept, at: photo.at ?? start + index, file: photo.file };
        books.set((old) => old.map((book) => (book.id === id ? { ...book, photos: [...book.photos, saved].sort(byTime) } : book)));
      } catch {
        failed++;
      }
      onProgress(++done, chosen.length);
    }
  };
  busy++;
  try {
    await Promise.all([worker(), worker()]);
  } finally {
    busy--;
  }
  return { failed, added: chosen.length - failed, twice: all.length - chosen.length };
}

export function dropFromBook(id: string, names: string[]) {
  books.set((old) => old.map((book) => (book.id === id ? { ...book, photos: book.photos.filter((photo) => !names.includes(photo.name)) } : book)));
  names.forEach((name) => dropPhoto(name));
}

const sizes = new Map<string, { width: number; height: number }>();
async function measure(name: string) {
  const uri = await photoUri(name);
  if (!uri) return;
  // With callbacks, because the web version has no promise.
  await new Promise<void>((resolve) =>
    Image.getSize(
      uri,
      (width, height) => {
        if (width && height) sizes.set(name, { width, height });
        resolve();
      },
      () => resolve(),
    ),
  );
}

const withName = ({ species, count }: Sighting) => `${getSpecies(species)?.name ?? ''}${count > 1 ? ` ×${count}` : ''}`;

// Everything that goes in the book, day by day. `ready` once the shapes of all photos are known.
export function useBookContent(book: Book | undefined) {
  const trips = useTrips();
  const seen = sightings.use();
  const driven = trails.use();
  const kept = keptDrives.use();
  const [measured, setMeasured] = useState(0);

  const days = useMemo(() => {
    if (!book) return [];
    const found = new Map<string, BookDay>();
    const put = (trip: Trip, only: boolean) => {
      for (const day of buildDays(trip, seen, driven)) {
        if (only && !day.photos.length) continue; // loose photos: just the days they were taken
        if (!day.photos.length && !day.sightings.length && !day.trails.length && !day.note.trim()) continue;
        const old = found.get(day.key);
        const note = [old?.note, day.note.trim()].filter((words, i, list) => words && list.indexOf(words) === i).join(' ');
        found.set(day.key, {
          key: day.key,
          number: day.number || old?.number || 0,
          date: day.date,
          note,
          photos: [...(old?.photos ?? []), ...day.photos],
          sightings: day.sightings.length ? day.sightings : (old?.sightings ?? []),
          routes: day.trails.length ? day.trails.map(({ id, points, km }) => ({ id, points, km })) : (old?.routes ?? []),
        });
      }
    };
    const chosen = trips.filter((trip) => book.trips.includes(trip.id));
    chosen.forEach((trip) => put(trip, false));
    if (book.photos.length) put({ id: 'loose', title: '', photos: book.photos, notes: {} }, true);
    const list = [...found.values()].sort((a, b) => a.key.localeCompare(b.key));
    // One trip keeps its own day numbers. A mix is counted through.
    return chosen.length === 1 && !book.photos.length ? list : list.map((day, i) => ({ ...day, number: i + 1 }));
  }, [book, trips, seen, driven]);

  const taken = useMemo(() => days.flatMap((day) => day.sightings.filter((item) => item.photo).map((item) => item.photo!)), [days]);
  useEffect(() => {
    const missing = taken.filter((name) => !sizes.has(name));
    if (!missing.length) return;
    let current = true;
    Promise.all(missing.map((name) => measure(name).catch(() => {}))).then(() => current && setMeasured((old) => old + 1));
    return () => {
      current = false;
    };
  }, [taken]);

  const content = useMemo<BookContent | undefined>(() => {
    if (!book) return;
    const chosen = trips.filter((trip) => book.trips.includes(trip.id));
    // The photos you took of your sightings go in too, with the name of the animal.
    const full = days.map((day) => ({
      ...day,
      photos: [
        ...day.photos,
        ...day.sightings.flatMap((item): AlbumPhoto[] => {
          const size = item.photo && measured >= 0 ? sizes.get(item.photo) : undefined;
          return item.photo && size ? [{ ...size, name: item.photo, at: item.at, caption: withName(item) }] : [];
        }),
      ].sort(byTime),
    }));
    return {
      title: titleOf(book, trips),
      when: days.length ? rangeText(days[0].key, days[days.length - 1].key) : undefined,
      cover: chosen.map((trip) => trip.cover).find(Boolean),
      days: full,
      extra: kept.filter((drive) => book.drives.includes(drive.id)).map(({ id, points, km, from, to }) => ({ id, points, km, name: to ? `${from} to ${to}` : `From ${from}` })),
      seed: book.seed,
    };
  }, [book, trips, days, kept, measured]);
  return { content, days, ready: measured > 0 || !taken.length || taken.every((name) => sizes.has(name)) };
}
