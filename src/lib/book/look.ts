// The bright look of the trip book: the colours of a Lowveld evening, animal prints, and acacias
// against a setting sun. Every page gets another mix.
import { box, n, ring, SIZE, type Item } from '@/lib/book/draw';

export const INK = '#3A2114';
export const PAPER = '#FFF4DE';
const [SUNSET, AMBER, ACACIA, SKY, EARTH, GRASS] = ['#E2542B', '#FBB429', '#23684A', '#5FBFD0', '#7A3B22', '#A9C24A'];

// ground: the page. print: the pattern on it. big: large letters. pop: tape, labels, shapes.
// fine: the elegant look, with quiet letters and thin lines.
export type Mix = { ground: string; print: string; big: string; small: string; pop: string; popText: string; fine?: boolean };
export const MIXES: Mix[] = [
  { ground: SUNSET, print: '#EC6B3C', big: PAPER, small: PAPER, pop: AMBER, popText: INK },
  { ground: AMBER, print: '#FFC854', big: EARTH, small: INK, pop: ACACIA, popText: PAPER },
  { ground: ACACIA, print: '#2F7B59', big: AMBER, small: PAPER, pop: SUNSET, popText: PAPER },
  { ground: PAPER, print: '#F7DFB4', big: SUNSET, small: INK, pop: ACACIA, popText: PAPER },
  { ground: SKY, print: '#7CCDDB', big: INK, small: INK, pop: AMBER, popText: INK },
  { ground: EARTH, print: '#8D4A2D', big: AMBER, small: PAPER, pop: GRASS, popText: INK },
  { ground: GRASS, print: '#B9CF63', big: INK, small: INK, pop: SUNSET, popText: PAPER },
];

