// Remembers things on the phone. Everything works with no signal.
// Each store is one named list or setting. It is read once when the app starts, kept in
// memory, and written back every time it changes.
// Most stores are personal: each account on this phone has its own copy (see accounts.ts).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

// Some web pages may not save anything. There, things are kept in memory until the page closes.
const kept = new Map<string, string>();
type Disk = Pick<typeof AsyncStorage, 'getItem' | 'setItem' | 'removeItem'>;
const memory: Disk = {
  getItem: async (key) => kept.get(key) ?? null,
  setItem: async (key, text) => void kept.set(key, text),
  removeItem: async (key) => void kept.delete(key),
};
let disk: Disk = AsyncStorage;

let who = ''; // the account that is logged in, or nothing
const whoReady = (async () => {
  try {
    who = (await AsyncStorage.getItem('me')) ?? '';
  } catch {
    disk = memory;
  }
})();

const personal: { name: string; settle: () => Promise<unknown>; read: () => Promise<void> }[] = [];
const keyFor = (person: string, name: string) => (person ? `${person}/${name}` : name);

export function createStore<T>(name: string, initial: T, shared = false) {
  let value = initial;
  let loaded = false;
  let changed = false;
  let reading = 0;
  let saving: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>();
  const tell = () => listeners.forEach((listener) => listener());

  function save() {
    const key = shared ? name : keyFor(who, name);
    const text = JSON.stringify(value);
    saving = saving.then(() => disk.setItem(key, text)).catch(() => {});
  }

  async function read() {
    const turn = ++reading;
    value = initial;
    loaded = changed = false;
    tell();
    await whoReady;
    let saved: string | null = null;
    try {
      saved = await disk.getItem(shared ? name : keyFor(who, name));
    } catch {
      // Unreadable: start empty rather than not at all.
    }
    if (turn !== reading) return;
    if (saved !== null) {
      const old = JSON.parse(saved) as T;
      // If something was added before loading finished, keep both.
      value = changed && Array.isArray(old) && Array.isArray(value) ? ([...value, ...old] as T) : changed ? value : old;
    }
    loaded = true;
    if (changed) save();
    tell();
  }

  let ready = read();
  if (!shared)
    personal.push({
      name,
      settle: () => ready.then(() => saving),
      read: () => (ready = read()),
    });

  function set(update: T | ((old: T) => T)) {
    value = typeof update === 'function' ? (update as (old: T) => T)(value) : update;
    changed = true;
    if (loaded) save();
    tell();
  }

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const get = () => value;

  return {
    get,
    set,
    settled: () => ready.then(() => saving),
    use: () => useSyncExternalStore(subscribe, get, () => initial),
  };
}

// ---- Used by accounts.ts ----

const whoListeners = new Set<() => void>();
export const whoIsHere = () => who;
export const useWho = () =>
  useSyncExternalStore(
    (listener) => {
      whoListeners.add(listener);
      whoReady.then(listener);
      return () => whoListeners.delete(listener);
    },
    () => who,
    () => '',
  );

// Waits until everything is written, then opens the other person's things.
export async function switchPerson(next: string) {
  await Promise.all(personal.map((store) => store.settle()));
  who = next;
  await disk.setItem('me', next).catch(() => {});
  await Promise.all(personal.map((store) => store.read()));
  whoListeners.forEach((listener) => listener());
}

// Another person's list, for the leaderboard.
export async function readFor<T>(person: string, name: string): Promise<T | undefined> {
  try {
    const saved = await disk.getItem(keyFor(person, name));
    return saved === null ? undefined : (JSON.parse(saved) as T);
  } catch {
    return undefined;
  }
}

// Hands everything logged without an account to a new one.
export async function moveToPerson(person: string) {
  await Promise.all(personal.map((store) => store.settle()));
  for (const { name } of personal) {
    const saved = await disk.getItem(name).catch(() => null);
    if (saved === null) continue;
    await disk.setItem(keyFor(person, name), saved);
    await disk.removeItem(name);
  }
}

export const forgetPerson = (person: string) =>
  Promise.all(personal.map(({ name }) => disk.removeItem(keyFor(person, name)).catch(() => {})));

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
