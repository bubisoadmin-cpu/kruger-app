// The daily crossword, made on the phone from the animals you saw that day.
import { getSpecies } from '@/constants/species';
import { ANIMAL_WORDS, ANY_BIRD, BIRD_WORDS, PARK_WORDS } from '@/constants/words';
import { gateTimes } from '@/lib/gates';
import type { Sighting } from '@/lib/sightings';
import { createStore } from '@/lib/store';
import { dayKey } from '@/lib/trips';

// Two levels: Bush walk has plain clues, Night drive has riddles and more words.
export type Level = 'walk' | 'night';
export const LEVELS: { level: Level; name: string; text: string }[] = [
  { level: 'walk', name: 'Bush walk', text: 'Clear clues' },
  { level: 'night', name: 'Night drive', text: 'Riddles, more words' },
];
export const crosswordLevel = createStore<Level>('crossword-level', 'walk');

export type Entry = { answer: string; clue: string; more?: string; x: number; y: number; down: boolean; number: number; about?: string };
export type Crossword = {
  day: string;
  level?: Level; // older ones have riddles
  width: number;
  height: number;
  entries: Entry[];
  letters: Record<number, string>; // what you filled in, by square
  helped: number[]; // squares that were given away
  hints?: Record<number, number>; // how many hints were asked for each word
  from: string[]; // the animals it was made of
  done?: boolean;
};
export const crosswords = createStore<Crossword[]>('crosswords', []);

type Word = { answer: string; clue: string; more?: string; about?: string; main?: boolean };

// The clue for this level. The other clue is the first hint.
const cluesOf = ([plain, riddle]: [string, string], level: Level) => (level === 'walk' ? { clue: plain, more: riddle } : { clue: riddle, more: plain });

function wordsFor(id: string, level: Level): Word[] {
  const species = getSpecies(id);
  if (!species) return [];
  const last = species.name.toLowerCase().split(' ').pop()!.split('-').pop()!.replace(/[^a-z]/g, '');
  const key = /bee-eater$/i.test(species.name) ? 'beeeater' : /go-away-bird$/i.test(species.name) ? 'goawaybird' : last === 'kites' ? 'kite' : last;
  const own = ANIMAL_WORDS[id] ?? BIRD_WORDS[key];
  const list: [string, { clue: string; more?: string }][] = own ? Object.entries(own).map(([answer, both]) => [answer, cluesOf(both, level)]) : [];
  // A bird without words of its own: its name, with what it looks like for a clue.
  const plain = last.toUpperCase();
  if (!own && plain.length > 3 && plain.length < 12 && !species.clue.toLowerCase().includes(last)) list.push([plain, { clue: species.clue }]);
  if (species.kind === 'bird' && list.length < 3) list.push(...Object.entries(ANY_BIRD).map(([answer, both]): [string, { clue: string; more?: string }] => [answer, cluesOf(both, level)]));
  return list.map(([answer, clues], i) => ({ answer, ...clues, about: id, main: i === 0 }));
}

