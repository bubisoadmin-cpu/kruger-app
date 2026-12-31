// Points, levels, badges, the park passport and the weekly goal. Almost everything is worked out
// from what you did, so it can never be wrong or lost. Only what can't be seen from anything else
// is kept: quiz answers, good deeds, and what you chose for reaching the weekly goal.
import { useEffect, useMemo, useState } from 'react';

import type { Emblem } from '@/constants/emblems';
import { RULES } from '@/constants/rules';
import { getSpecies, SPECIES } from '@/constants/species';
import type { Person } from '@/lib/accounts';
import { boardFor, parkDay, wonOn } from '@/lib/bingo';
import { books } from '@/lib/books';
import { crafts } from '@/lib/crafts';
import { crosswords } from '@/lib/crossword';
import { PLACES, toMap, type Place } from '@/lib/geo';
import { trails, type Trail } from '@/lib/location';
import type { Shown } from '@/lib/sample-people';
import { posts } from '@/lib/social-store';
import { sightings, type Sighting } from '@/lib/sightings';
import { createStore, whoIsHere } from '@/lib/store';
import { useTrips } from '@/lib/trips';

const DAY = 86400000;
// Weeks start on Monday, South African time.
export const weekOf = (at = Date.now()) => {
  const day = parkDay(at);
  const back = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7;
  return new Date(Date.parse(`${day}T12:00:00Z`) - back * DAY).toISOString().slice(0, 10);
};
export const weekNumber = (week = weekOf()) => Math.round((Date.parse(`${week}T12:00:00Z`) - Date.UTC(2026, 0, 5, 12)) / (7 * DAY));

// ---- What is kept ----

type Quiz = { day: string; right: number; of: number };
export const quizzes = createStore<Quiz[]>('quizzes', []);
type Deed = { id: string; at: number };
export const deeds = createStore<Deed[]>('deeds', []);
export const stamped = createStore<{ place: string; at: number }[]>('stamps', []); // tapped at the place itself
type Choice = { week: string; what: 'treat' | 'draw' };
export const choices = createStore<Choice[]>('weekly', []);

// ---- Good for the park ----

export const DEEDS: { id: string; icon: 'eye-off-outline' | 'trash-outline' | 'speedometer-outline' | 'megaphone-outline' | 'water-outline' | 'school-outline'; title: string; text: string }[] = [
  { id: 'secret', icon: 'eye-off-outline', title: 'Kept a rhino secret', text: 'You saw one and told nobody where.' },
  { id: 'litter', icon: 'trash-outline', title: 'Picked up litter', text: 'At a camp or picnic site, where you may get out.' },
  { id: 'slow', icon: 'speedometer-outline', title: 'Kept to the speed limit all day', text: '50 on tar, 40 on gravel.' },
  { id: 'told', icon: 'megaphone-outline', title: 'Told a ranger or reception', text: 'About a hurt animal, a snare or a fire.' },
  { id: 'water', icon: 'water-outline', title: 'Saved water in camp', text: 'A short shower, and the bottle filled again.' },
  { id: 'taught', icon: 'school-outline', title: 'Taught a child about an animal', text: 'The next people to look after it.' },
];
export const didToday = (list: Deed[], id: string) => list.some((one) => one.id === id && parkDay(one.at) === parkDay());

// ---- The park passport ----

export const REGIONS = [
  { id: 'south', name: 'The south', text: 'From the Crocodile River up to Tshokwane' },
  { id: 'middle', name: 'The middle', text: 'From Orpen and Satara up to Letaba' },
  { id: 'north', name: 'The north', text: 'From Mopani up to Pafuri' },
] as const;
export type Region = (typeof REGIONS)[number]['id'];
export const STOPS = PLACES.filter((place) => ['camp', 'small', 'gate', 'picnic'].includes(place.kind));
export const regionOf = (place: { y: number }): Region => (place.y > 26500 ? 'south' : place.y > 17000 ? 'middle' : 'north');
const NEAR = 60; // 600 metres

