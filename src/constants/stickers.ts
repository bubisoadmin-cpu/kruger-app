// Your animals as stickers for the trip book, cut out of the same photos as the ones on the map (see
// figures.ts for who took them). Only animals you really saw are used in a book.
export type Sticker = { source: number; width: number; height: number };

export const STICKERS: Record<string, Sticker> = {
  'african-wild-cat': { source: require('@/assets/stickers/african-wild-cat.webp'), width: 588, height: 283 },
  'black-backed-jackal': { source: require('@/assets/stickers/black-backed-jackal.webp'), width: 588, height: 397 },
  'blue-wildebeest': { source: require('@/assets/stickers/blue-wildebeest.webp'), width: 588, height: 484 },
  'buffalo': { source: require('@/assets/stickers/buffalo.webp'), width: 588, height: 432 },
  'bushbuck': { source: require('@/assets/stickers/bushbuck.webp'), width: 329, height: 497 },
  'chacma-baboon': { source: require('@/assets/stickers/chacma-baboon.webp'), width: 422, height: 498 },
  'cheetah': { source: require('@/assets/stickers/cheetah.webp'), width: 588, height: 282 },
  'elephant': { source: require('@/assets/stickers/elephant.webp'), width: 588, height: 425 },
  'giraffe': { source: require('@/assets/stickers/giraffe.webp'), width: 470, height: 498 },
  'goliath-heron': { source: require('@/assets/stickers/goliath-heron.webp'), width: 359, height: 422 },
  'helmeted-guineafowl': { source: require('@/assets/stickers/helmeted-guineafowl.webp'), width: 529, height: 435 },
  'hippo': { source: require('@/assets/stickers/hippo.webp'), width: 498, height: 368 },
  'impala': { source: require('@/assets/stickers/impala.webp'), width: 513, height: 414 },
  'klipspringer': { source: require('@/assets/stickers/klipspringer.webp'), width: 316, height: 498 },
  'kudu': { source: require('@/assets/stickers/kudu.webp'), width: 503, height: 497 },
  'leopard': { source: require('@/assets/stickers/leopard.webp'), width: 562, height: 498 },
  'lion': { source: require('@/assets/stickers/lion.webp'), width: 499, height: 498 },
  'nyala': { source: require('@/assets/stickers/nyala.webp'), width: 522, height: 498 },
  'secretarybird': { source: require('@/assets/stickers/secretarybird.webp'), width: 430, height: 498 },
  'southern-ground-hornbill': { source: require('@/assets/stickers/southern-ground-hornbill.webp'), width: 530, height: 498 },
  'spotted-hyena': { source: require('@/assets/stickers/spotted-hyena.webp'), width: 523, height: 307 },
  'tsessebe': { source: require('@/assets/stickers/tsessebe.webp'), width: 259, height: 498 },
  'vervet-monkey': { source: require('@/assets/stickers/vervet-monkey.webp'), width: 569, height: 420 },
  'warthog': { source: require('@/assets/stickers/warthog.webp'), width: 588, height: 408 },
  'waterbuck': { source: require('@/assets/stickers/waterbuck.webp'), width: 400, height: 498 },
  'wild-dog': { source: require('@/assets/stickers/wild-dog.webp'), width: 588, height: 494 },
  'zebra': { source: require('@/assets/stickers/zebra.webp'), width: 584, height: 398 },
};