type Print = { d: string; line?: number };
const cache = new Map<string, Print>();
const PRINTS: Record<string, () => Print> = {
  // Patches with pale lines in between.
  giraffe: () => {
    const random = dice(5);
    const shift = new Map<string, [number, number]>();
    const corner = (x: number, y: number): [number, number] => {
      const key = `${Math.round(x)},${Math.round(y)}`;
      if (!shift.has(key)) shift.set(key, [x + (random() - 0.5) * 26, y + (random() - 0.5) * 26]);
      return shift.get(key)!;
    };
    const r = 44;
    let d = '';
    for (let row = -1; row < 10; row++)
      for (let column = -1; column < 9; column++) {
        const [cx, cy] = [(column + (row % 2 ? 0.5 : 0)) * r * 1.732, row * r * 1.5];
        const all = [0, 1, 2, 3, 4, 5].map((i) => corner(cx + r * Math.sin((i * Math.PI) / 3), cy + r * Math.cos((i * Math.PI) / 3)));
        const [mx, my] = [all.reduce((sum, one) => sum + one[0], 0) / 6, all.reduce((sum, one) => sum + one[1], 0) / 6];
        const at = all.map(([x, y]) => [mx + (x - mx) * 0.86, my + (y - my) * 0.86]);
        // Round corners: from the middle of one side to the middle of the next.
        const half = (i: number) => [(at[i % 6][0] + at[(i + 1) % 6][0]) / 2, (at[i % 6][1] + at[(i + 1) % 6][1]) / 2];
        d += `M${n(half(5)[0])} ${n(half(5)[1])}${at.map((one, i) => `Q${n(one[0])} ${n(one[1])} ${n(half(i)[0])} ${n(half(i)[1])}`).join('')}z`;
      }
    return { d };
  },
  // Broken rings, no two the same.
  leopard: () => {
    const random = dice(11);
    let d = '';
    for (let row = 0; row < 12; row++)
      for (let column = 0; column < 11; column++) {
        const [x, y] = [column * 60 + (row % 2 ? 30 : 0) + (random() - 0.5) * 18, row * 54 + (random() - 0.5) * 18];
        const r = 12 + random() * 6;
        let from = random() * 6.28;
        for (let i = 0; i < 3; i++) {
          const to = from + 1 + random() * 0.6;
          d += `M${n(x + r * Math.cos(from))} ${n(y + r * Math.sin(from))}A${n(r)} ${n(r)} 0 0 1 ${n(x + r * Math.cos(to))} ${n(y + r * Math.sin(to))}`;
          from = to + 0.7;
        }
      }
    return { d, line: 9 };
  },
  zebra: () => {
    const random = dice(8);
    let d = '';
    for (let y = -30, i = 0; y < SIZE + 40; y += 46, i++) {
      const [phase, end] = [random() * 6, 200 + random() * 700];
      const up: string[] = [];
      const down: string[] = [];
      for (let x = -20; x <= Math.min(end, SIZE + 20); x += 20) {
        const middle = y + 22 * Math.sin(x / 110 + i * 0.35) + 5 * Math.sin(x / 31 + phase);
        const thick = Math.max(0.5, (9 + 4 * Math.sin(x / 60 + phase)) * Math.min(1, (end - x) / 130));
        up.push(`${n(x)} ${n(middle - thick)}`);
        down.unshift(`${n(x)} ${n(middle + thick)}`);
      }
      d += `M${up.join('L')}L${down.join('L')}z`;
    }
    return { d };
  },
  // Somebody walked across the page.
  tracks: () => {
    let d = '';
    for (const [x, y, angle] of [[-10, 560, 0.62], [250, 660, 0.55], [-30, 250, 0.5]]) {
      for (let i = 0; i < 11; i++) {
        const side = i % 2 ? 17 : -17;
        const at = (along: number, across: number): [number, number] => [x + (i * 66 + along) * Math.cos(angle) + (side + across) * Math.sin(angle), y - (i * 66 + along) * Math.sin(angle) + (side + across) * Math.cos(angle)];
        const spot = (along: number, across: number, r: number) => ring(...at(along, across), r);
        d += spot(0, 0, 9) + spot(-4, -7, 6.5) + spot(-4, 7, 6.5) + spot(13, -12, 4.6) + spot(18, -4.2, 5) + spot(18, 4.2, 5) + spot(13, 12, 4.6);
      }
    }
    return { d };
  },
};
export const PRINT_NAMES = Object.keys(PRINTS);
export function printed(name: string, color: string): Item {
  if (!cache.has(name)) cache.set(name, PRINTS[name]());
  const { d, line } = cache.get(name)!;
  return line ? { kind: 'shape', d, line: color, thick: line } : { kind: 'shape', d, fill: color };
}