function dice(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
const shuffle = <T,>(list: T[], random: () => number) => {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
};

const WIDE = 11;
const TALL = 11;
type Placed = Word & { x: number; y: number; down: boolean };

// Puts the words down one by one, each crossing one that is already there.
function layOut(words: Word[], most: number, random: () => number) {
  const grid = new Map<string, string>();
  const at = (x: number, y: number) => grid.get(`${x},${y}`);
  const placed: Placed[] = [];
  let box = { left: 0, right: 0, top: 0, bottom: 0 };
  let crossings = 0;
  const put = (word: Word, x: number, y: number, down: boolean) => {
    [...word.answer].forEach((letter, i) => grid.set(down ? `${x},${y + i}` : `${x + i},${y}`, letter));
    placed.push({ ...word, x, y, down });
    const [ex, ey] = down ? [x, y + word.answer.length - 1] : [x + word.answer.length - 1, y];
    box = placed.length === 1 ? { left: x, right: ex, top: y, bottom: ey } : { left: Math.min(box.left, x), right: Math.max(box.right, ex), top: Math.min(box.top, y), bottom: Math.max(box.bottom, ey) };
  };
  // How many letters it shares when it goes here, or 0 when it can't.
  const fits = (answer: string, x: number, y: number, down: boolean) => {
    const [dx, dy] = down ? [0, 1] : [1, 0];
    const n = answer.length;
    const [ex, ey] = [x + dx * (n - 1), y + dy * (n - 1)];
    if (Math.max(box.right, ex) - Math.min(box.left, x) >= WIDE || Math.max(box.bottom, ey) - Math.min(box.top, y) >= TALL) return 0;
    if (at(x - dx, y - dy) || at(ex + dx, ey + dy)) return 0;
    let shared = 0;
    for (let i = 0; i < n; i++) {
      const [cx, cy] = [x + dx * i, y + dy * i];
      const here = at(cx, cy);
      if (here) {
        if (here !== answer[i]) return 0;
        shared++;
      } else if (at(cx + dy, cy + dx) || at(cx - dy, cy - dx)) return 0; // would touch another word
    }
    return shared === n ? 0 : shared;
  };
  for (const word of words) {
    if (placed.length >= most) break;
    if (word.answer.length > WIDE || placed.some((one) => one.answer === word.answer || one.answer.includes(word.answer) || word.answer.includes(one.answer))) continue;
    if (!placed.length) {
      put(word, 0, 0, random() < 0.3);
      continue;
    }
    let best: { x: number; y: number; down: boolean; score: number; shared: number } | undefined;
    for (const other of placed)
      for (let i = 0; i < other.answer.length; i++)
        for (let j = 0; j < word.answer.length; j++) {
          if (other.answer[i] !== word.answer[j]) continue;
          const down = !other.down;
          const x = other.down ? other.x - j : other.x + i;
          const y = other.down ? other.y + i : other.y - j;
          const shared = fits(word.answer, x, y, down);
          if (!shared) continue;
          const score = shared * 4 + random() * 2;
          if (!best || score > best.score) best = { x, y, down, score, shared };
        }
    if (!best) continue;
    crossings += best.shared;
    put(word, best.x, best.y, best.down);
  }
  return { placed, box, crossings };
}

export function makeCrossword(day: string, seen: string[], level: Level): Crossword | undefined {
  const kinds = [...new Set(seen)];
  if (!kinds.length) return undefined;
  const random = dice([...day].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), kinds.length * 7 + (level === 'walk' ? 1 : 0)));
  const all = kinds.flatMap((id) => wordsFor(id, level));
  const park = Object.entries(PARK_WORDS).map(([answer, both]): Word => ({ answer, ...cluesOf(both, level) }));
  const most = level === 'walk' ? Math.min(9, 6 + kinds.length) : Math.min(14, 10 + kinds.length);
  let best: ReturnType<typeof layOut> | undefined;
  let highest = -1;
  for (let turn = 0; turn < 90; turn++) {
    const names = shuffle(all.filter((word) => word.main), random).slice(0, 8);
    const other = shuffle(all.filter((word) => !word.main), random);
    const made = layOut([...names.sort((a, b) => b.answer.length - a.answer.length), ...other, ...shuffle(park, random)], most, random);
    const about = new Set(made.placed.map((word) => word.about).filter(Boolean)).size;
    const own = made.placed.filter((word) => word.about).length;
    const score = made.placed.length * 3 + made.crossings + about * 3 + own * 2;
    if (score > highest) [highest, best] = [score, made];
  }
  const { placed, box } = best!;
  const starts = new Map<string, number>();
  const sorted = placed.map((word) => ({ ...word, x: word.x - box.left, y: word.y - box.top })).sort((a, b) => a.y - b.y || a.x - b.x);
  const entries = sorted.map(({ answer, clue, more, about, x, y, down }): Entry => {
    const key = `${x},${y}`;
    if (!starts.has(key)) starts.set(key, starts.size + 1);
    return { answer, clue, more, about, x, y, down, number: starts.get(key)! };
  });
  return { day, level, width: box.right - box.left + 1, height: box.bottom - box.top + 1, entries, letters: {}, helped: [], from: kinds };
}

export const squaresOf = (word: Crossword, entry: Entry) => Array.from({ length: entry.answer.length }, (_, i) => (entry.y + (entry.down ? i : 0)) * word.width + entry.x + (entry.down ? 0 : i));
export function solution(word: Crossword) {
  const all: Record<number, string> = {};
  for (const entry of word.entries) squaresOf(word, entry).forEach((square, i) => (all[square] = entry.answer[i]));
  return all;
}

// The days with animals, newest first.
export function crosswordDays(seen: Sighting[]) {
  const days = new Map<string, string[]>();
  for (const { at, species } of seen) {
    const key = dayKey(at);
    const list = days.get(key) ?? days.set(key, []).get(key)!;
    if (!list.includes(species)) list.push(species);
  }
  return [...days].map(([day, kinds]) => ({ day, kinds })).sort((a, b) => b.day.localeCompare(a.day));
}

// Today's is ready once the gates have closed and nobody can see anything more.
export const isEvening = (now = Date.now()) => {
  const gate = gateTimes('camp', now);
  return gate.minutes >= gate.closes;
};

export const isThe = (one: Crossword, day: string, level: Level) => one.day === day && (one.level ?? 'night') === level;

// The squares of every word that is right. Those stay as they are.
export function lockedOf(word: Crossword) {
  const locked = new Set<number>();
  for (const entry of word.entries) {
    const squares = squaresOf(word, entry);
    if (squares.every((square, i) => word.letters[square] === entry.answer[i])) squares.forEach((square) => locked.add(square));
  }
  return locked;
}

export const saveCrossword = (day: string, level: Level, part: Partial<Crossword>) => crosswords.set((old) => old.map((one) => (isThe(one, day, level) ? { ...one, ...part } : one)));
export function startCrossword(day: string, kinds: string[], level: Level) {
  const made = makeCrossword(day, kinds, level);
  if (made) crosswords.set((old) => [made, ...old.filter((one) => !isThe(one, day, level))]);
}
