// Remembers things on the phone. Everything works with no signal and no account.
// Each store is one named list or setting. It is read once when the app starts, kept in
// memory, and written back every time it changes.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export function createStore<T>(name: string, initial: T) {
  let value = initial;
  let loaded = false;
  let changed = false;
  const listeners = new Set<() => void>();
  const tell = () => listeners.forEach((listener) => listener());

  const ready = (async () => {
    try {
      const saved = await AsyncStorage.getItem(name);
      // If something was added before loading finished, keep both.
      if (saved !== null) {
        const old = JSON.parse(saved) as T;
        value = changed && Array.isArray(old) && Array.isArray(value) ? ([...value, ...old] as T) : changed ? value : old;
        if (changed) save();
      }
    } catch {
      // Storage is blocked (some web pages do this): the app still works, but only until it is closed.
    }
    loaded = true;
    tell();
  })();

  function save() {
    AsyncStorage.setItem(name, JSON.stringify(value)).catch(() => {});
  }

  function set(update: T | ((old: T) => T)) {
    value = typeof update === 'function' ? (update as (old: T) => T)(value) : update;
    changed = true;
    if (loaded) save();
    else ready.then(save);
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
    ready,
    use: () => useSyncExternalStore(subscribe, get, () => initial),
    useLoaded: () => useSyncExternalStore(subscribe, () => loaded, () => false),
  };
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