const passes = new WeakMap<Trail, string[]>();
function stopsOn(trail: Trail) {
  let names = passes.get(trail);
  if (!names) {
    names = STOPS.filter((place) => trail.points.some((point) => Math.abs(point.x - place.x) < NEAR && Math.hypot(point.x - place.x, point.y - place.y) < NEAR)).map((place) => place.name);
    passes.set(trail, names);
  }
  return names;
}
export function stampsFrom(driven: Trail[], seen: Sighting[], tapped: { place: string; at: number }[]) {
  const all = new Map<string, number>();
  const add = (place: string, at: number) => all.set(place, Math.min(all.get(place) ?? Infinity, at));
  for (const trail of driven) for (const place of stopsOn(trail)) add(place, trail.start);
  for (const one of seen) {
    if (one.latitude === undefined || one.longitude === undefined) continue;
    const point = toMap(one.latitude, one.longitude);
    for (const place of STOPS) if (Math.hypot(point.x - place.x, point.y - place.y) < NEAR) add(place.name, one.at);
  }
  for (const one of tapped) add(one.place, one.at);
  return all;
}
export const nearestStop = (point: { x: number; y: number }): Place | undefined => STOPS.find((place) => Math.hypot(point.x - place.x, point.y - place.y) < NEAR);

// ---- Levels ----

export const LEVELS = [
  { from: 0, name: 'First light' },
  { from: 100, name: 'Dusty boots' },
  { from: 300, name: 'Bush walker' },
  { from: 750, name: 'Track reader' },
  { from: 1500, name: 'Elephant path' },
  { from: 3000, name: 'Baobab' },
];
export function levelFor(points: number) {
  const index = LEVELS.reduce((best, level, i) => (points >= level.from ? i : best), 0);
  const next = LEVELS[index + 1];
  return { ...LEVELS[index], number: index + 1, next, part: next ? (points - LEVELS[index].from) / (next.from - LEVELS[index].from) : 1 };
}

// ---- Photo themes, seasons ----

const THEMES = [
  { id: 'colour', title: 'Colour', text: 'The brightest thing you saw' },
  { id: 'eyes', title: 'Eyes', text: 'Look right at us' },
  { id: 'family', title: 'Families', text: 'Mothers, babies and noisy cousins' },
  { id: 'small', title: 'Small ones', text: 'Smaller than your hand' },
  { id: 'light', title: 'First and last light', text: 'Dawn, dusk and long shadows' },
  { id: 'funny', title: 'It made us laugh', text: 'Bad hair, big yawns, silly walks' },
  { id: 'water', title: 'At the water', text: 'Drinking, wading, waiting' },
  { id: 'wings', title: 'Wings', text: 'Anything that flies' },
];
export const themeNow = (now = Date.now()) => THEMES[((weekNumber(weekOf(now)) % THEMES.length) + THEMES.length) % THEMES.length];

const SEASONS = [
  { months: [12, 1, 2], title: 'Summer visitors', text: 'Birds that fly here from far away for the rainy months', wanted: 'woodland-kingfisher european-roller european-bee-eater wahlbergs-eagle red-backed-shrike southern-carmine-bee-eater'.split(' ') },
  { months: [3, 4, 5], title: 'Big horns', text: 'Autumn, when the males show off', wanted: 'impala kudu nyala waterbuck bushbuck sable'.split(' ') },
  { months: [6, 7, 8], title: 'Winter waterholes', text: 'Everyone has to drink. Sit and wait', wanted: 'elephant buffalo lion giraffe zebra blue-wildebeest'.split(' ') },
  { months: [9, 10, 11], title: 'New life', text: 'The first rain, and the first babies', wanted: 'impala warthog zebra giraffe elephant vervet-monkey'.split(' ') },
];
export const seasonNow = (now = Date.now()) => SEASONS.find((one) => one.months.includes(Number(parkDay(now).slice(5, 7))))!;
const seasonStart = (now: number) => {
  const [year, month] = parkDay(now).split('-').map(Number);
  const first = seasonNow(now).months[0];
  return Date.UTC(first > month ? year - 1 : year, first - 1, 1) - 2 * 3600000;
};

