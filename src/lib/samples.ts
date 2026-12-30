// Two made-up trips, to look round the app with: drives, sightings, photos and notes that every part
// of the app can use, from the map to the trip book. Everything in them has an id that starts with
// "sample", so it can be marked, and taken away again with one switch in Settings.
import { SAMPLE_PHOTOS } from '@/constants/samples';
import { inClaude } from '@/lib/disk';
import { keptDrives, type KeptDrive } from '@/lib/drive';
import { describe, fromMap, PLACES, type Point } from '@/lib/geo';
import { trails, type Trail } from '@/lib/location';
import { waysTo } from '@/lib/route';
import { sightings, type Sighting } from '@/lib/sightings';
import { createStore } from '@/lib/store';
import { changeAll, dayKey, nextDay, tripsRead, type AlbumPhoto, type Trip } from '@/lib/trips';

export const isSample = (id: string | undefined) => Boolean(id?.startsWith('sample'));

// `last` is the last day of the newest sample trip. Empty: never asked, so nothing was added.
const store = createStore<{ on: boolean; last: string } | null>('samples', null);
export const useSamples = () => store.use()?.on ?? false;

type Day = {
  from: string;
  to: string;
  start: number; // the hour
  hours: number;
  seen: [species: string, count: number, along: number, photo?: string][]; // along: which part of the drive, 0 to 1
  photos: [name: string, along: number, caption: string][];
  note: string;
};
type Plan = { id: string; title: string; ago: number; cover: string; days: Day[] };

const PLANS: Plan[] = [
  {
    id: 'sample-south',
    title: 'Four days in the south',
    ago: 0,
    cover: 'lion',
    days: [
      {
        from: 'Paul Kruger Gate', to: 'Lower Sabie', start: 7.2, hours: 5,
        seen: [['impala', 20, 0.12, 'impala-road'], ['vervet-monkey', 6, 0.3, 'vervet'], ['hippo', 1, 0.55, 'hippo'], ['saddle-billed-stork', 1, 0.9, 'stork']],
        photos: [['impalas', 0.18, 'Our first herd'], ['vervets', 0.34, 'Breakfast with the neighbours'], ['elephant-road', 0.7, 'They have right of way']],
        note: 'In through the gate and straight into a herd of impala. We forgot about lunch.',
      },
      {
        from: 'Lower Sabie', to: 'Satara', start: 5.6, hours: 6,
        seen: [['lion', 2, 0.16, 'lion'], ['zebra', 4, 0.42, 'zebras'], ['giraffe', 1, 0.63, 'giraffe'], ['southern-yellow-billed-hornbill', 2, 0.72, 'hornbill']],
        photos: [['lion-water', 0.2, 'Thirsty'], ['zebra-road', 0.5, 'Zebra crossing'], ['sunset-drive', 0.96, 'Last light']],
        note: 'Lions before seven! She yawned at us and went back to sleep.',
      },
      {
        from: 'Satara', to: 'N’wanetsi', start: 5.5, hours: 4,
        seen: [['cheetah', 1, 0.2, 'cheetah'], ['spotted-hyena', 3, 0.45, 'hyena'], ['warthog', 2, 0.6, 'warthog'], ['lilac-breasted-roller', 1, 0.82, 'roller']],
        photos: [['cheetah-face', 0.22, 'Looking for breakfast'], ['hyena-cubs', 0.48, 'The cubs came out to play'], ['giraffes-dusk', 0.95, '']],
        note: 'A cheetah walked right past the car.',
      },
      {
        from: 'Satara', to: 'Olifants', start: 5.8, hours: 3,
        seen: [['leopard', 1, 0.15, 'leopard-tree'], ['wild-dog', 7, 0.4, 'wild-dog'], ['kudu', 3, 0.6, 'kudu'], ['elephant', 9, 0.8, 'elephant-river'], ['african-fish-eagle', 1, 0.95, 'fish-eagle']],
        photos: [['wild-dog-face', 0.42, 'Those ears'], ['elephant', 0.84, 'The big one'], ['leopard', 0.17, 'And then it came down']],
        note: 'A leopard in a tree. That makes everything on our list.',
      },
    ],
  },
  {
    id: 'sample-north',
    title: 'The quiet north',
    ago: 14,
    cover: 'ground-hornbill',
    days: [
      {
        from: 'Letaba', to: 'Mopani', start: 6, hours: 4,
        seen: [['waterbuck', 3, 0.1], ['southern-ground-hornbill', 2, 0.5, 'ground-hornbill'], ['bateleur', 1, 0.75, 'bateleur']],
        photos: [['river', 0.06, 'The Letaba river'], ['waterbuck', 0.12, 'Waterbuck, and an impala'], ['tree-at-dusk', 0.97, 'Goodnight']],
        note: 'We heard the hornbills long before we saw them.',
      },
      {
        from: 'Mopani', to: 'Shingwedzi', start: 5.9, hours: 5,
        seen: [['chacma-baboon', 14, 0.3, 'baboon'], ['white-fronted-bee-eater', 5, 0.7, 'bee-eaters']],
        photos: [['baboons', 0.33, 'Hair appointment'], ['hippo-yawn', 0.9, 'Bedtime']],
        note: 'Hardly another car all day.',
      },
      {
        from: 'Shingwedzi', to: 'Punda Maria', start: 6.1, hours: 5,
        seen: [['nyala', 2, 0.66, 'nyala'], ['elephant', 5, 0.4]],
        photos: [['dry-river', 0.5, 'No water, but a good place to wait']],
        note: 'Nyala under the big trees at last.',
      },
    ],
  },
];

