// The places behind the animals in the colouring books for kids, drawn here as smooth lines: clouds, hills,
// bushes, grass, stones, water with reeds, and branches with leaves. Every part has a colour of its
// own, so it can be painted by number too. Everything fits a box of 552 by 426.
import { n, ring } from '@/lib/book/draw';
import { dice } from '@/lib/book/look';

export const [WIDE, HIGH] = [552, 426];
// close: a portrait, cut off by the edge of the picture.
export type Place = 'plain' | 'water' | 'branch' | 'night' | 'rocks' | 'close';
export const PAINTS = { sky: '#BFE3F2', cloud: '#FFFFFF', sun: '#FFD34E', hill: '#B9C98B', leaf: '#6E9F4B', wood: '#A67C52', grass: '#D9C077', stone: '#B7B0A6', water: '#7FC4DD', night: '#5E78A8', pale: '#FBE3BE', dusk: '#7F93BE', moss: '#95AE6C', clay: '#CF9C7A', straw: '#EDDCA2', sand: '#E6CDA0', bloom: '#E0705A' } as const;
export type Paint = keyof typeof PAINTS;
// spots: where its number may stand, with the room there is; the first free one is used.
export type Part = { d: string; paint?: Paint; line?: number; spots?: [number, number, number][] };

type Draw = { random: () => number; kids: boolean };

const cloud = (x: number, y: number, s: number): Part => ({
  d: `M${n(x - 46 * s)} ${n(y)}c${n(-20 * s)} 0 ${n(-20 * s)} ${n(-24 * s)} ${n(2 * s)} ${n(-23 * s)}c${n(1 * s)} ${n(-22 * s)} ${n(32 * s)} ${n(-26 * s)} ${n(38 * s)} ${n(-9 * s)}c${n(14 * s)} ${n(-14 * s)} ${n(38 * s)} ${n(-4 * s)} ${n(34 * s)} ${n(11 * s)}c${n(20 * s)} ${n(-3 * s)} ${n(24 * s)} ${n(21 * s)} ${n(4 * s)} ${n(21 * s)}z`,
  paint: 'cloud',
  spots: [[x - 8 * s, y - 14 * s, 11 * s]],
});

