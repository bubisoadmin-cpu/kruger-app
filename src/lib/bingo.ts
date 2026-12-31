// Safari bingo: a new 6 by 6 board every day, the same one on every phone. A square is won with a
// photo of that animal, saved as a sighting on that day, so the score always matches the sightings.
import { getSpecies } from '@/constants/species';
import { inClaude } from '@/lib/disk';
import { bingoHours } from '@/lib/gates';
import type { Sighting } from '@/lib/sightings';
import { createStore } from '@/lib/store';

export const SIDE = 6;
export const LINE_POINTS = 5;
export const FULL_POINTS = 30;

// The 60 that take turns. Each board has 15 of the animals, 4 of the hunters and 17 of the birds,
// so there is always a cat or a dog to look for. Rhino and pangolin can never be on it.
const ANIMALS =
  'impala zebra giraffe elephant buffalo blue-wildebeest kudu waterbuck nyala warthog hippo chacma-baboon vervet-monkey tree-squirrel dwarf-mongoose banded-mongoose steenbok bushbuck klipspringer common-duiker'.split(' ');
const HUNTERS = 'lion leopard cheetah wild-dog spotted-hyena black-backed-jackal african-wild-cat genet'.split(' ');
const BIRDS =
  'helmeted-guineafowl lilac-breasted-roller burchells-starling cape-starling southern-red-billed-hornbill southern-yellow-billed-hornbill african-grey-hornbill southern-ground-hornbill fork-tailed-drongo magpie-shrike red-billed-oxpecker natal-spurfowl swainsons-spurfowl crested-francolin egyptian-goose african-fish-eagle bateleur white-backed-vulture tawny-eagle brown-snake-eagle grey-heron hamerkop saddle-billed-stork blacksmith-lapwing crowned-lapwing grey-go-away-bird pied-kingfisher marabou-stork kori-bustard'.split(' ');
// Only here in summer, October to March.
const SUMMER_BIRDS = 'woodland-kingfisher european-roller wahlbergs-eagle'.split(' ');

// South Africa is two hours ahead of UTC all year, whatever the phone is set to.
export const parkDay = (at = Date.now()) => new Date(at + 2 * 3600000).toISOString().slice(0, 10);

function dice(word: string) {
  let seed = 2166136261;
  for (const letter of word) seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(list: string[], roll: () => number) {
  const cards = [...list];
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

const boards = new Map<string, string[]>();
export function boardFor(day: string) {
  let board = boards.get(day);
  if (!board) {
    const roll = dice(`kruger ${day}`);
    const month = Number(day.slice(5, 7));
    const birds = month >= 10 || month <= 3 ? [...BIRDS, ...SUMMER_BIRDS] : BIRDS;
    board = shuffled(
      [...shuffled(ANIMALS, roll).slice(0, 15), ...shuffled(HUNTERS, roll).slice(0, 4), ...shuffled(birds, roll).slice(0, 17)],
      roll,
    ).filter((id) => getSpecies(id));
    boards.set(day, board);
  }
  return board;
}

const LINES: number[][] = [];
for (let i = 0; i < SIDE; i++) {
  LINES.push(Array.from({ length: SIDE }, (_, k) => i * SIDE + k)); // across
  LINES.push(Array.from({ length: SIDE }, (_, k) => k * SIDE + i)); // down
}
LINES.push(Array.from({ length: SIDE }, (_, k) => k * (SIDE + 1)));
LINES.push(Array.from({ length: SIDE }, (_, k) => (k + 1) * (SIDE - 1)));

export type Score = { squares: boolean[]; lines: number[][]; count: number; points: number };

export function scoreFor(day: string, seen: Set<string>): Score {
  const squares = boardFor(day).map((id) => seen.has(id));
  const lines = LINES.filter((line) => line.every((index) => squares[index]));
  const count = squares.filter(Boolean).length;
  const points = count + lines.length * LINE_POINTS + (count === SIDE * SIDE ? FULL_POINTS : 0);
  return { squares, lines, count, points };
}

// Only in the preview inside Claude: play outside gate times too, to try it out in the evening.
export const anytime = createStore('bingo-anytime', false, true);
export const canTest = () => inClaude();
export const bingoOpen = (now = Date.now()) => bingoHours(now).isOpen || (canTest() && anytime.get());

// A square needs a photo, taken while bingo is open. Sightings from before those rules keep their points.
const PHOTOS_SINCE = Date.UTC(2026, 11, 29, 18);
const HOURS_SINCE = Date.UTC(2026, 11, 30, 1);
export const wins = (item: Sighting) =>
  item.at < PHOTOS_SINCE || (Boolean(item.photo) && (item.at < HOURS_SINCE || Boolean(item.test) || bingoHours(item.at).isOpen));
export const wonOn = (list: Sighting[], day: string) => new Set(list.filter((item) => wins(item) && parkDay(item.at) === day).map((item) => item.species));

export function scoresByDay(list: Sighting[]) {
  const days = new Map<string, Set<string>>();
  for (const item of list) {
    if (!wins(item)) continue;
    const day = parkDay(item.at);
    days.set(day, (days.get(day) ?? new Set()).add(item.species));
  }
  return new Map([...days].map(([day, seen]) => [day, scoreFor(day, seen)]));
}

export type Span = 'today' | 'week' | 'ever';
// How many animals someone found on their cards. This is what the leaderboard goes by.
export function foundIn(list: Sighting[], span: Span, now = Date.now()) {
  const from = span === 'today' ? parkDay(now) : span === 'week' ? parkDay(now - 6 * 86400000) : '';
  let found = 0;
  for (const [day, score] of scoresByDay(list)) if (day >= from) found += score.count;
  return found;
}
