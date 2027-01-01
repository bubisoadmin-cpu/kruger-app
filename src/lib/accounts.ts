// The accounts on this phone. One account is logged in at a time, and has its own sightings, ticks,
// trips, bingo and settings. Nothing leaves the phone: logging in on another phone needs an online
// service.
import { addingToBook, type Book } from '@/lib/books';
import type { Craft } from '@/lib/crafts';
import { forgetLock, hasPassword, isCode, isPassword, setPassword, waitFor } from '@/lib/locks';
import { isRecording } from '@/lib/location';
import { dropPhoto } from '@/lib/photo-files';
import type { Sighting } from '@/lib/sightings';
import { forgetSocial } from '@/lib/social-store';
import { createStore, forgetPerson, moveToPerson, newId, readFor, switchPerson, useWho, whoIsHere } from '@/lib/store';
import { looks, retire, withUsernames } from '@/lib/usernames';
import { addingPhotos, tripsIn, type SavedTrips } from '@/lib/trips';

export type Person = {
  id: string;
  username?: string; // unique: see usernames.ts
  name: string; // what they like to be called
  picture: string; // a species id
  photo?: string; // their own profile photo, instead of the animal
  bio?: string;
  hidden?: boolean; // a private profile: people have to ask before they can follow
  child?: boolean; // made for a child: always private, no messages, no Stays
  talk?: 'everyone' | 'followers' | 'nobody'; // who may write under their photos
  rank?: number; // their level, 1 to 6, for next to their username
  quiet?: boolean; // don't show the rank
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

export type Refused = { trouble: string };
const NOBODY = 'That username and password don’t belong together';
// Finds the account that goes with a username, however it was typed.
async function find(username: string) {
  await people.settled();
  const look = looks(username.trim().replace(/^@/, ''));
  return people.get().find((person) => looks(person.username ?? person.name) === look);
}
const wait = (id: string): Refused | undefined => (waitFor(id) ? { trouble: `Too many tries. Wait ${waitFor(id)} seconds, then try again` } : undefined);

// Gives back what went wrong, or nothing. An account from before there were passwords has none yet:
// `fresh` then says that one has to be chosen first.
export async function logIn(username: string, password: string): Promise<Refused | { fresh: true } | undefined> {
  const person = await find(username);
  if (!person) return { trouble: NOBODY };
  if (!(await hasPassword(person.id))) {
    await switchPerson(person.id);
    return { fresh: true };
  }
  const held = wait(person.id);
  if (held) return held;
  if (!(await isPassword(person.id, password))) return wait(person.id) ?? { trouble: NOBODY };
  await switchPerson(person.id);
}

// With the code that was written down: a new password, and a new code.
export async function resetPassword(username: string, code: string, password: string): Promise<Refused | { code: string }> {
  const person = await find(username);
  const wrong = { trouble: 'That username and code don’t belong together' };
  if (!person) return wrong;
  const held = wait(person.id);
  if (held) return held;
  if (!(await isCode(person.id, code))) return wait(person.id) ?? wrong;
  const next = await setPassword(person.id, password);
  await switchPerson(person.id);
  return { code: next };
}

// Older accounts get a username of their own the first time.
export async function tidyAccounts() {
  await people.settled();
  if (people.get().some((person) => !person.username)) people.set(withUsernames);
}
export const logOut = () => switchPerson('');

// Gives back the code to write down.
export async function addPerson(part: Omit<Person, 'id'>, password: string, keepWhatIsHere: boolean) {
  const person = { ...part, id: newId() };
  const code = await setPassword(person.id, password);
  if (keepWhatIsHere) await moveToPerson(person.id);
  people.set((old) => [...old, person]);
  await people.settled();
  await switchPerson(person.id);
  return code;
}

export function changePerson(id: string, part: Partial<Person>) {
  const before = people.get().find((person) => person.id === id)?.username;
  if (part.username && before && part.username !== before) retire(before, id);
  people.set((old) => old.map((person) => (person.id === id ? { ...person, ...part } : person)));
}

export async function deletePerson(id: string) {
  const [trips, sightings, crafts, books, colouring, parkReports] = await Promise.all([
    readFor<SavedTrips>(id, 'album'),
    readFor<Sighting[]>(id, 'sightings'),
    readFor<Craft[]>(id, 'crafts'),
    readFor<Book[]>(id, 'books'),
    readFor<{ added: string[] }>(id, 'colouring'),
    readFor<{ photos: string[] }[]>(id, 'park-reports'),
  ]);
  if (whoIsHere() === id) await switchPerson('');
  await forgetPerson(id);
  const leaving = people.get().find((person) => person.id === id);
  const own = leaving?.photo;
  retire(leaving?.username, id);
  forgetLock(id);
  people.set((old) => old.filter((person) => person.id !== id));
  const { forgetStays } = await import('@/lib/stays'); // loaded here, because it needs this file itself
  const photos = new Set([
    ...(await forgetStays(id)),
    ...(trips ? tripsIn(trips) : []).flatMap((trip) => trip.photos.map((photo) => photo.name)),
    ...(books ?? []).flatMap((book) => book.photos.map((photo) => photo.name)),
    ...(sightings ?? []).map((item) => item.photo),
    ...(crafts ?? []).filter((craft) => craft.ownPhoto).map((craft) => craft.photo),
    ...(colouring?.added ?? []),
    ...(parkReports ?? []).flatMap((one) => one.photos),
    own,
    ...forgetSocial(id),
  ]);
  for (const photo of photos) if (photo) await dropPhoto(photo);
}