// ---- Badges ----

const PREY = SPECIES.filter((one) => ['Eagles', 'Vultures', 'Hawks, buzzards and kites', 'Falcons', 'Owls'].includes(one.group) || one.id === 'secretarybird').map((one) => one.id);
const COLOURS = SPECIES.filter((one) => /roller|kingfisher|bee-eater|sunbird|turaco|trogon/i.test(one.name)).map((one) => one.id);
const CATS = ['lion', 'leopard', 'cheetah'];
export const TIERS = ['bronze', 'silver', 'gold', 'platinum', 'diamond'] as const;
export type Tier = (typeof TIERS)[number];
export const tierName = (tier: Tier) => tier.charAt(0).toUpperCase() + tier.slice(1);

// `steps` are the five milestones. A badge with one step is a special one: you have it, or you don't.
export type Badge = { id: Emblem; name: string; what: string; to: string; go: string; have: number; steps: number[] };
export const tierOf = (badge: Badge) => badge.steps.filter((step) => badge.have >= step).length;
export const isSpecial = (badge: Badge) => badge.steps.length === 1;
export const metalOf = (badge: Badge): Tier | 'enamel' | undefined => {
  const reached = tierOf(badge);
  return reached ? (isSpecial(badge) ? 'enamel' : TIERS[reached - 1]) : undefined;
};
// How far to the next tier, counted from nothing, like the numbers next to it.
export const partOf = (badge: Badge) => Math.min(1, badge.have / (badge.steps[tierOf(badge)] ?? badge.have));

type Facts = Record<'cats' | 'photos' | 'dawns' | 'trips' | 'bingo' | 'best' | 'puzzles' | 'quiz' | 'care' | 'posts' | 'books', number> & { seen: Set<string>; stamps: Map<string, number> };
const among = (seen: Set<string>, wanted: string[]) => wanted.filter((id) => seen.has(id)).length;

