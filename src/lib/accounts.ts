// The accounts on this phone. Each person has their own sightings, ticks, trips, bingo and
// settings. Nothing leaves the phone: logging in on another phone needs an online service.
import { addingToBook, type Book } from '@/lib/books';
import type { Craft } from '@/lib/crafts';
import { isRecording } from '@/lib/location';
import { dropPhoto } from '@/lib/photo-files';
import type { Sighting } from '@/lib/sightings';
import { forgetSocial } from '@/lib/social-store';
import { createStore, forgetPerson, moveToPerson, newId, readFor, switchPerson, useWho, whoIsHere } from '@/lib/store';
import { addingPhotos, tripsIn, type SavedTrips } from '@/lib/trips';

export type Person = {
  id: string;
  name: string;
  picture: string; // a species id
  photo?: string; // their own profile photo, instead of the animal
  bio?: string;
  hidden?: boolean; // a private profile: people have to ask before they can follow
  child?: boolean; // made for a child: always private, no messages, no Stays
};

export const people = createStore<Person[]>('people', [], true);

export function useMe() {
  const who = useWho();
  return people.use().find((person) => person.id === who);
}

// Why you can't switch right now, if there is a reason.
export const busy = () =>
  isRecording()
    ? 'Your trail is still recording. Stop it on the map first.'
    : addingPhotos() || addingToBook()
      ? 'Your photos are still being added. Try again in a moment.'
      : undefined;

export const logIn = (id: string) => switchPerson(id);
export const logOut = () => switchPerson('');

export async function addPerson(part: Omit<Person, 'id'>, keepWhatIsHere: boolean) {
  const person = { ...part, id: newId() };
  if (keepWhatIsHere) await moveToPerson(person.id);
  people.set((old) => [...old, person]);
  await people.settled();
  await switchPerson(person.id);
}

export const changePerson = (id: string, part: Partial<Person>) =>
  people.set((old) => old.map((person) => (person.id === id ? { ...person, ...part } : person)));

export async function deletePerson(id: string) {
  const [trips, sightings, crafts, books, colouring] = await Promise.all([
    readFor<SavedTrips>(id, 'album'),
    readFor<Sighting[]>(id, 'sightings'),
    readFor<Craft[]>(id, 'crafts'),
    readFor<Book[]>(id, 'books'),
    readFor<{ added: string[] }>(id, 'colouring'),
  ]);
  if (whoIsHere() === id) await switchPerson('');
  await forgetPerson(id);
  const own = people.get().find((person) => person.id === id)?.photo;
  people.set((old) => old.filter((person) => person.id !== id));
  const { forgetStays } = await import('@/lib/stays'); // loaded here, because it needs this file itself
  const photos = new Set([
    ...(await forgetStays(id)),
    ...(trips ? tripsIn(trips) : []).flatMap((trip) => trip.photos.map((photo) => photo.name)),
    ...(books ?? []).flatMap((book) => book.photos.map((photo) => photo.name)),
    ...(sightings ?? []).map((item) => item.photo),
    ...(crafts ?? []).filter((craft) => craft.ownPhoto).map((craft) => craft.photo),
    ...(colouring?.added ?? []),
    own,
    ...forgetSocial(id),
  ]);
  for (const photo of photos) if (photo) await dropPhoto(photo);
}