// A flat-topped acacia. x and y are the foot of the trunk.
export function acacia(x: number, y: number, size: number, lean = 1) {
  const p = (a: number, b: number) => `${n(x + a * size * lean)} ${n(y - b * size)}`;
  const trunk = `M${p(-0.05, 0)}C${p(-0.02, 0.2)} ${p(-0.04, 0.36)} ${p(-0.2, 0.58)}L${p(-0.36, 0.74)}L${p(-0.3, 0.74)}L${p(-0.13, 0.58)}C${p(-0.05, 0.5)} ${p(-0.01, 0.46)} ${p(0.01, 0.42)}C${p(0.04, 0.5)} ${p(0.1, 0.56)} ${p(0.22, 0.62)}L${p(0.4, 0.76)}L${p(0.45, 0.74)}L${p(0.28, 0.58)}C${p(0.12, 0.48)} ${p(0.05, 0.36)} ${p(0.05, 0.22)}C${p(0.05, 0.1)} ${p(0.07, 0.04)} ${p(0.1, 0)}z`;
  const top = `M${p(-0.66, 0.74)}C${p(-0.7, 0.8)} ${p(-0.54, 0.84)} ${p(-0.5, 0.86)}C${p(-0.44, 0.93)} ${p(-0.28, 0.92)} ${p(-0.2, 0.95)}C${p(-0.08, 1.02)} ${p(0.12, 1.01)} ${p(0.2, 0.96)}C${p(0.34, 0.99)} ${p(0.5, 0.92)} ${p(0.54, 0.87)}C${p(0.66, 0.88)} ${p(0.78, 0.82)} ${p(0.72, 0.76)}C${p(0.6, 0.72)} ${p(0.46, 0.76)} ${p(0.36, 0.74)}C${p(0.2, 0.78)} ${p(0.06, 0.73)} ${p(-0.06, 0.76)}C${p(-0.2, 0.72)} ${p(-0.36, 0.76)} ${p(-0.46, 0.73)}C${p(-0.54, 0.76)} ${p(-0.62, 0.71)} ${p(-0.66, 0.74)}z`;
  return trunk + top;
}
// Tufts of long grass along a line.
export function grass(y: number, high: number, seed = 1, from = -10, to = SIZE + 10) {
  const random = dice(seed);
  let d = '';
  for (let x = from; x < to; x += 9 + random() * 13) {
    const h = high * (0.45 + random() * 0.55);
    const lean = (random() - 0.4) * h * 0.7;
    d += `M${n(x - 2.4)} ${n(y)}Q${n(x + lean * 0.2)} ${n(y - h * 0.6)} ${n(x + lean)} ${n(y - h)}Q${n(x + lean * 0.4 + 2)} ${n(y - h * 0.5)} ${n(x + 2.4)} ${n(y)}z`;
  }
  return d;
}
const hills = (y: number, high: number, seed: number) => {
  const random = dice(seed);
  let d = `M-10 ${SIZE + 10}V${n(y)}`;
  for (let x = -10; x < SIZE; x += 155) d += `q${n(40 + random() * 60)} ${n(-high * (0.5 + random()))} 155 ${n((random() - 0.5) * high * 0.5)}`;
  return `${d}V${SIZE + 10}z`;
};
// The end of a day in the bush: a big sun, hills far away, acacias and grass. `y` is where the land begins.
export function savanna(y: number, seed: number, sky: { sun: string; glow: string; far: string; near: string }, sun = true): Item[] {
  const left = seed % 2 === 0;
  const sx = left ? 430 : 170;
  return [
    ...(sun ? [{ kind: 'shape', d: ring(sx, y - 60, 215), fill: sky.glow, fade: 0.35 } as Item, { kind: 'shape', d: ring(sx, y - 60, 165), fill: sky.glow, fade: 0.55 } as Item, { kind: 'shape', d: ring(sx, y - 60, 118), fill: sky.sun } as Item] : []),
    { kind: 'shape', d: hills(y + 6, 46, seed + 3), fill: sky.far },
    { kind: 'shape', d: acacia(left ? 96 : 504, y + 34, 176, left ? 1 : -1) + acacia(left ? 338 : 262, y + 14, 66, left ? -1 : 1), fill: sky.near },
    { kind: 'shape', d: hills(y + 40, 22, seed + 9) + grass(y + 48, 34, seed), fill: sky.near },
  ];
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
// A plank with an arrow end, like the signs at the crossings in the park.
export const plank = (x: number, y: number, w: number, h: number, fill: string, turn = 0): Item[] => {
  const d = `M${n(x)} ${n(y + 3)}L${n(x + w)} ${n(y)}L${n(x + w + h * 0.36)} ${n(y + h / 2)}L${n(x + w)} ${n(y + h)}L${n(x + 4)} ${n(y + h - 2)}L${n(x - 3)} ${n(y + h * 0.6)}z`;
  const at: [number, number] = [x + w / 2, y + h / 2];
  return [
    { kind: 'shape', d, fill: INK, fade: 0.35, turn, at: [at[0] - 5, at[1] - 6] },
    { kind: 'shape', d, fill, turn, at },
    { kind: 'shape', d: `M${n(x + 14)} ${n(y + h * 0.28)}h${n(w * 0.5)}M${n(x + w * 0.42)} ${n(y + h * 0.74)}h${n(w * 0.5)}`, line: INK, thick: 1.6, fade: 0.18, turn, at },
  ];
};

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
