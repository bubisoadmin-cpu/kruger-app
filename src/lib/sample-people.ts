// Made-up people and their photos, so the community can be tried before anyone can share for real.
// They only exist in the preview, are always marked "Sample", and can be switched off in Settings.
import { getSpecies } from '@/constants/species';
import type { Person } from '@/lib/accounts';
import type { Comment, Follow, Post } from '@/lib/social-store';

export type Shown = Person & { sample?: boolean; trusted?: boolean; seen?: string[]; trips?: { title: string; days: number; photo: string }[]; badges?: Record<string, number> }; // badges: how much of each

export const SAMPLE_PEOPLE: Shown[] = [
  { id: 'sample-thandi', sample: true, trusted: true, name: 'Thandi', picture: 'leopard', bio: 'Every long weekend in the park. Cats first, coffee second.', seen: 'leopard lion cheetah wild-dog spotted-hyena elephant buffalo giraffe zebra kudu african-fish-eagle bateleur martial-eagle'.split(' '), trips: [{ title: 'Winter in the south', days: 5, photo: 'leopard' }, { title: 'Cats and coffee', days: 3, photo: 'cheetah' }], badges: { kinds: 104, cats: 34, photos: 420, trips: 13, dawn: 18, four: 4, stamps: 21, sharing: 12 } },
  { id: 'sample-marco', sample: true, name: 'Marco', picture: 'giraffe', bio: 'First time in Africa. I said “wow” four hundred times.', seen: 'giraffe zebra elephant impala hippo lilac-breasted-roller warthog'.split(' '), trips: [{ title: 'My first safari', days: 6, photo: 'giraffe' }], badges: { kinds: 27, photos: 61, trips: 1, sharing: 6, stamps: 5 } },
  { id: 'sample-emma', sample: true, trusted: true, name: 'Emma', picture: 'elephant', bio: 'Birds, mostly. And anyone who walks slowly.', seen: 'lilac-breasted-roller malachite-kingfisher african-fish-eagle bateleur southern-ground-hornbill saddle-billed-stork pearl-spotted-owlet elephant hippo secretarybird'.split(' '), trips: [{ title: 'A week with binoculars', days: 7, photo: 'saddle-billed-stork' }, { title: 'Rivers in summer', days: 4, photo: 'malachite-kingfisher' }], badges: { birds: 134, prey: 27, kinds: 151, colours: 8, photos: 390, trips: 7, dawn: 16, sharing: 31 } },
  { id: 'sample-pieter', sample: true, name: 'Pieter', picture: 'warthog', hidden: true, bio: 'Family album. Ask if we know you.', seen: ['warthog', 'lion', 'buffalo'], trips: [], badges: { trips: 3, kinds: 31, photos: 14 } },
  { id: 'sample-sipho', sample: true, name: 'Sipho', picture: 'wild-dog', bio: 'Out at gate time, back at the last minute (never late).', seen: 'wild-dog spotted-hyena black-backed-jackal lion impala blue-wildebeest honey-badger'.split(' '), trips: [{ title: 'Looking for wild dogs', days: 4, photo: 'wild-dog' }], badges: { cats: 16, dawn: 47, kinds: 48, care: 11, stamps: 28, photos: 155, sharing: 5 } },
  { id: 'sample-naledi', sample: true, name: 'Naledi', picture: 'lilac-breasted-roller', bio: 'Teaching two small people to sit still in a car.', seen: 'zebra tree-squirrel vervet-monkey dwarf-mongoose southern-yellow-billed-hornbill giraffe'.split(' '), trips: [{ title: 'Three generations, one car', days: 5, photo: 'zebra' }], badges: { trips: 4, puzzles: 33, quiz: 160, care: 10, kinds: 26, sharing: 4 } },
];

