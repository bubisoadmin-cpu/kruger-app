// Each person's own settings. The Settings screen changes them.
import type { Pace } from '@/lib/route';
import { createStore } from '@/lib/store';

export const SHORTCUTS = ['sighting', 'identify', 'plan', 'bingo', 'guide', 'sightings', 'map', 'trips', 'crossword', 'quiz', 'stays', 'community', 'report'] as const;
export type Shortcut = (typeof SHORTCUTS)[number];

export type Settings = {
  camp: string; // where drives start
  pace: Pace;
  spare: number; // minutes to be back before the gates close
  savePosition: boolean; // keep the GPS position with a sighting
  stayAwake: boolean; // keep the screen on while recording a trail
  miles: boolean; // distances in miles instead of kilometres
  buzz: boolean; // a small buzz when you tap
  halfDays: boolean; // 6:30 pm instead of 18:30
  animal: string; // the one on Home: a species, or '' for another one every day
  buttons: Shortcut[]; // the four on Home
  guide: 'all' | 'animals' | 'birds'; // what the Field Guide opens with
  mapDays: 0 | 1 | 7; // sightings on the map from how many days, 0 for all
  mapOthers: boolean; // sightings of other people on the map
  audience: 'everyone' | 'followers' | 'me'; // who sees a photo you share, unless you choose otherwise
  drawings: 'kids' | 'adults'; // the drawings to paint and colour
  badges: boolean; // say so when there is a new badge
};

const DEFAULTS: Settings = {
  camp: 'Skukuza',
  pace: 'slow',
  spare: 30,
  savePosition: true,
  stayAwake: true,
  miles: false,
  buzz: true,
  halfDays: false,
  animal: '',
  buttons: ['sighting', 'identify', 'plan', 'bingo'],
  guide: 'all',
  mapDays: 0,
  mapOthers: true,
  audience: 'everyone',
  drawings: 'kids',
  badges: true,
};

const store = createStore<Partial<Settings>>('settings', {});

// The first time the app is opened on this phone, it says hello and asks two questions.
export const welcomed = createStore('welcomed', false, true);

export const getSettings = (): Settings => ({ ...DEFAULTS, ...store.get() });
export const useSettings = (): Settings => ({ ...DEFAULTS, ...store.use() });
export const changeSettings = (part: Partial<Settings>) => store.set((old) => ({ ...old, ...part }));
