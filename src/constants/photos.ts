// Every photo in the app, in one place, with the name of the person who took it.
// They come from iNaturalist and were taken in and around Kruger. Their licence (CC BY 4.0)
// lets us use them, even in a paid app, as long as we credit the photographer. The credits
// screen is made from this list, so a photo's name and credit must stay together.
//
// To use your own photo: put it in assets/photos and change the line for that picture.
export type Photo = { source: number; label: string; by: string; id?: number };

// Full-screen backgrounds: a tall crop for phones and a wide one for computers.
export const Scenes = {
  sightings: {
    tall: require('@/assets/photos/sightings-tall.webp'),
    wide: require('@/assets/photos/sightings-wide.webp'),
    label: 'Lion calling',
    by: "Andre Knocklein", id: 386924956,
  },
  plan: {
    tall: require('@/assets/photos/plan-tall.webp'),
    wide: require('@/assets/photos/plan-wide.webp'),
    label: 'Leopard on the road',
    by: "Jonghyun Park", id: 361921808,
  },
  create: {
    tall: require('@/assets/photos/create-tall.webp'),
    wide: require('@/assets/photos/create-wide.webp'),
    label: 'Tree at sunset',
    by: "Justin Ponder", id: 123397282,
  },
  birds: {
    tall: require('@/assets/photos/birds-tall.webp'),
    wide: require('@/assets/photos/birds-wide.webp'),
    label: 'Lilac-breasted roller on a twig',
    by: "Justin Ponder", id: 175184388,
  },
  memories: {
    tall: require('@/assets/photos/memories-tall.webp'),
    wide: require('@/assets/photos/memories-wide.webp'),
    label: 'Baobab at sunset',
    by: "Christiaan Viljoen", id: 346203214,
  },
  map: {
    tall: require('@/assets/photos/map-tall.webp'),
    wide: require('@/assets/photos/map-wide.webp'),
    label: 'Skukuza from space, 27 April 2026',
    by: 'Contains modified Copernicus Sentinel data 2026',
  },
};

export const Photos = {
  leopard: {
    source: require('@/assets/photos/leopard.webp'),
    label: 'Leopard',
    by: "Peter Archdale", id: 246649927,
  },
  lion: {
    source: require('@/assets/photos/lion.webp'),
    label: 'Lion',
    by: "Justin Ponder", id: 325980578,
  },
  elephant: {
    source: require('@/assets/photos/elephant.webp'),
    label: 'Elephant',
    by: "Mark Bolnik", id: 166041783,
  },
  elephants: {
    source: require('@/assets/photos/elephants.webp'),
    label: 'Elephants in the river',
    by: "Wynand Uys", id: 248452506,
  },
  cheetah: {
    source: require('@/assets/photos/cheetah.webp'),
    label: 'Cheetah',
    by: "Nigel Voaden", id: 3311722,
  },
  zebra: {
    source: require('@/assets/photos/zebra.webp'),
    label: 'Zebra',
    by: "Rosario Douglas", id: 341998027,
  },
  roller: {
    source: require('@/assets/photos/roller.webp'),
    label: 'Lilac-breasted roller',
    by: "Justin Ponder", id: 175604863,
  },
} satisfies Record<string, Photo>;

// The animals on the home screen, in the order you swipe through them. `species` is what opens when you tap the name.
export const Heroes = [
  {
    species: 'elephant',
    tall: require('@/assets/photos/hero/elephant-tall.webp'),
    wide: require('@/assets/photos/hero/elephant-wide.webp'),
    label: 'Elephant',
    by: 'Shedron Mukhumo', id: 596663982,
  },
  {
    species: 'lion',
    tall: require('@/assets/photos/hero/lion-tall.webp'),
    wide: require('@/assets/photos/hero/lion-wide.webp'),
    label: 'Lion',
    by: 'Peter Archdale', id: 227169994,
  },
  {
    species: 'giraffe',
    tall: require('@/assets/photos/hero/giraffe-tall.webp'),
    wide: require('@/assets/photos/hero/giraffe-wide.webp'),
    label: 'Giraffe',
    by: 'Ryan Donnelly', id: 201722212,
  },
  {
    species: 'leopard',
    tall: require('@/assets/photos/hero/leopard-tall.webp'),
    wide: require('@/assets/photos/hero/leopard-wide.webp'),
    label: 'Leopard',
    by: 'Peter Archdale', id: 246649627,
  },
  {
    species: 'zebra',
    tall: require('@/assets/photos/hero/zebra-tall.webp'),
    wide: require('@/assets/photos/hero/zebra-wide.webp'),
    label: 'Zebra',
    by: 'Mark Bolnik', id: 165907564,
  },
  {
    species: 'cheetah',
    tall: require('@/assets/photos/hero/cheetah-tall.webp'),
    wide: require('@/assets/photos/hero/cheetah-wide.webp'),
    label: 'Cheetah',
    by: 'sableplains', id: 438518376,
  },
  {
    species: 'buffalo',
    tall: require('@/assets/photos/hero/buffalo-tall.webp'),
    wide: require('@/assets/photos/hero/buffalo-wide.webp'),
    label: 'Buffalo',
    by: 'Jakob Horz', id: 411596176,
  },
  {
    species: 'wild-dog',
    tall: require('@/assets/photos/hero/wilddog-tall.webp'),
    wide: require('@/assets/photos/hero/wilddog-wide.webp'),
    label: 'Wild dog',
    by: 'Rosario Douglas', id: 572501510,
  },
  {
    species: 'kudu',
    tall: require('@/assets/photos/hero/kudu-tall.webp'),
    wide: require('@/assets/photos/hero/kudu-wide.webp'),
    label: 'Kudu',
    by: 'Nathan Mesnildrey', id: 543886088,
  },
  {
    species: 'hippo',
    tall: require('@/assets/photos/hero/hippo-tall.webp'),
    wide: require('@/assets/photos/hero/hippo-wide.webp'),
    label: 'Hippo',
    by: 'Paulo Mascaretti', id: 586457463,
  },
  {
    species: 'spotted-hyena',
    tall: require('@/assets/photos/hero/hyena-tall.webp'),
    wide: require('@/assets/photos/hero/hyena-wide.webp'),
    label: 'Spotted hyena',
    by: 'Christiaan Viljoen', id: 360794811,
  },
  {
    species: 'impala',
    tall: require('@/assets/photos/hero/impala-tall.webp'),
    wide: require('@/assets/photos/hero/impala-wide.webp'),
    label: 'Impala',
    by: 'Thomas Galewski', id: 294144935,
  },
  {
    species: 'warthog',
    tall: require('@/assets/photos/hero/warthog-tall.webp'),
    wide: require('@/assets/photos/hero/warthog-wide.webp'),
    label: 'Warthog',
    by: 'Jean-Paul Boerekamps', id: 198062305,
  },
];

export type SceneName = keyof typeof Scenes;
export type PhotoName = keyof typeof Photos;
