// Little figures of the animals you see most, for the maps. Everywhere else in the app, animals
// are real photos. An animal without a figure shows as a round photo on the map.
const FIGURES: Record<string, number> = {
  buffalo: require('@/assets/figures/buffalo.webp'),
  cheetah: require('@/assets/figures/cheetah.webp'),
  elephant: require('@/assets/figures/elephant.webp'),
  giraffe: require('@/assets/figures/giraffe.webp'),
  hippo: require('@/assets/figures/hippo.webp'),
  'spotted-hyena': require('@/assets/figures/hyena.webp'),
  impala: require('@/assets/figures/impala.webp'),
  kudu: require('@/assets/figures/kudu.webp'),
  leopard: require('@/assets/figures/leopard.webp'),
  lion: require('@/assets/figures/lion.webp'),
  warthog: require('@/assets/figures/warthog.webp'),
  'wild-dog': require('@/assets/figures/wilddog.webp'),
  zebra: require('@/assets/figures/zebra.webp'),
};

export const figureOf = (species: string): number | undefined => FIGURES[species];