// A round bush: a row of bumps.
function bush(x: number, y: number, w: number, h: number, { random }: Draw): Part {
  const bumps = Math.max(4, Math.round(w / 26));
  let d = `M${n(x)} ${n(y)}`;
  let [px, py] = [x, y];
  for (let i = 1; i <= bumps; i++) {
    const a = Math.PI * (1 - i / bumps);
    const [qx, qy] = [x + w / 2 + (w / 2) * Math.cos(a), y - h * Math.sin(a) * (0.9 + random() * 0.2) - (i === bumps ? 0 : h * 0.12)];
    const r = Math.hypot(qx - px, qy - py) * 0.56;
    d += `A${n(r)} ${n(r)} 0 0 1 ${n(qx)} ${n(i === bumps ? y : qy)}`;
    [px, py] = [qx, qy];
  }
  // A few leaves inside.
  let marks = '';
  for (const [a, b] of [[0.26, 0.42], [0.72, 0.5], [0.44, 0.76], [0.6, 0.2]].slice(0, w > 100 ? 4 : 3)) {
    const [mx, my] = [x + w * a, y - h * b];
    marks += `M${n(mx - 7)} ${n(my)}q3.5 -6 7 0q3.5 -6 7 0`;
  }
  return { d: `${d}z${marks}`, paint: 'leaf', spots: [[x + w / 2, y - h * 0.42, 9], [x + w * 0.16, y - h * 0.2, 9], [x + w * 0.86, y - h * 0.22, 9]] };
}
function tuft(x: number, y: number, h: number, { random }: Draw): Part {
  const blades = 5;
  let d = `M${n(x - h * 0.42)} ${n(y)}`;
  for (let i = 0; i < blades; i++) {
    const lean = (i - (blades - 1) / 2) * h * 0.24;
    const tip = h * (1 - Math.abs(i - 2) * 0.16) * (0.85 + random() * 0.25);
    const [from, to] = [x - h * 0.42 + (i * h * 0.84) / blades, x - h * 0.42 + ((i + 1) * h * 0.84) / blades];
    d += `Q${n(from + lean * 0.3)} ${n(y - tip * 0.6)} ${n(x + lean * 1.7)} ${n(y - tip)}Q${n(to + lean * 0.5)} ${n(y - tip * 0.55)} ${n(to)} ${n(y - (i === blades - 1 ? 0 : h * 0.14))}`;
  }
  return { d: `${d}z`, paint: 'grass' };
}
const stone = (x: number, y: number, w: number): Part => ({
  d: `M${n(x)} ${n(y)}c${n(-w * 0.02)} ${n(-w * 0.32)} ${n(w * 0.2)} ${n(-w * 0.46)} ${n(w * 0.45)} ${n(-w * 0.44)}c${n(w * 0.3)} ${n(w * 0.01)} ${n(w * 0.52)} ${n(w * 0.12)} ${n(w * 0.55)} ${n(w * 0.44)}zM${n(x + w * 0.24)} ${n(y - w * 0.27)}q${n(w * 0.12)} ${n(-w * 0.09)} ${n(w * 0.26)} ${n(-w * 0.06)}`,
  paint: 'stone',
  spots: w > 40 ? [[x + w * 0.55, y - w * 0.18, w * 0.16]] : [],
});
function acaciaTree(x: number, y: number, s: number): Part[] {
  const p = (a: number, b: number) => `${n(x + a * s)} ${n(y - b * s)}`;
  return [
    { d: `M${p(-0.06, 0)}C${p(-0.02, 0.2)} ${p(-0.04, 0.36)} ${p(-0.24, 0.72)}L${p(-0.16, 0.76)}L${p(0.01, 0.46)}L${p(0.24, 0.76)}L${p(0.32, 0.72)}C${p(0.12, 0.44)} ${p(0.05, 0.36)} ${p(0.08, 0)}z`, paint: 'wood' },
    { d: `M${p(-0.6, 0.7)}C${p(-0.76, 0.7)} ${p(-0.72, 0.88)} ${p(-0.54, 0.86)}C${p(-0.5, 0.98)} ${p(-0.28, 1)} ${p(-0.2, 0.93)}C${p(-0.1, 1.06)} ${p(0.14, 1.05)} ${p(0.2, 0.94)}C${p(0.3, 1.02)} ${p(0.52, 0.98)} ${p(0.54, 0.86)}C${p(0.74, 0.88)} ${p(0.78, 0.7)} ${p(0.6, 0.7)}C${p(0.4, 0.76)} ${p(0.2, 0.68)} ${p(0, 0.72)}C${p(-0.2, 0.76)} ${p(-0.4, 0.68)} ${p(-0.6, 0.7)}z`, paint: 'leaf', spots: [[x, y - s * 0.86, s * 0.09]] },
  ];
}
// A bunch of reeds, some with a brown tip.
function reeds(x: number, y: number, h: number, count: number, { random }: Draw): Part[] {
  const parts: Part[] = [];
  for (let i = 0; i < count; i++) {
    const at = x + i * (56 / count);
    const tall = h * (0.62 + random() * 0.38);
    const lean = (random() - 0.5) * 22;
    parts.push({ d: `M${n(at - 3.6)} ${n(y)}Q${n(at - 2 + lean * 0.3)} ${n(y - tall * 0.6)} ${n(at + lean)} ${n(y - tall)}Q${n(at + 5 + lean * 0.3)} ${n(y - tall * 0.5)} ${n(at + 3.6)} ${n(y)}z`, paint: 'leaf' });
    if (i % 2) {
      const [tx, ty] = [at + 4, y - tall * 0.78];
      parts.push({ d: `M${n(tx)} ${n(y)}L${n(tx + 1)} ${n(ty)}`, line: 1 }, { d: `M${n(tx - 3.6)} ${n(ty)}v-20a4.6 4.6 0 0 1 9.2 0v20a4.6 4.6 0 0 1 -9.2 0z`, paint: 'wood' });
    }
  }
  return parts;
}
const leaf = (x: number, y: number, l: number, angle: number): Part => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const p = (a: number, b: number) => `${n(x + (a * c - b * s) * l)} ${n(y + (a * s + b * c) * l)}`;
  return { d: `M${p(0, 0)}C${p(0.25, -0.34)} ${p(0.7, -0.3)} ${p(1, 0)}C${p(0.7, 0.3)} ${p(0.25, 0.34)} ${p(0, 0)}zM${p(0.08, 0)}L${p(0.8, 0)}`, paint: 'leaf' };
};
function branch(y: number, draw: Draw, bark = true): Part[] {
  const { random, kids } = draw;
  const t = kids ? 15 : 12;
  const parts: Part[] = [
    {
      d: `M-12 ${n(y + 16)}C110 ${n(y + 2)} 200 ${n(y + 12)} 300 ${n(y + 4)}S480 ${n(y - 12)} 566 ${n(y - 26)}V${n(y - 26 + t * 1.3)}C480 ${n(y + t * 1.5 - 8)} 400 ${n(y + t * 1.5 + 6)} 300 ${n(y + t * 1.6 + 6)}S110 ${n(y + t * 1.7 + 6)} -12 ${n(y + 20 + t * 2)}z${bark ? `M40 ${n(y + 24)}q40 -7 86 -4M${380} ${n(y + 13)}q34 -2 60 -7` : ''}`,
      paint: 'wood',
      spots: [[180, y + 19, 8], [420, y + 6, 8]],
    },
  ];
  for (const [x, up, side] of [[52, 1, -1], [118, -1, 1], [452, 1, 1], [508, -1, -1], [388, -1, 1]] as const) {
    const base = y + (up > 0 ? 6 : t * 1.6) - (x > 300 ? (x - 300) * 0.09 : 0);
    for (let i = 0; i < 3; i++) parts.push(leaf(x + i * 5 * side, base, (kids ? 40 : 34) * (0.85 + random() * 0.3), (up > 0 ? -1 : 1) * (0.5 + i * 0.62 + (side < 0 ? 0.35 : 0))));
  }
  return parts;
}
const sun = (x: number, y: number, r: number): Part => ({ d: ring(x, y, r), paint: 'sun', spots: [[x, y, r * 0.5]] });
const ripple = (x: number, y: number, w: number): Part => ({ d: `M${n(x)} ${n(y)}q${n(w / 4)} -7 ${n(w / 2)} 0t${n(w / 2)} 0`, line: 0.8 });