const HOUR = 3600000;
const place = (name: string) => PLACES.find((one) => one.name === name)!;
const startOf = (key: string) => {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day).getTime();
};
// The newest trip ends today, but early in the morning nothing can have been seen yet.
const lastDay = (now = Date.now()) => dayKey(now - 9.5 * HOUR);

function make(last: string) {
  const [seen, driven, trips]: [Sighting[], Trail[], Trip[]] = [[], [], []];
  for (const { id, title, ago, cover, days } of PLANS) {
    const from = nextDay(last, 1 - ago - days.length);
    const photos: AlbumPhoto[] = [];
    const notes: Trip['notes'] = {};
    days.forEach((day, number) => {
      const key = nextDay(from, number);
      const start = startOf(key) + day.start * HOUR;
      const way = waysTo(place(day.from), { node: place(day.to).node })[0];
      const points = way.points.map(({ x, y }) => ({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }));
      const at = (along: number) => Math.round(start + along * day.hours * HOUR);
      driven.push({ id: `${id}-${number}`, start, end: at(1), km: way.km, points });
      for (const [species, count, along, photo] of day.seen) {
        const spot = partOf(points, along);
        seen.push({ id: `${id}-${number}-${species}`, species, count, at: at(along), ...fromMap(spot), place: describe(spot), ...(photo ? { photo: `sample-${photo}` } : null) });
      }
      for (const [name, along, caption] of day.photos) {
        const { width, height } = SAMPLE_PHOTOS[`sample-${name}`];
        photos.push({ name: `sample-${name}`, width, height, at: at(along), caption });
      }
      notes[key] = day.note;
    });
    trips.push({ id, title, from, to: nextDay(from, days.length - 1), cover: `sample-${cover}`, photos: photos.sort((a, b) => a.at - b.at), notes });
  }
  const back = waysTo(place('Satara'), { node: place('Olifants').node })[0];
  const drive: KeptDrive = { ...back, id: 'sample-drive', at: startOf(last), from: 'Satara', to: 'Olifants', backBy: '' };
  return { seen, driven, trips, drive };
}

function partOf(points: Point[], share: number) {
  const step = (i: number) => Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  let all = 0;
  for (let i = 1; i < points.length; i++) all += step(i);
  let left = all * share;
  for (let i = 1; i < points.length; i++) if ((left -= step(i)) <= 0) return points[i];
  return points[points.length - 1];
}

function clear() {
  sightings.set((old) => old.filter((one) => !isSample(one.id)));
  trails.set((old) => old.filter((one) => !isSample(one.id)));
  keptDrives.set((old) => old.filter((one) => !isSample(one.id)));
  changeAll((old) => old.filter((one) => !isSample(one.id)));
}

export function switchSamples(on: boolean) {
  clear();
  const last = lastDay();
  store.set({ on, last });
  if (!on) return;
  const { seen, driven, trips, drive } = make(last);
  sightings.set((old) => [...seen, ...old].sort((a, b) => b.at - a.at));
  trails.set((old) => [...driven, ...old].sort((a, b) => b.start - a.start));
  keptDrives.set((old) => [...old, drive]);
  changeAll((old) => [...old, ...trips]);
}

// Moves the samples along with the calendar, so the newest trip always ends today and the bingo and
// crossword of today have something in them. What you changed in them stays.
function moveAlong(before: string, last: string) {
  const days = Math.round((startOf(last) - startOf(before)) / 86400000);
  const later = (at: number) => at + startOf(last) - startOf(before);
  sightings.set((old) => old.map((one) => (isSample(one.id) ? { ...one, at: later(one.at) } : one)).sort((a, b) => b.at - a.at));
  trails.set((old) => old.map((one) => (isSample(one.id) ? { ...one, start: later(one.start), end: later(one.end) } : one)).sort((a, b) => b.start - a.start));
  changeAll((old) =>
    old.map((trip) =>
      isSample(trip.id)
        ? {
            ...trip,
            from: trip.from && nextDay(trip.from, days),
            to: trip.to && nextDay(trip.to, days),
            photos: trip.photos.map((photo) => (isSample(photo.name) ? { ...photo, at: later(photo.at) } : photo)),
            notes: Object.fromEntries(Object.entries(trip.notes).map(([key, note]) => [nextDay(key, days), note])),
          }
        : trip,
    ),
  );
  store.set({ on: true, last });
}

// When the app opens, and each time someone else logs in. The preview inside Claude starts with the
// samples; the real app only gets them when you ask for them.
export async function readySamples() {
  await Promise.all([store.settled(), sightings.settled(), trails.settled(), keptDrives.settled(), tripsRead()]);
  const [now, last] = [store.get(), lastDay()];
  if (!now) {
    if (inClaude()) switchSamples(true);
  } else if (now.on && last > now.last) moveAlong(now.last, last);
}
