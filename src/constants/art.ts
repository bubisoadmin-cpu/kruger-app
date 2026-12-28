// All the artwork, in one place. Everything here was made for this app in Blender.
// Scenes are full-screen backgrounds. Each figure has a still picture and a "spin"
// sheet: 36 pictures of the 3D model, one for every 10 degrees, in a 6 x 6 grid.
export const Scenes = {
  home: require('@/assets/scenes/home.webp'),
  map: require('@/assets/scenes/map.webp'),
  sightings: require('@/assets/scenes/sightings.webp'),
  plan: require('@/assets/scenes/plan.webp'),
  create: require('@/assets/scenes/create.webp'),
  birds: require('@/assets/scenes/birds.webp'),
};

export const Figures = {
  elephant: {
    still: require('@/assets/figures/elephant.webp'),
    spin: require('@/assets/figures/elephant-spin.webp'),
    label: 'Carved wooden elephant',
  },
  marker: {
    still: require('@/assets/figures/marker.webp'),
    spin: require('@/assets/figures/marker-spin.webp'),
    label: 'Stone road marker for the H4-1',
  },
  leopard: {
    still: require('@/assets/figures/leopard.webp'),
    spin: require('@/assets/figures/leopard-spin.webp'),
    label: 'Carved wooden leopard',
  },
  truck: {
    still: require('@/assets/figures/truck.webp'),
    spin: require('@/assets/figures/truck-spin.webp'),
    label: 'Wooden toy safari vehicle',
  },
  book: {
    still: require('@/assets/figures/book.webp'),
    spin: require('@/assets/figures/book-spin.webp'),
    label: 'Hardcover photo book',
  },
  hornbill: {
    still: require('@/assets/figures/hornbill.webp'),
    spin: require('@/assets/figures/hornbill-spin.webp'),
    label: 'Carved wooden ground hornbill',
  },
};

export type SceneName = keyof typeof Scenes;
export type FigureName = keyof typeof Figures;
