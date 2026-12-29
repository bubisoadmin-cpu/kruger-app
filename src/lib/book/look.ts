// The look of the trip book: loud colours and the patterns of shweshwe, the printed cotton that
// South Africans wear to weddings and parties. Every page gets another mix.
import { box, n, ring, SIZE, type Item } from '@/lib/book/draw';

export const INK = '#1C1440';
export const PAPER = '#FFF3DC';
const [INDIGO, CORAL, SUN, LEAF, PINK, SKY] = ['#26309A', '#F4512F', '#FFB917', '#0F7F62', '#FF93B4', '#5CC7EE'];

// ground: the page. print: the pattern on it. big: large letters. pop: tape, labels, shapes.
export type Mix = { ground: string; print: string; big: string; small: string; pop: string; popText: string };
export const MIXES: Mix[] = [
  { ground: INDIGO, print: '#4450C4', big: SUN, small: PAPER, pop: CORAL, popText: PAPER },
  { ground: SUN, print: '#FFD15E', big: INK, small: INK, pop: '#E63F6E', popText: PAPER },
  { ground: CORAL, print: '#FF7A54', big: PAPER, small: PAPER, pop: INDIGO, popText: SUN },
  { ground: LEAF, print: '#2A9C7C', big: '#FFD04A', small: PAPER, pop: PINK, popText: INK },
  { ground: PINK, print: '#FFB2C9', big: INDIGO, small: INK, pop: SUN, popText: INK },
  { ground: SKY, print: '#8FDBF6', big: INK, small: INK, pop: CORAL, popText: PAPER },
  { ground: PAPER, print: '#FFDFA9', big: CORAL, small: INK, pop: INDIGO, popText: SUN },
];

const tiles = (step: number, one: (x: number, y: number, odd: boolean) => string, shift = false) => {
  let d = '';
  for (let row = 0; row * step < SIZE + step; row++)
    for (let column = 0; column * step < SIZE + step; column++) d += one(column * step + (shift && row % 2 ? step / 2 : 0), row * step, (row + column) % 2 === 1);
  return d;
};
const petal = (x: number, y: number, dx: number, dy: number) => `M${n(x)} ${n(y)}q${n(dx)} ${n(dy * 0.1)} ${n(dx)} ${n(dy)}q${n(-dx)} ${n(-dy * 0.1)} ${n(-dx)} ${n(-dy)}z`;

const cache = new Map<string, string>();
const PRINTS: Record<string, () => { d: string; line?: number }> = {
  rings: () => ({ d: tiles(75, (x, y) => ring(x, y, 27) + ring(x, y, 17) + ring(x, y, 7), true), line: 4 }),
  flowers: () => ({ d: tiles(60, (x, y) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => petal(x, y, 25 * a, 25 * b)).join('') + ring(x + 30, y, 3.4) + ring(x, y + 30, 3.4)) }),
  beads: () => ({ d: tiles(40, (x, y, odd) => (odd ? `M${x} ${y}l20 20l-20 20l-20 -20z` : `M${x} ${y + 11}l9 9l-9 9l-9 -9z`)) }),
  zigzag: () => {
    let d = '';
    for (let y = -20; y < SIZE + 40; y += 44) {
      d += `M-20 ${y}`;
      for (let x = -20; x < SIZE + 20; x += 44) d += 'l22 22l22 -22';
    }
    return { d, line: 9 };
  },
  dots: () => ({ d: tiles(33, (x, y, odd) => ring(x, y, odd ? 7.5 : 3.2)) }),
  sun: () => {
    let d = '';
    for (let i = 0; i < 18; i++) {
      const [a, b] = [(i / 18) * Math.PI * 2, ((i + 0.5) / 18) * Math.PI * 2];
      d += `M300 300L${n(300 + 900 * Math.cos(a))} ${n(300 + 900 * Math.sin(a))}L${n(300 + 900 * Math.cos(b))} ${n(300 + 900 * Math.sin(b))}z`;
    }
    return { d };
  },
};
export const PRINT_NAMES = Object.keys(PRINTS);
const lines = new Map<string, number | undefined>();
export function printed(name: string, color: string): Item {
  if (!cache.has(name)) {
    const { d, line } = PRINTS[name]();
    cache.set(name, d);
    lines.set(name, line);
  }
  const thick = lines.get(name);
  return thick ? { kind: 'shape', d: cache.get(name)!, line: color, thick } : { kind: 'shape', d: cache.get(name)!, fill: color };
}

// A star like the ones on a price tag.
export function star(x: number, y: number, r: number, points = 14, deep = 0.82) {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const [a, l] = [(i / points) * Math.PI, i % 2 ? r * deep : r];
    d += `${i ? 'L' : 'M'}${n(x + l * Math.cos(a))} ${n(y + l * Math.sin(a))}`;
  }
  return `${d}z`;
}
// A strip of tape with torn ends.
export const tape = (x: number, y: number, w: number, color: string, turn: number): Item => {
  const h = 22;
  let d = `M${n(x - w / 2)} ${n(y - h / 2)}h${n(w)}`;
  for (let i = 0; i < 4; i++) d += `l${i % 2 ? 4 : -4} ${h / 4}`;
  d += `h${n(-w)}`;
  for (let i = 0; i < 4; i++) d += `l${i % 2 ? -4 : 4} ${-h / 4}`;
  return { kind: 'shape', d: `${d}z`, fill: color, fade: 0.9, turn, at: [x, y] };
};
export const block = (x: number, y: number, w: number, h: number, fill: string, turn = 0, fade?: number): Item => ({ kind: 'shape', d: box(x, y, w, h), fill, turn, at: [x + w / 2, y + h / 2], fade });

// The same book always comes out the same, until you shuffle it.
export function dice(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
