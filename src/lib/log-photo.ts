// Logs a sighting the moment there is a photo: no questions first. The place is added by itself when
// the phone knows it, and everything else can be filled in later.
import { router } from 'expo-router';

import { tell } from '@/components/message';
import { toast } from '@/components/toast';
import { getSpecies } from '@/constants/species';
import { anytime, bingoOpen, boardFor, canTest, parkDay, wonOn } from '@/lib/bingo';
import { buzz } from '@/lib/buzz';
import { bingoHours } from '@/lib/gates';
import { describe, insidePark, toMap } from '@/lib/geo';
import { whereAmI } from '@/lib/location';
import { keepPhoto } from '@/lib/photo-files';
import { getSettings } from '@/lib/settings';
import { addSighting, changeSighting, sightings } from '@/lib/sightings';
import { takePhoto } from '@/lib/take-photo';

type More = { count?: number; place?: string };

// Would a photo of this animal, taken now, win a square on today's board?
export function onBoard(species: string) {
  const day = parkDay();
  return bingoOpen() && boardFor(day).includes(species) && !wonOn(sightings.get(), day).has(species);
}

export async function logPhoto(species: string, photo: string, more: More = {}) {
  const at = Date.now();
  const square = onBoard(species);
  try {
    const kept = await keepPhoto(photo);
    const test = canTest() && anytime.get() && !bingoHours(at).isOpen;
    const id = addSighting({ species, count: more.count ?? 1, at, place: more.place, photo: kept.name, ...(test ? { test } : null) });
    buzz('done');
    toast(square ? 'Sighting loaded. Square won!' : 'Sighting loaded', {
      action: { label: 'Add details', run: () => router.push({ pathname: '/log', params: { id } }) },
    });
    if (!more.place) addPlace(id);
    return id;
  } catch {
    tell('That photo couldn’t be saved', `Try taking the photo of the ${getSpecies(species)?.name ?? 'animal'} again.`);
  }
}

async function addPlace(id: string) {
  const { fix } = await whereAmI();
  if (!fix) return;
  const point = toMap(fix.latitude, fix.longitude);
  const now = sightings.get().find((one) => one.id === id);
  // Not when you are outside the park, or were quicker and filled it in yourself.
  if (!insidePark(point) || !now || now.place || now.latitude !== undefined) return;
  changeSighting(id, { place: describe(point), ...(getSettings().savePosition ? fix : null) });
}

// The camera first, then which animal it was. Call it straight from the press of a button.
let fresh: string | undefined;
export const freshPhoto = () => fresh;

export async function startSighting(species?: string) {
  const photo = await takePhoto();
  if (!photo) return;
  if (species) return logPhoto(species, photo);
  fresh = photo;
  router.push('/log');
}

export async function askAboutPhoto() {
  const photo = await takePhoto();
  if (!photo) return;
  fresh = photo;
  router.push({ pathname: '/identify', params: { live: '1' } });
}
