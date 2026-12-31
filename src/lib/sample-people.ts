// Made-up people and their photos, so the community can be tried before anyone can share for real.
// They only exist in the preview, are always marked "Sample", and can be switched off in Settings.
import { getSpecies } from '@/constants/species';
import type { Person } from '@/lib/accounts';
import type { Comment, Follow, Post } from '@/lib/social-store';

// In the community, `name` is the username: the one thing that can't be copied. `real` is what they
// like to be called.
export type Shown = Person & { real?: string; sample?: boolean; trusted?: boolean; seen?: string[]; trips?: { title: string; days: number; photo: string }[]; badges?: Record<string, number> }; // badges: how much of each

export const SAMPLE_PEOPLE: Shown[] = [
  { id: 'sample-thandi', sample: true, username: 'thandi.wild', rank: 5, trusted: true, name: 'Thandi', picture: 'leopard', bio: 'Every long weekend in the park. Cats first, coffee second.', seen: 'leopard lion cheetah wild-dog spotted-hyena elephant buffalo giraffe zebra kudu african-fish-eagle bateleur martial-eagle'.split(' '), trips: [{ title: 'Winter in the south', days: 5, photo: 'leopard' }, { title: 'Cats and coffee', days: 3, photo: 'cheetah' }], badges: { kinds: 104, cats: 34, photos: 420, trips: 13, dawn: 18, four: 4, stamps: 21, sharing: 12 } },
  { id: 'sample-marco', sample: true, username: 'marco.safari', rank: 2, name: 'Marco', picture: 'giraffe', bio: 'First time in Africa. I said “wow” four hundred times.', seen: 'giraffe zebra elephant impala hippo lilac-breasted-roller warthog'.split(' '), trips: [{ title: 'My first safari', days: 6, photo: 'giraffe' }], badges: { kinds: 27, photos: 61, trips: 1, sharing: 6, stamps: 5 } },
  { id: 'sample-emma', sample: true, username: 'emma.birds', rank: 6, trusted: true, name: 'Emma', picture: 'elephant', bio: 'Birds, mostly. And anyone who walks slowly.', seen: 'lilac-breasted-roller malachite-kingfisher african-fish-eagle bateleur southern-ground-hornbill saddle-billed-stork pearl-spotted-owlet elephant hippo secretarybird'.split(' '), trips: [{ title: 'A week with binoculars', days: 7, photo: 'saddle-billed-stork' }, { title: 'Rivers in summer', days: 4, photo: 'malachite-kingfisher' }], badges: { birds: 134, prey: 27, kinds: 151, colours: 8, photos: 390, trips: 7, dawn: 16, sharing: 31 } },
  { id: 'sample-pieter', sample: true, username: 'pieter_family', rank: 3, name: 'Pieter', picture: 'warthog', hidden: true, bio: 'Family album. Ask if we know you.', seen: ['warthog', 'lion', 'buffalo'], trips: [], badges: { trips: 3, kinds: 31, photos: 14 } },
  { id: 'sample-sipho', sample: true, username: 'sipho.drives', rank: 4, name: 'Sipho', picture: 'wild-dog', bio: 'Out at gate time, back at the last minute (never late).', seen: 'wild-dog spotted-hyena black-backed-jackal lion impala blue-wildebeest honey-badger'.split(' '), trips: [{ title: 'Looking for wild dogs', days: 4, photo: 'wild-dog' }], badges: { cats: 16, dawn: 47, kinds: 48, care: 11, stamps: 28, photos: 155, sharing: 5 } },
  { id: 'sample-naledi', sample: true, username: 'naledi_bush', rank: 3, name: 'Naledi', picture: 'lilac-breasted-roller', bio: 'Teaching two small people to sit still in a car.', seen: 'zebra tree-squirrel vervet-monkey dwarf-mongoose southern-yellow-billed-hornbill giraffe'.split(' '), trips: [{ title: 'Three generations, one car', days: 5, photo: 'zebra' }], badges: { trips: 4, puzzles: 33, quiz: 160, care: 10, kinds: 26, sharing: 4 } },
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
  ['naledi', 'dwarf-mongoose', 262, 36, 'Eleven of them in one termite mound. We counted twice.', 'small'],
  ['emma', 'white-fronted-bee-eater', 281, 54, 'A whole row on one branch, all looking the same way.', 'wings'],
  ['marco', 'impala', 300, 19, 'Day one: “Stop! An antelope!” Day four: “Oh, impala.”', 'funny'],
  ['sipho', 'black-backed-jackal', 318, 41, 'Trotting home at first light, straight down the middle of the road.', 'light'],
  ['thandi', 'kudu', 341, 47, 'Those horns. That face. That is all.'],
  ['emma', 'pearl-spotted-owlet', 366, 77, 'It has “eyes” on the back of its head. They work on me.', 'eyes'],
  ['pieter', 'lion', 380, 12, 'Ouma saw him first. She is 81.'],
  ['naledi', 'tree-squirrel', 402, 28, 'Lunch at Skukuza, with company.', 'small'],
  ['marco', 'chacma-baboon', 425, 33, 'He looked into our car the way I look into the fridge.', 'funny'],
  ['emma', 'saddle-billed-stork', 447, 59, 'The most elegant fisherman on the Sabie.', 'water'],
  ['sipho', 'blue-wildebeest', 470, 22, 'Put together from spare parts, and still running.'],
  ['thandi', 'african-wild-cat', 498, 102, 'Not somebody’s pet. Look at those long legs.', 'eyes'],
  ['emma', 'woodland-kingfisher', 523, 64, 'The sound of summer, on a stick.', 'colour'],
  ['naledi', 'warthog', 549, 39, 'Tails up, everybody!', 'family'],
  ['marco', 'waterbuck', 571, 21, 'Our guide said it sat on a wet toilet seat. I cannot unsee it.', 'funny'],
  ['sipho', 'bateleur', 602, 46, 'No tail, no problem.', 'wings'],
  ['thandi', 'nyala', 630, 35, 'Pafuri was worth the long drive north.'],
  ['emma', 'african-paradise-flycatcher', 655, 71, 'Built her nest above the picnic table. We ate very quietly.', 'small'],
  ['marco', 'common-ostrich', 688, 26, 'It ran beside us for a while. It won.'],
  ['naledi', 'banded-mongoose', 710, 30, 'The whole crèche went across the road in a line.', 'family'],
  ['sipho', 'white-backed-vulture', 742, 25, 'Nobody’s favourite. The bush would be a mess without them.', 'wings'],
  ['emma', 'verreauxs-eagle-owl', 777, 83, 'Pink eyelids. Look again.', 'eyes'],
  ['thandi', 'elephant', 810, 95, 'Forty minutes at the waterhole, and not one of us said a word.', 'water'],
  ['marco', 'lilac-breasted-roller', 842, 67, 'My first one! Now I understand Emma.', 'colour'],
  ['naledi', 'steenbok', 871, 24, 'So small, and all alone, and not worried at all.', 'small'],
  ['sipho', 'spotted-eagle-owl', 905, 40, 'On the wall of our hut, as if it had booked.'],
  ['emma', 'kori-bustard', 940, 37, 'One of the heaviest birds that can fly. It decided to walk.'],
  ['thandi', 'giraffe', 968, 58, 'Three of them, one sunset, no words.', 'light'],
  ['pieter', 'zebra', 990, 11, 'The little one wanted to know if they come in colour.'],
  ['marco', 'hamerkop', 1022, 18, 'Is there a word for a hairstyle like that?', 'funny'],
  ['emma', 'african-jacana', 1060, 45, 'It walks on water lilies. Just like that.', 'water'],
  ['naledi', 'bushbuck', 1092, 27, 'She comes past the camp fence every evening at six.'],
  ['sipho', 'wild-dog', 1130, 88, 'Seven pups. Seven!', 'family'],
  ['thandi', 'spotted-hyena', 1165, 42, 'Sleeping in the road at sunrise, like someone after a party.', 'light'],
  ['emma', 'southern-carmine-bee-eater', 1201, 90, 'I ran out of names for this red.', 'colour'],
  ['marco', 'buffalo', 1244, 29, 'Two hundred of them, and us, and one small car.'],
  ['naledi', 'crested-barbet', 1288, 31, 'He laughs at his own jokes, all day long.', 'colour'],
  ['sipho', 'martial-eagle', 1330, 55, 'You can feel it looking at you.', 'eyes'],
  ['thandi', 'cheetah', 1377, 99, 'Two brothers, one shade tree, a very slow afternoon.', 'family'],
  ['emma', 'goliath-heron', 1420, 34, 'As tall as my nephew, and much more patient.', 'water'],
  ['marco', 'vervet-monkey', 1466, 23, 'He has my sunglasses now.', 'funny'],
  ['naledi', 'hippo', 1512, 36, 'Thirty big stones in the river. Then one of them sneezed.', 'water'],
  ['sipho', 'genet', 1560, 61, 'Under our braai, waiting for a mistake.', 'eyes'],
  ['emma', 'malachite-kingfisher', 1610, 73, 'Same reed, same bird, one year later.', 'small'],
  ['thandi', 'leopard', 1660, 140, 'She carried her cub across the road and looked back once.', 'family'],
  ['marco', 'kudu', 1700, 30, 'Last evening of the trip. I am already looking at flights.', 'light'],
];
const HOUR = 3600000;
const opened = Date.now();
export const SAMPLE_POSTS: (Post & { likes: number })[] = LIST.filter(([, species]) => getSpecies(species)).map(([who, species, hours, count, words, theme], i, all) => ({
  // Someone can post the same animal twice.
  id: `sample-${who}-${species}${all.findIndex((one) => one[0] === who && one[1] === species) === i ? '' : '-again'}`,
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
  talk('thandi-lion', 'naledi', 'We drove past here an hour later. Nothing!', 24),
  talk('naledi-dwarf-mongoose', 'marco', 'I want to be the twelfth.', 250),
  talk('emma-pearl-spotted-owlet', 'naledi', 'The kids checked mine. No eyes.', 360),
  talk('marco-chacma-baboon', 'sipho', 'Windows up, my friend.', 420),
  talk('thandi-african-wild-cat', 'emma', 'What a find. Where the light hits the ears, wow.', 490),
  talk('sipho-wild-dog-again', 'thandi', 'I am so jealous.', 1120),
  talk('sipho-wild-dog-again', 'emma', 'Seven! That is wonderful news.', 1118),
  talk('stay-1', 'emma', 'Is it wheelchair friendly?', 3),
  talk('stay-1', 'thandi', 'Yes, one step at the deck and we have a ramp.', 2.5),
  talk('stay-1', 'marco', 'Elephants from the deck. I need a moment.', 2),
  talk('stay-3', 'naledi', 'Is it safe with a five-year-old?', 30),
  talk('stay-7', 'sipho', 'Still for sale?', 140),
  talk('marco-vervet-monkey', 'naledi', 'They have a shop somewhere, I am sure.', 1460),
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

export const SAMPLE_WINNER = { post: 'sample-thandi-leopard', by: 'thandi.wild', month: 'last month' };
