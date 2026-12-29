// Which footprint each animal and bird leaves, and what to look for in it.
// The drawings are our own (components/track.tsx). They show the shape, not the size.
export type TrackKind =
  | 'cat' | 'cheetah' | 'dog' | 'hyena' | 'badger' | 'mongoose' | 'squirrel' | 'baboon'
  | 'elephant' | 'hippo' | 'zebra' | 'buffalo' | 'giraffe' | 'antelope' | 'klipspringer' | 'warthog'
  | 'talons' | 'perch' | 'ground' | 'wader' | 'three' | 'ostrich' | 'twotwo' | 'joined' | 'webbed' | 'cormorant' | 'long' | 'mousebird';

const LOOK: Record<TrackKind, string> = {
  cat: 'Four round toes, no claw marks, and three bumps along the back of the pad.',
  cheetah: 'Like a leopard’s, but with claw marks in front of the toes.',
  dog: 'Four toes with claw marks. The two in the middle point straight ahead.',
  hyena: 'Four toes with blunt claw marks, on a big slanting pad. The front feet are larger than the back feet.',
  badger: 'Five toes in a row, with the marks of very long claws well in front.',
  mongoose: 'Very small, with little claw marks in front of the toes.',
  squirrel: 'Four toes on the front foot and five on the longer back foot.',
  baboon: 'Like a small human hand and foot. The big toe sticks out to the side.',
  elephant: 'The front foot is round and the back foot is a longer oval, with fine cracks all over.',
  hippo: 'Four thick toes spread around a wide foot.',
  zebra: 'One single round hoof, like a horse, with a notch at the back.',
  buffalo: 'Two broad, rounded halves, like a very large cow.',
  giraffe: 'Two long halves with square corners. The largest split hoof in the park.',
  antelope: 'Two narrow halves that come to a point at the front. The point shows which way it went.',
  klipspringer: 'Two small ovals, because it stands on the tips of its hooves.',
  warthog: 'Two short, rounded halves. In mud, two small dots may show behind them.',
  talons: 'Three thick toes in front and one behind, each with a strong claw.',
  perch: 'Three thin toes in front and a long one behind, made to hold a branch.',
  ground: 'Three strong toes in front. The back toe is short and may only leave a dot.',
  wader: 'Three long, thin toes spread wide in front, and one behind.',
  three: 'Three toes, all in front. A back toe is missing or too small to show.',
  ostrich: 'Only two toes, a big one and a small one. No other bird has this.',
  twotwo: 'Two toes in front and two behind, like an X.',
  joined: 'Three toes in front, joined for part of their length, and one behind.',
  webbed: 'Three toes in front with skin between them.',
  cormorant: 'All four toes are joined by skin, even the back one.',
  long: 'Very long, thin toes that spread its weight over floating plants and mud.',
  mousebird: 'All four toes can point forward, which helps it hang from twigs.',
};

const OF: Partial<Record<TrackKind, string>> = {
  cat: 'lion leopard african-wild-cat genet',
  cheetah: 'cheetah',
  dog: 'wild-dog black-backed-jackal',
  hyena: 'spotted-hyena',
  badger: 'honey-badger',
  mongoose: 'dwarf-mongoose banded-mongoose',
  squirrel: 'tree-squirrel',
  baboon: 'chacma-baboon vervet-monkey',
  elephant: 'elephant',
  hippo: 'hippo',
  zebra: 'zebra',
  buffalo: 'buffalo',
  giraffe: 'giraffe',
  klipspringer: 'klipspringer',
  warthog: 'warthog',
  antelope: 'blue-wildebeest kudu nyala bushbuck impala waterbuck steenbok common-duiker sable tsessebe',
  ground: 'secretarybird helmeted-guineafowl crested-guineafowl swainsons-spurfowl natal-spurfowl crested-francolin southern-ground-hornbill',
  ostrich: 'common-ostrich',
  three: 'kori-bustard red-crested-korhaan double-banded-sandgrouse water-thick-knee black-winged-stilt blacksmith-lapwing crowned-lapwing three-banded-plover',
  wader: 'marabou-stork saddle-billed-stork yellow-billed-stork african-woolly-necked-stork african-openbill goliath-heron grey-heron purple-heron great-egret striated-heron hamerkop african-spoonbill',
  webbed: 'egyptian-goose white-faced-whistling-duck african-pygmy-goose',
  cormorant: 'reed-cormorant',
  long: 'african-jacana black-crake african-swamphen',
  twotwo:
    'osprey verreauxs-eagle-owl spotted-eagle-owl pearl-spotted-owlet african-scops-owl southern-white-faced-owl african-barred-owlet western-barn-owl pels-fishing-owl african-wood-owl marsh-owl crested-barbet black-collared-barbet yellow-fronted-tinkerbird bearded-woodpecker cardinal-woodpecker golden-tailed-woodpecker burchells-coucal diederik-cuckoo klaass-cuckoo jacobin-cuckoo grey-go-away-bird purple-crested-turaco narina-trogon brown-headed-parrot',
  joined:
    'southern-yellow-billed-hornbill southern-red-billed-hornbill african-grey-hornbill trumpeter-hornbill woodland-kingfisher brown-hooded-kingfisher grey-headed-kingfisher striped-kingfisher pied-kingfisher giant-kingfisher malachite-kingfisher african-pygmy-kingfisher half-collared-kingfisher white-fronted-bee-eater little-bee-eater swallow-tailed-bee-eater southern-carmine-bee-eater european-bee-eater blue-cheeked-bee-eater',
  mousebird: 'red-faced-mousebird',
};

const KIND = new Map<string, TrackKind>();
for (const [kind, ids] of Object.entries(OF)) for (const id of ids.split(' ')) KIND.set(id, kind as TrackKind);

const HUNTERS = /eagle|vulture|kite|hawk|buzzard|shikra|harrier|falcon|hobby|kestrel|bateleur/;

export function trackOf(id: string) {
  const kind = KIND.get(id) ?? (HUNTERS.test(id) ? 'talons' : 'perch');
  return { kind, look: LOOK[kind] };
}
