// The trip album: photos you choose, sorted into days, next to what you saw and where you drove.
import { useMemo } from 'react';

import { dropPhoto, keepPhoto } from '@/lib/photo-files';
import { trails, type Trail } from '@/lib/location';
import { sightings, type Sighting } from '@/lib/sightings';
import { createStore } from '@/lib/store';
import type { Chosen } from '@/lib/take-photo';

export type AlbumPhoto = { name: string; width: number; height: number; at: number; caption?: string };
export type Album = {
  title: string;
  cover?: string;
  photos: AlbumPhoto[];
  notes: Record<string, string>; // one per day
};

export const album = createStore<Album>('album', { title: 'Our Kruger trip', photos: [], notes: {} });

const change = (part: Partial<Album>) => album.set((old) => ({ ...old, ...part }));
export const setTitle = (title: string) => change({ title });
export const setCover = (cover: string) => change({ cover });
export const setNote = (day: string, note: string) =>
  album.set((old) => ({ ...old, notes: { ...old.notes, [day]: note } }));
export const setCaption = (name: string, caption: string) =>
  album.set((old) => ({
    ...old,
    photos: old.photos.map((photo) => (photo.name === name ? { ...photo, caption } : photo)),
  }));

export function removePhoto(name: string) {
  album.set((old) => ({
    ...old,
    cover: old.cover === name ? undefined : old.cover,
    photos: old.photos.filter((photo) => photo.name !== name),
  }));
  dropPhoto(name);
}

// Copies the chosen photos in two at a time, so hundreds of photos don't fill the phone's memory.
// Each one is saved as it is ready: nothing is lost if you leave halfway.
let adding = 0;
export const addingPhotos = () => adding > 0;

export async function addPhotos(chosen: Chosen[], onProgress: (done: number) => void) {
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
        const saved: AlbumPhoto = { ...kept, at: photo.at ?? start + index };
        album.set((old) => ({ ...old, photos: [...old.photos, saved].sort((a, b) => a.at - b.at) }));
      } catch {
        failed++;
      }
      onProgress(++done);
    }
  };
  adding++;
  try {
    await Promise.all([worker(), worker()]);
  } finally {
    adding--;
  }
  return failed;
}

export const dayKey = (at: number) => {
  const day = new Date(at);
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
};

export type AlbumDay = {
  key: string;
  number: number;
  date: string;
  photos: AlbumPhoto[];
  sightings: Sighting[];
  trails: Trail[];
  note: string;
};

export function buildDays(from: Album, seen: Sighting[], driven: Trail[]): AlbumDay[] {
  const days = new Map<string, AlbumDay>();
  const day = (at: number) => {
    const key = dayKey(at);
    let found = days.get(key);
    if (!found) {
      const date = new Date(at).toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      found = { key, number: 0, date, photos: [], sightings: [], trails: [], note: from.notes[key] ?? '' };
      days.set(key, found);
    }
    return found;
  };
  for (const photo of from.photos) day(photo.at).photos.push(photo);
  for (const sighting of seen) day(sighting.at).sightings.push(sighting);
  for (const trail of driven) if (trail.km > 0.5 && !trail.practice) day(trail.start).trails.push(trail);
  const sorted = [...days.values()].sort((a, b) => a.key.localeCompare(b.key));
  sorted.forEach((one, index) => {
    one.number = index + 1;
  });
  return sorted;
}

export function useDays() {
  const from = album.use();
  const seen = sightings.use();
  const driven = trails.use();
  return useMemo(() => buildDays(from, seen, driven), [from, seen, driven]);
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