// Who, which animal, how long ago (hours), how many likes, the words, and maybe the photo theme.
const LIST: [string, string, number, number, string, string?][] = [
  ['thandi', 'cheetah', 2, 48, 'She looked straight through us. Best ten minutes of the year.'],
  ['emma', 'malachite-kingfisher', 4, 61, 'Smaller than my thumb and brighter than anything I own.', 'colour'],
  ['marco', 'giraffe', 6, 35, 'I have run out of words. And of space on my phone.'],
  ['sipho', 'wild-dog', 9, 72, 'They trotted down the tar as if they own it. They do.'],
  ['naledi', 'klipspringer', 13, 29, 'The kids now walk everywhere on tiptoe.'],
  ['emma', 'southern-ground-hornbill', 21, 44, 'You hear them long before you see them. Report every one, they need it.'],
  ['thandi', 'lion', 26, 93, 'Good morning to you too.'],
  ['marco', 'zebra', 30, 27, 'Why do they always stand like this? I love it.'],
  ['emma', 'lilac-breasted-roller', 45, 88, 'Yes, another one. No, I will not stop.', 'colour'],
  ['sipho', 'spotted-hyena', 51, 31, 'Everyone drives past. Stay a while, they are the best company.'],
  ['naledi', 'vervet-monkey', 70, 40, 'He stole our rusks. Windows up, people.'],
  ['thandi', 'leopard', 76, 131, 'Three hours of nothing, and then this.'],
  ['marco', 'elephant', 98, 52, 'She was bigger than the car. We were very, very quiet.'],
  ['pieter', 'warthog', 100, 9, 'Family portrait.'],
  ['emma', 'secretarybird', 121, 57, 'Dressed for the office.'],
  ['sipho', 'honey-badger', 140, 66, 'Five years I have waited for one of these.'],
  ['naledi', 'southern-yellow-billed-hornbill', 166, 33, 'Our breakfast guest, three mornings in a row.', 'colour'],
  ['marco', 'hippo', 190, 24, 'It yawned. I nearly cried.'],
  ['emma', 'african-fish-eagle', 215, 49, 'That call. You know the one.'],
  ['thandi', 'buffalo', 240, 38, 'He looks at you like you owe him money.'],
];
const HOUR = 3600000;
const opened = Date.now();
export const SAMPLE_POSTS: (Post & { likes: number })[] = LIST.filter(([, species]) => getSpecies(species)).map(([who, species, hours, count, words, theme]) => ({
  id: `sample-${who}-${species}`,
  by: `sample-${who}`,
  photo: `species:${species}`,
  width: 800,
  height: 600,
  species,
  words,
  at: opened - hours * HOUR,
  audience: 'everyone',
  likes: count,
  ...(theme ? { theme } : null),
}));

const talk = (post: string, by: string, words: string, hours: number): Comment => ({ id: `sample-c-${post}-${by}`, post: `sample-${post}`, by: `sample-${by}`, words, at: opened - hours * HOUR });
export const SAMPLE_COMMENTS: Comment[] = [
  talk('thandi-cheetah', 'marco', 'I would have fainted.', 1.6),
  talk('thandi-cheetah', 'emma', 'Those eyes!', 1.2),
  talk('sipho-wild-dog', 'naledi', 'The kids say they want to take one home.', 8),
  talk('emma-malachite-kingfisher', 'thandi', 'How did you get it to sit still?', 3),
  talk('emma-malachite-kingfisher', 'emma', 'Two hours and a flask of tea.', 2.8),
  talk('thandi-leopard', 'sipho', 'Worth every minute.', 70),
  talk('marco-elephant', 'emma', 'Quiet is exactly right. Well done.', 90),
  talk('emma-southern-ground-hornbill', 'sipho', 'Saw four of them last month too.', 19),
];

export const SAMPLE_FOLLOWS: Follow[] = (
  'thandi>emma thandi>sipho emma>thandi emma>sipho emma>naledi marco>thandi marco>emma marco>naledi marco>sipho sipho>thandi sipho>emma naledi>emma naledi>marco naledi>thandi pieter>thandi naledi>pieter'.split(' ')
).map((pair) => {
  const [from, to] = pair.split('>');
  return { from: `sample-${from}`, to: `sample-${to}`, at: 0 };
});
// These two follow whoever is testing the app.
export const SAMPLE_FANS = ['sample-thandi', 'sample-marco'];
export const SAMPLE_ASKS = 'sample-sipho'; // asks to follow you when your profile is private

export const SAMPLE_WINNER = { post: 'sample-thandi-leopard', by: 'Thandi', month: 'last month' };
