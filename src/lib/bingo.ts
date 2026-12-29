// Safari bingo: a new 6 by 6 board every day, the same one on every phone. A square is won by
// logging that animal on that day, so the score always matches the sightings.
import { getSpecies } from '@/constants/species';
import { whereAmI } from '@/lib/location';
import { describe, insidePark, toMap } from '@/lib/geo';
import { getSettings } from '@/lib/settings';
import { addSighting, sightings, type Sighting } from '@/lib/sightings';

export const SIDE = 6;
export const LINE_POINTS = 5;
export const FULL_POINTS = 30;

// Common animals first. Each board has 18 of these, 16 birds and 2 lucky ones.
const ANIMALS =
  'impala zebra giraffe elephant buffalo blue-wildebeest kudu waterbuck nyala warthog hippo chacma-baboon vervet-monkey tree-squirrel dwarf-mongoose banded-mongoose steenbok bushbuck spotted-hyena klipspringer common-duiker black-backed-jackal'.split(' ');
const BIRDS =
  'helmeted-guineafowl lilac-breasted-roller burchells-starling cape-starling greater-blue-eared-starling southern-red-billed-hornbill southern-yellow-billed-hornbill african-grey-hornbill fork-tailed-drongo magpie-shrike red-billed-oxpecker natal-spurfowl swainsons-spurfowl crested-francolin egyptian-goose african-fish-eagle bateleur white-backed-vulture tawny-eagle grey-heron hamerkop blacksmith-lapwing crowned-lapwing grey-go-away-bird three-banded-plover pied-kingfisher marabou-stork brown-snake-eagle'.split(' ');
// Only here in summer, October to March.
const SUMMER_BIRDS = 'woodland-kingfisher european-roller wahlbergs-eagle violet-backed-starling'.split(' ');
const LUCKY = 'lion leopard cheetah wild-dog southern-ground-hornbill saddle-billed-stork martial-eagle kori-bustard'.split(' ');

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
      [...shuffled(ANIMALS, roll).slice(0, 18), ...shuffled(birds, roll).slice(0, 16), ...shuffled(LUCKY, roll).slice(0, 2)],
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

export function scoresByDay(list: Sighting[]) {
  const days = new Map<string, Set<string>>();
  for (const item of list) {
    const day = parkDay(item.at);
    days.set(day, (days.get(day) ?? new Set()).add(item.species));
  }
  return new Map([...days].map(([day, seen]) => [day, scoreFor(day, seen)]));
}

export type Span = 'today' | 'week' | 'ever';
export function pointsIn(list: Sighting[], span: Span, now = Date.now()) {
  const from = span === 'today' ? parkDay(now) : span === 'week' ? parkDay(now - 6 * 86400000) : '';
  let points = 0;
  for (const [day, score] of scoresByDay(list)) if (day >= from) points += score.points;
  return points;
}

// Logs it at once, then adds the road when the GPS answers.
export function sawIt(species: string) {
  const id = addSighting({ species, count: 1, at: Date.now() });
  if (!getSettings().savePosition) return;
  whereAmI().then(({ fix }) => {
    if (!fix) return;
    const point = toMap(fix.latitude, fix.longitude);
    if (!insidePark(point)) return;
    sightings.set((old) => old.map((item) => (item.id === id ? { ...item, ...fix, place: describe(point) } : item)));
  });
}