export function badgesFor({ seen, stamps, ...facts }: Facts): Badge[] {
  const { milestones } = RULES;
  return [
    { id: 'kinds', name: 'Wildlife spotter', what: 'different animals and birds seen', to: '/field-guide', go: 'Open the Field Guide', have: seen.size, steps: milestones.kinds },
    { id: 'birds', name: 'Birder', what: 'different birds seen', to: '/field-guide?kind=birds', go: 'Look at the birds', have: [...seen].filter((id) => getSpecies(id)?.kind === 'bird').length, steps: milestones.birds },
    { id: 'cats', name: 'Big cats', what: 'days with a lion, leopard or cheetah', to: '/species?id=leopard', go: 'Where to look for a leopard', have: facts.cats, steps: milestones.cats },
    { id: 'prey', name: 'Sharp eyes', what: 'different birds of prey and owls seen', to: '/field-guide?kind=birds', go: 'Look at the birds', have: among(seen, PREY), steps: milestones.prey },
    { id: 'photos', name: 'Photographer', what: 'sightings with a photo', to: '/sightings', go: 'Your sightings', have: facts.photos, steps: milestones.photos },
    { id: 'dawn', name: 'Early riser', what: 'mornings with a sighting before seven', to: '/plan', go: 'Plan an early drive', have: facts.dawns, steps: milestones.dawn },
    { id: 'stamps', name: 'Explorer', what: 'camps, gates and picnic sites visited', to: '/passport', go: 'Open the park passport', have: stamps.size, steps: milestones.stamps },
    { id: 'trips', name: 'Bush traveller', what: 'trips with photos', to: '/memories', go: 'Your trips', have: facts.trips, steps: milestones.trips },
    { id: 'bingo', name: 'Bingo', what: 'animals found on bingo cards', to: '/bingo', go: 'Today’s bingo card', have: facts.bingo, steps: milestones.bingo },
    { id: 'quiz', name: 'Bush brain', what: 'quiz answers right', to: '/quiz', go: 'Today’s quiz', have: facts.quiz, steps: milestones.quiz },
    { id: 'puzzles', name: 'Puzzler', what: 'crosswords, jigsaws and paintings finished', to: '/activities', go: 'Choose a game', have: facts.puzzles, steps: milestones.puzzles },
    { id: 'care', name: 'Friend of the park', what: 'good things done for the park', to: '/care', go: 'Good for the park', have: facts.care, steps: milestones.care },
    { id: 'sharing', name: 'Storyteller', what: 'photos shared', to: '/share', go: 'Share a photo', have: facts.posts, steps: milestones.sharing },
    { id: 'four', name: 'The famous four', what: 'Lion, leopard, elephant and buffalo. The fifth one, the rhino, stays our secret', to: '/field-guide?kind=animals', go: 'Look at the animals', have: among(seen, ['lion', 'leopard', 'elephant', 'buffalo']), steps: [4] },
    { id: 'colours', name: 'Flying jewels', what: 'Eight rollers, kingfishers, bee-eaters or sunbirds', to: '/field-guide?kind=birds', go: 'Look at the birds', have: among(seen, COLOURS), steps: [8] },
    { id: 'card', name: 'Half a card', what: '18 animals on one day’s bingo card', to: '/bingo', go: 'Today’s bingo card', have: facts.best, steps: [18] },
    { id: 'book', name: 'Bookmaker', what: 'Make a book of a trip', to: '/memories', go: 'Your trips', have: facts.books, steps: [1] },
    ...REGIONS.map((region) => {
      const all = STOPS.filter((place) => regionOf(place) === region.id);
      const of = Math.min(all.length, 8);
      return { id: region.id, name: `${region.name} by heart`, what: `${of} passport stamps in ${region.name.toLowerCase()}`, to: '/passport', go: 'Open the park passport', have: all.filter((place) => stamps.has(place.name)).length, steps: [of] };
    }),
  ];
}
export const NO_FACTS: Facts = { cats: 0, photos: 0, dawns: 0, trips: 0, bingo: 0, best: 0, puzzles: 0, quiz: 0, care: 0, posts: 0, books: 0, seen: new Set(), stamps: new Map() };
// Points for one badge: every milestone you passed gives some, and each is worth more than the last.
const worth = (badge: Badge) => (isSpecial(badge) ? tierOf(badge) * RULES.points.special : RULES.points.tiers.slice(0, tierOf(badge)).reduce((all, one) => all + one, 0));

// ---- The weekly goal ----

type Goal = { id: string; title: string; of: number; to: string; icon: string; have: number };
type Week = { list: Sighting[]; seen: Set<string>; before: Set<string>; bingo: number; quiz: number; solved: number; deeds: number; posts: number; pieces: number };
const GOALS: ((week: Week) => Goal)[] = [
  (week) => ({ id: 'five', title: 'Photograph 5 different animals', of: 5, to: '/sightings', icon: 'camera', have: week.seen.size }),
  (week) => ({ id: 'quiz', title: 'Do the daily quiz on 3 days', of: 3, to: '/quiz', icon: 'help-circle', have: week.quiz }),
  (week) => ({ id: 'care', title: 'Do one good thing for the park', of: 1, to: '/care', icon: 'heart', have: week.deeds }),
  (week) => ({ id: 'bingo', title: 'Find 6 animals on one bingo card', of: 6, to: '/bingo', icon: 'grid', have: week.bingo }),
  (week) => ({ id: 'crossword', title: 'Finish a crossword', of: 1, to: '/crossword', icon: 'create', have: week.solved }),
  (week) => ({ id: 'share', title: 'Share a photo you’re proud of', of: 1, to: '/share', icon: 'image', have: week.posts }),
  (week) => ({ id: 'bird', title: 'Photograph 3 birds', of: 3, to: '/sightings', icon: 'leaf', have: [...week.seen].filter((id) => getSpecies(id)?.kind === 'bird').length }),
  (week) => ({ id: 'new', title: 'See something you’ve never seen', of: 1, to: '/field-guide', icon: 'sparkles', have: [...week.seen].filter((id) => !week.before.has(id)).length }),
  (week) => ({ id: 'puzzle', title: 'Finish a jigsaw or a painting', of: 1, to: '/activities', icon: 'extension-puzzle', have: week.pieces }),
];
export function goalsFor(week: Week, number: number): Goal[] {
  // Three neighbours in the list, moving on each week. Always different kinds of things.
  const start = ((number % GOALS.length) + GOALS.length) % GOALS.length;
  return [0, 1, 2].map((i) => GOALS[(start + i * 4) % GOALS.length](week)).map((goal) => ({ ...goal, have: Math.min(goal.have, goal.of) }));
}

