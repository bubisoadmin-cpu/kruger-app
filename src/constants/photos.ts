// Every photo in the app, in one place, with the name of the person who took it.
// They come from iNaturalist and were taken in and around Kruger. Their licence (CC BY 4.0)
// lets us use them, even in a paid app, as long as we credit the photographer. The credits
// screen is made from this list, so a photo's name and credit must stay together.
//
// To use your own photo: put it in assets/photos and change the line for that picture.
export type Photo = { source: number; label: string; by: string; id?: number };

// Full-screen backgrounds: a tall crop for phones and a wide one for computers.
export const Scenes = {
  home: {
    tall: require('@/assets/photos/home-tall.webp'),
    wide: require('@/assets/photos/home-wide.webp'),
    label: 'Leopard in a tree',
    by: "Karen Eichholz", id: 365986014,
  },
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
  wilddog: {
    source: require('@/assets/photos/wilddog.webp'),
    label: 'Wild dog',
    by: "Justin Ponder", id: 173974393,
  },
  giraffe: {
    source: require('@/assets/photos/giraffe.webp'),
    label: 'Giraffe',
    by: "Justin Ponder", id: 69930661,
  },
  zebra: {
    source: require('@/assets/photos/zebra.webp'),
    label: 'Zebra',
    by: "Rosario Douglas", id: 341998027,
  },
  drinking: {
    source: require('@/assets/photos/drinking.webp'),
    label: 'Zebra drinking',
    by: "Todd Boland", id: 114287470,
  },
  kudu: {
    source: require('@/assets/photos/kudu.webp'),
    label: 'Kudu',
    by: "Jay Pruett", id: 199731842,
  },
  roller: {
    source: require('@/assets/photos/roller.webp'),
    label: 'Lilac-breasted roller',
    by: "Justin Ponder", id: 175604863,
  },
  hornbill: {
    source: require('@/assets/photos/hornbill.webp'),
    label: 'Southern ground hornbill',
    by: "Tom Heijnen", id: 403842781,
  },
  fisheagle: {
    source: require('@/assets/photos/fisheagle.webp'),
    label: 'African fish eagle',
    by: "Justin Ponder", id: 285154853,
  },
  bateleur: {
    source: require('@/assets/photos/bateleur.webp'),
    label: 'Bateleur',
    by: "Tom Heijnen", id: 410738480,
  },
  skukuza: {
    source: require('@/assets/photos/skukuza.webp'),
    label: 'Skukuza and the Sabie River from space',
    by: 'Contains modified Copernicus Sentinel data 2026',
  },
} satisfies Record<string, Photo>;

export type SceneName = keyof typeof Scenes;
export type PhotoName = keyof typeof Photos;
