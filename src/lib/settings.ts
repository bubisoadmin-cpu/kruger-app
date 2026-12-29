// Each person's own settings. The Settings screen changes them.
import type { Pace } from '@/lib/route';
import { createStore } from '@/lib/store';

export type Settings = {
  camp: string; // where drives start
  pace: Pace;
  spare: number; // minutes to be back before the gates close
  savePosition: boolean; // keep the GPS position with a sighting
  stayAwake: boolean; // keep the screen on while recording a trail
  miles: boolean; // distances in miles instead of kilometres
  buzz: boolean; // a small buzz when you tap
};

const DEFAULTS: Settings = {
  camp: 'Skukuza',
  pace: 'slow',
  spare: 30,
  savePosition: true,
  stayAwake: true,
  miles: false,
  buzz: true,
};

const store = createStore<Partial<Settings>>('settings', {});

// The first time the app is opened on this phone, it says hello and asks two questions.
export const welcomed = createStore('welcomed', false, true);

export const getSettings = (): Settings => ({ ...DEFAULTS, ...store.get() });
export const useSettings = (): Settings => ({ ...DEFAULTS, ...store.use() });
export const changeSettings = (part: Partial<Settings>) => store.set((old) => ({ ...old, ...part }));
