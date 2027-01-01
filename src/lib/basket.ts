// The basket. It stays on the phone, and every account has its own. Prices are never kept in it:
// they come from constants/prices.ts each time, so a basket can't hold on to an old price.
import { PRICES, type Option, type Product } from '@/constants/prices';
import type { PictureRef } from '@/lib/picture';
import { createStore, newId } from '@/lib/store';

export type Item = {
  id: string;
  product: Product;
  option: string;
  title: string;
  picture?: PictureRef; // what is printed on it, or what shows it best
  book?: string; // which trip book
  pages?: number;
  level?: 'kids' | 'adults';
  count: number;
  at: number;
};
export const basket = createStore<Item[]>('basket', []);

export const PRODUCTS: Record<Product, { name: string; short: string }> = {
  jigsaw: { name: 'Jigsaw in a box', short: 'Jigsaw' },
  painting: { name: 'Paint by number kit', short: 'Painting kit' },
  colouring: { name: 'Colouring book', short: 'Colouring book' },
  numbers: { name: 'Paint by number book', short: 'Paint by number book' },
  crossword: { name: 'Crossword book', short: 'Crossword book' },
  trip: { name: 'Trip book', short: 'Trip book' },
};
export const MOST = 50;

export const optionOf = (product: Product, id?: string): Option => (PRICES[product] as Option[]).find((one) => one.id === id) ?? PRICES[product][0];
export const priceFrom = (product: Product) => Math.min(...(PRICES[product] as Option[]).map((one) => one.price));
export const extraPages = (product: Product, pages = 0) => (product === 'trip' ? Math.max(0, pages - PRICES.tripPages) : 0);
export const priceOf = (item: Pick<Item, 'product' | 'option' | 'pages'>) => optionOf(item.product, item.option).price + extraPages(item.product, item.pages) * PRICES.extraPage;

const same = (a: Omit<Item, 'id' | 'at' | 'count'>, b: Omit<Item, 'id' | 'at' | 'count'>) =>
  a.product === b.product && a.option === b.option && a.book === b.book && a.level === b.level && a.picture?.photo === b.picture?.photo && a.picture?.species === b.picture?.species;

// The same thing twice becomes one line with a higher number. A book that changed is brought up to date.
export function addToBasket(item: Omit<Item, 'id' | 'at'>) {
  basket.set((old) => {
    const known = old.find((one) => same(one, item));
    if (!known) return [...old, { ...item, id: newId(), at: Date.now() }];
    return old.map((one) => (one === known ? { ...one, ...item, count: Math.min(MOST, one.count + item.count) } : one));
  });
}
export const setCount = (id: string, count: number) => basket.set((old) => old.map((one) => (one.id === id ? { ...one, count: Math.max(1, Math.min(MOST, count)) } : one)));
export function dropItem(id: string) {
  const before = basket.get();
  basket.set((old) => old.filter((one) => one.id !== id));
  return () => basket.set(before);
}
export const countIn = (items: Item[]) => items.reduce((sum, one) => sum + one.count, 0);
// Is this photo still needed for something in the basket? Then it isn't thrown away.
export const inBasket = (photo: string) => basket.get().some((one) => one.picture?.photo === photo);

export function totalOf(items: Item[], inSouthAfrica = true) {
  const things = items.reduce((sum, one) => sum + priceOf(one) * one.count, 0);
  const free = PRICES.freeDeliveryFrom > 0 && things >= PRICES.freeDeliveryFrom;
  const delivery = !items.length || (inSouthAfrica && free) ? 0 : inSouthAfrica ? PRICES.delivery : undefined; // abroad: not known yet
  return { things, delivery, free, total: things + (delivery ?? 0), toFree: free ? 0 : PRICES.freeDeliveryFrom - things };
}
