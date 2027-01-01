// The animals that stand on the maps. Each one is cut out of a real photo (see /credits).
// An animal without a figure shows as a round photo on the map.
// `size` is how big it is drawn next to the others, from 0 to 1.
// `by` and `photoId`: who took it, when it isn't the photo in the Field Guide.
export type Figure = { source: number; size: number; by?: string; photoId?: number };

export const FIGURES: Record<string, Figure> = {
  'lion': { source: require('@/assets/figures/lion.webp'), size: 0.92, by: 'Justin Ponder', photoId: 285173377 },
  'leopard': { source: require('@/assets/figures/leopard.webp'), size: 0.9, by: 'Peter Archdale', photoId: 246690953 },
  'cheetah': { source: require('@/assets/figures/cheetah.webp'), size: 0.92, by: 'agujaceratops', photoId: 230668720 },
  'wild-dog': { source: require('@/assets/figures/wild-dog.webp'), size: 0.82, by: 'Sevin Dee', photoId: 434678134 },
  'spotted-hyena': { source: require('@/assets/figures/spotted-hyena.webp'), size: 0.88, by: 'Mittal Gala', photoId: 308688782 },
  'black-backed-jackal': { source: require('@/assets/figures/black-backed-jackal.webp'), size: 0.76, by: 'Rafael Tosi', photoId: 31205717 },
  'elephant': { source: require('@/assets/figures/elephant.webp'), size: 1.0, by: 'Rich Agar', photoId: 427480475 },
  'hippo': { source: require('@/assets/figures/hippo.webp'), size: 0.95, by: 'Andrew Deacon', photoId: 21456940 },
  'buffalo': { source: require('@/assets/figures/buffalo.webp'), size: 0.95, by: "Gonzalo Roget", photoId: 40023613 },
  'giraffe': { source: require('@/assets/figures/giraffe.webp'), size: 1.0, by: "Justin Ponder", photoId: 69930661 },
  'zebra': { source: require('@/assets/figures/zebra.webp'), size: 0.92, by: 'Jean-Paul Boerekamps', photoId: 107345312 },
  'blue-wildebeest': { source: require('@/assets/figures/blue-wildebeest.webp'), size: 0.92, by: 'Rafael Tosi', photoId: 29082756 },
  'kudu': { source: require('@/assets/figures/kudu.webp'), size: 0.92, by: "Jay Pruett", photoId: 199731842 },
  'nyala': { source: require('@/assets/figures/nyala.webp'), size: 0.86, by: 'desertnaturalist', photoId: 69733780 },
  'bushbuck': { source: require('@/assets/figures/bushbuck.webp'), size: 0.8 },
  'impala': { source: require('@/assets/figures/impala.webp'), size: 0.84, by: 'linkie', photoId: 377014624 },
  'waterbuck': { source: require('@/assets/figures/waterbuck.webp'), size: 0.92, by: 'Juvia Heuchert', photoId: 213846180 },
  'tsessebe': { source: require('@/assets/figures/tsessebe.webp'), size: 0.88 },
  'klipspringer': { source: require('@/assets/figures/klipspringer.webp'), size: 0.7, by: "lallen", photoId: 66562876 },
  'warthog': { source: require('@/assets/figures/warthog.webp'), size: 0.78, by: 'Justin Ponder', photoId: 175606325 },
  'chacma-baboon': { source: require('@/assets/figures/chacma-baboon.webp'), size: 0.78, by: 'Kyle Van Houtan', photoId: 220061281 },
  'vervet-monkey': { source: require('@/assets/figures/vervet-monkey.webp'), size: 0.74, by: 'Crap Fou', photoId: 57351281 },
  'african-wild-cat': { source: require('@/assets/figures/african-wild-cat.webp'), size: 0.72, by: "Justin Ponder", photoId: 270414267 },
  'secretarybird': { source: require('@/assets/figures/secretarybird.webp'), size: 0.85 },
  'southern-ground-hornbill': { source: require('@/assets/figures/southern-ground-hornbill.webp'), size: 0.8, by: 'Christoph Moning', photoId: 90894471 },
  'goliath-heron': { source: require('@/assets/figures/goliath-heron.webp'), size: 0.8, by: "Todd Boland", photoId: 114012338 },
  'helmeted-guineafowl': { source: require('@/assets/figures/helmeted-guineafowl.webp'), size: 0.66 },
};

export const figureOf = (species: string): Figure | undefined => FIGURES[species];