// What is behind the animal, and what stands in front of its feet. `feet` is where it stands.
export function sceneOf(place: Place, seed: number, kids: boolean, feet: number): { behind: Part[]; front: Part[] } {
  const draw: Draw = { random: dice(seed * 7919 + 13), kids };
  const { random } = draw;
  const left = seed % 2 === 0;
  const night = place === 'night';
  const side = (x: number) => (left ? x : WIDE - x);
  const behind: Part[] = [{ d: `M0 0H${WIDE}V${HIGH}H0z`, paint: night ? 'night' : 'sky', line: 0, spots: [[24, 118, 13], [528, 118, 13], [276, 22, 13], [24, 200, 13], [528, 200, 13], [100, 20, 12]] }];
  const front: Part[] = [];
  if (night) {
    behind.push({ d: `M${n(side(90) - 6)} 34a34 34 0 1 0 30 50a28 28 0 0 1 -30 -50z`, paint: 'sun', spots: [[side(90) - 24, 70, 8]] });
    for (const [x, y] of [[190, 40], [360, 30], [470, 84], [520, 190], [36, 190], [430, 24]]) {
      let d = '';
      for (let i = 0; i < 10; i++) d += `${i ? 'L' : 'M'}${n(side(x) + (i % 2 ? 4 : 10) * Math.sin((i * Math.PI) / 5))} ${n(y - (i % 2 ? 4 : 10) * Math.cos((i * Math.PI) / 5))}`;
      behind.push({ d: `${d}z`, paint: 'sun' });
    }
  } else {
    behind.push(sun(side(496), 52, 27), cloud(side(96), 62, 1.05), cloud(side(330), 44, 0.75));
    if (!kids) behind.push(cloud(side(420), 96, 0.5));
  }
  if (place === 'branch' || night) {
    behind.push(...branch(feet - 7, draw));
    return { behind, front };
  }
  const land = feet - 74;
  const hill = `M0 ${n(land + 10)}C70 ${n(land - 34)} 150 ${n(land - 30)} 224 ${n(land + 4)}S400 ${n(land - 40)} ${WIDE} ${n(land - 4)}V${HIGH}H0z`;
  behind.push({ d: hill, paint: 'hill', spots: [[30, land + 24, 11], [520, land + 24, 11], [276, land + 26, 11]] });
  behind.push(...acaciaTree(side(478), land + 16, kids ? 118 : 128));
  if (!kids) behind.push(...acaciaTree(side(216), land - 6, 48));
  behind.push(bush(side(60) - 62, land + 34, 124, kids ? 62 : 56, draw), bush(side(400) - 44, land + 32, 88, 38, draw));
  if (place === 'water') {
    behind.push({ d: `M0 ${n(feet - 24)}C110 ${n(feet - 34)} 220 ${n(feet - 18)} 320 ${n(feet - 26)}S480 ${n(feet - 32)} ${WIDE} ${n(feet - 22)}V${HIGH}H0z`, paint: 'water', spots: [[150, feet + 12, 10], [390, feet + 12, 10], [276, feet + 14, 10], [90, feet - 6, 10], [440, feet - 6, 10]] });
    for (let i = 0; i < (kids ? 6 : 13); i++) front.push(ripple(20 + random() * 440, feet + 6 + random() * (HIGH - feet - 14), 42 + random() * 30));
    front.push(...reeds(side(28) - (left ? 0 : 44), HIGH + 4, kids ? 170 : 184, kids ? 3 : 4, draw), stone(side(478) - 34, HIGH + 2, 72));
    return { behind, front };
  }
  behind.push({ d: `M0 ${n(feet - 26)}C120 ${n(feet - 38)} 240 ${n(feet - 22)} 340 ${n(feet - 30)}S500 ${n(feet - 34)} ${WIDE} ${n(feet - 26)}V${HIGH}H0z`, paint: 'grass', spots: [[168, feet - 6, 10], [332, feet - 6, 10], [250, feet - 6, 10], [100, feet - 8, 10], [400, feet - 8, 10]] });
  if (place === 'rocks') {
    for (const [x, w] of [[90, 150], [330, 190], [212, 170]]) behind.push(stone(side(x) - w / 2, HIGH + 6, w));
    front.push(tuft(side(36), HIGH + 2, 40, draw), tuft(side(520), HIGH + 2, 46, draw));
    return { behind, front };
  }
  if (place === 'close') return { behind, front };
  const tufts = kids ? [[30, 46], [128, 30], [300, 28], [424, 34], [524, 48]] : [[22, 50], [66, 34], [132, 30], [206, 26], [292, 30], [372, 26], [436, 36], [490, 32], [534, 52]];
  for (const [x, h] of tufts) front.push(tuft(x + (random() - 0.5) * 16, HIGH - 2 - random() * (HIGH - feet) * 0.3, h * (kids ? 1.05 : 1), draw));
  front.push(stone(side(196) - 17, HIGH + 2, 36), stone(side(462) - 26, HIGH + 3, 50));
  return { behind, front };
}