// ---- Everything together ----

const doneAt = <T extends { at: number }>(list: T[], from: number) => list.filter((one) => one.at >= from).length;

export function useRewards(who = '') {
  const [list, driven, tapped, solvedAll, made, bookList, kept, answered, chosen, shared] = [sightings.use(), trails.use(), stamped.use(), crosswords.use(), crafts.use(), books.use(), deeds.use(), quizzes.use(), choices.use(), posts.use()];
  const trips = useTrips();
  // Looks at the clock now and then, so a new week or season starts by itself.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 600000);
    return () => clearInterval(timer);
  }, []);
  return useMemo(() => {
    const withPhoto = list.filter((one) => one.photo);
    const seen = new Set(list.map((one) => one.species));
    const stamps = stampsFrom(driven, list, tapped);
    const solved = solvedAll.filter((one) => one.done);
    const finished = made.filter((one) => one.total && one.done.length >= one.total);
    const mine = shared.filter((one) => one.by === who && one.audience !== 'me');
    const withPhotos = trips.filter((trip) => trip.photos.length).length;

    const perDay = new Map<string, number>();
    for (const one of withPhoto) perDay.set(parkDay(one.at), (perDay.get(parkDay(one.at)) ?? 0) + 1);
    const cards = new Map([...new Set(withPhoto.map((one) => parkDay(one.at)))].map((day) => [day, countOn(list, day)]));
    const sum = (values: Iterable<number>, most = Infinity) => [...values].reduce((all, one) => all + Math.min(one, most), 0);
    const postDays = new Map<string, number>();
    for (const one of mine) postDays.set(parkDay(one.at), (postDays.get(parkDay(one.at)) ?? 0) + 1);

    const { points: per } = RULES;
    const quiz = answered.reduce((all, one) => all + one.right, 0);
    const badges = badgesFor({
      seen,
      stamps,
      cats: new Set(list.filter((one) => CATS.includes(one.species)).map((one) => parkDay(one.at))).size,
      photos: withPhoto.length,
      dawns: new Set(list.filter((one) => new Date(one.at + 2 * 3600000).getUTCHours() < 7).map((one) => parkDay(one.at))).size,
      trips: withPhotos,
      bingo: sum(cards.values()),
      best: Math.max(0, ...cards.values()),
      puzzles: solved.length + finished.length,
      quiz,
      care: kept.length,
      posts: mine.length,
      books: bookList.length,
    });
    const parts = [
      { icon: 'paw', label: 'Wildlife', text: 'Sightings with a photo, animals new to you, bingo', points: sum(perDay.values(), per.sightingsADay) * per.sighting + seen.size * per.newKind + sum(cards.values()) * per.bingoSquare },
      { icon: 'compass', label: 'Exploring', text: 'Passport stamps, and trips with photos', points: stamps.size * per.stamp + withPhotos * per.trip },
      { icon: 'extension-puzzle', label: 'Playing and learning', text: 'The quiz, crosswords, jigsaws and paintings', points: solved.length * per.crossword + finished.length * per.puzzle + quiz * per.quiz },
      { icon: 'heart', label: 'Giving back', text: 'Good things for the park, and photos you share', points: kept.length * per.care + sum(postDays.values(), 3) * per.post },
      { icon: 'medal', label: 'Badges and goals', text: 'Every new tier, and each week with all three goals', points: sum(badges.map(worth)) + chosen.length * per.weekly },
    ];
    const points = sum(parts.map((one) => one.points));

    const week = weekOf(now);
    const from = Date.parse(`${week}T00:00:00Z`) - 2 * 3600000;
    const thisWeek = withPhoto.filter((one) => one.at >= from);
    const bingoDays = [...cards].filter(([day]) => day >= week).map(([, count]) => count);
    const goals = goalsFor(
      {
        list: thisWeek,
        seen: new Set(thisWeek.map((one) => one.species)),
        before: new Set(list.filter((one) => one.at < from).map((one) => one.species)),
        bingo: Math.max(0, ...bingoDays),
        quiz: answered.filter((one) => one.day >= week).length,
        solved: solved.filter((one) => one.day >= week).length,
        deeds: doneAt(kept, from),
        posts: doneAt(mine, from),
        pieces: doneAt(finished, from),
      },
      weekNumber(week),
    );

    // Weeks in a row with something done. One quiet week in between is forgiven.
    const active = new Set([...withPhoto.map((one) => weekOf(one.at)), ...answered.map((one) => weekOf(Date.parse(`${one.day}T12:00:00Z`))), ...kept.map((one) => weekOf(one.at)), ...solved.map((one) => weekOf(Date.parse(`${one.day}T12:00:00Z`))), ...mine.map((one) => weekOf(one.at))]);
    let streak = 0;
    let missed = 0;
    for (let i = 0; i < 520; i++) {
      if (active.has(weekOf(now - i * 7 * DAY))) {
        streak++;
        missed = 0;
      } else if (i && ++missed > 1) break;
    }

    const season = seasonNow(now);
    const since = seasonStart(now);
    const inSeason = new Set(list.filter((one) => one.at >= since).map((one) => one.species));
    return { points, parts, level: levelFor(points), badges, stamps, goals, week, choice: chosen.find((one) => one.week === week), streak, season: { ...season, have: season.wanted.filter((id) => inSeason.has(id)) }, photos: withPhoto.length, seen };
  }, [list, driven, tapped, solvedAll, made, bookList, kept, answered, chosen, shared, trips, who, now]);
}

// Bingo is won by whoever found the most animals on their card that day. Lines and speed don't count.
export function countOn(list: Sighting[], day: string) {
  const won = wonOn(list, day);
  return boardFor(day).filter((id) => won.has(id)).length;
}
// With more than one winner, chance decides, the same way on every phone.
export function winnerOf<T extends { id: string; found: number }>(players: T[], day: string): T[] {
  const most = Math.max(0, ...players.map((one) => one.found));
  const best = most ? players.filter((one) => one.found === most) : [];
  if (best.length < 2 || RULES.bingoTie === 'share') return best;
  const roll = (id: string) => [...`${day}${id}`].reduce((sum, letter) => Math.imul(sum ^ letter.charCodeAt(0), 16777619) >>> 0, 2166136261);
  return [best.reduce((a, b) => (roll(a.id) > roll(b.id) ? a : b))];
}

// The mark behind a name: many sightings with a photo, and nothing taken down.
export function useTrusted(person: Shown | Person) {
  const mine = sightings.use();
  const shared = posts.use();
  if ('sample' in person && person.sample) return Boolean(person.trusted);
  return person.id === whoIsHere() && mine.filter((one) => one.photo).length >= RULES.trustedAfter && !shared.some((one) => one.by === person.id && one.hidden);
}
