// What a trip book is made from, and the choices both looks share: how many photos go on a page,
// and which animals are the stars of the trip.
import { FACTS } from '@/constants/facts';
import { getSpecies } from '@/constants/species';
import { STICKERS } from '@/constants/stickers';
import { metOn, type Met, type Route } from '@/lib/book/routes';
import type { Sighting } from '@/lib/sightings';
import type { AlbumPhoto } from '@/lib/trips';

export type BookDay = { key: string; number: number; date: string; note: string; photos: AlbumPhoto[]; sightings: Sighting[]; routes: Route[] };
export type BookContent = { title: string; when?: string; cover?: string; days: BookDay[]; extra: Route[]; seed: number };

export const shape = (photo: AlbumPhoto) => photo.width / photo.height;
export const said = (photo: AlbumPhoto) => photo.caption?.trim() ?? '';
export const pickOne = <T,>(list: T[], random: () => number) => list[Math.floor(random() * list.length) % list.length];

const small = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
export function factOf(id: string, short = false) {
  const { more, young, eats, age } = FACTS[id];
  const first = more ?? young ?? (age && `Lives ${small(age)}`);
  if (short && first) return `${first.replace(/\.$/, '')}.`;
  return [first, `Eats ${small(eats)}`].filter(Boolean).map((words) => words!.replace(/\.$/, '')).join('. ') + '.';
}

export const kindsSeen = (seen: Sighting[]) => {
  const most = new Map<string, number>();
  for (const { species, count } of seen) most.set(species, Math.max(count, most.get(species) ?? 0));
  return [...most].map(([id, count]) => ({ id, count, name: getSpecies(id)?.name ?? id }));
};

// The animals people travel for come first.
const FAMOUS = ['leopard', 'lion', 'cheetah', 'wild-dog', 'elephant', 'black-rhino', 'white-rhino', 'buffalo', 'giraffe', 'spotted-hyena', 'hippo', 'southern-ground-hornbill', 'martial-eagle', 'african-fish-eagle', 'kudu', 'zebra', 'honey-badger', 'secretarybird', 'sable'];
const fame = (id: string) => (FAMOUS.includes(id) ? FAMOUS.indexOf(id) : 40);
export function starsOf(content: BookContent, most = 3): Met[] {
  const seen = new Set<string>();
  const all = content.days.flatMap((day) => metOn(day.sightings)).filter(({ item }) => FACTS[item.species] && !seen.has(item.species) && seen.add(item.species));
  const rank = ({ item }: Met) => fame(item.species) + (item.photo ? 0 : 8) + (FACTS[item.species].more ? 0 : 6);
  return all.sort((a, b) => rank(a) - rank(b)).slice(0, most);
}

// A book stays short: about five photos on a page, and more on trips with hundreds of photos.
export const photosPerPage = (count: number) => Math.min(14, Math.max(4.6, count / 9));
// How many of a day's photos the next page should take, so the last one never stands alone.
export const nextCount = (left: number, perPage: number) => left / Math.max(1, Math.round(left / perPage));

// Names in the middle of a sentence. African, Egyptian and the like keep their capital.
export const inSentence = (name: string) => (/^(African|Egyptian|Cape|Burchell|Wahlberg|Verreaux|Swainson|Natal|European|Goliath|Bateleur’s)/.test(name) ? name : name.toLowerCase());

export type BookSums = ReturnType<typeof sumUp>;
export function sumUp(content: BookContent) {
  const { days } = content;
  const seen = days.flatMap((day) => day.sightings);
  const photos = days.flatMap((day) => day.photos);
  const kinds = kindsSeen(seen);
  const routes = [...days.flatMap((day) => day.routes.map((route) => ({ ...route, label: day.number ? `Day ${day.number}` : day.date }))), ...content.extra.map((route) => ({ ...route, label: route.name ?? 'Another drive' }))];
  const birds = kinds.filter(({ id }) => getSpecies(id)?.kind === 'bird').length;
  return {
    seen,
    photos,
    kinds,
    routes,
    cutOuts: kinds.filter(({ id }) => STICKERS[id]).map(({ id }) => id).sort((a, b) => fame(a) - fame(b)),
    km: routes.reduce((sum, route) => sum + route.km, 0),
    birds,
    animals: kinds.length - birds,
    cover: photos.find((photo) => photo.name === content.cover) ?? photos[0],
  };
}
