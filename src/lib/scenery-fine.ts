// The places behind the animals in the books for adults: a low sun with rings of light, rocky
// koppies, thorn trees and baobabs, aloes, reeds, water lilies and grass in seed, all in fine lines.
// Every part has a colour of its own, so it can be painted by number too.
import { n, ring } from '@/lib/book/draw';
import { dice } from '@/lib/book/look';
import { HIGH, WIDE, type Paint, type Part, type Place } from '@/lib/scenery';

type P = [x: number, y: number];
type Random = () => number;
const FINE = 0.62; // the lines of the scenery, next to those of the animal
const HAIR = 0.42; // veins, bark, ripples
const pt = ([x, y]: P) => `${n(x)} ${n(y)}`;
const between = (random: Random, a: number, b: number) => a + random() * (b - a);

// A soft line through points.
function through(points: P[], closed = false) {
  const at = (i: number) => (closed ? points[(i + points.length) % points.length] : points[Math.max(0, Math.min(points.length - 1, i))]);
  let d = `M${pt(points[0])}`;
  for (let i = 0; i < points.length - (closed ? 0 : 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${pt(c)}`;
  }
  return closed ? `${d}z` : d;
}
const part = (d: string, paint: Paint, line = FINE): Part => ({ d, paint, line });
const ink = (d: string, line = HAIR): Part => ({ d, line });

// ---- Sky ----

function birds(x: number, y: number, random: Random) {
  let d = '';
  for (let i = 0; i < 7; i++) {
    const [a, b, s] = [x + i * 13 + between(random, -4, 4), y + Math.abs(i - 2) * 7 + between(random, -3, 3), between(random, 5, 8)];
    d += `M${pt([a - s, b - s * 0.5])}q${n(s * 0.6)} ${n(-s * 0.35)} ${n(s)} ${n(s * 0.5)}q${n(s * 0.4)} ${n(-s * 0.85)} ${n(s)} ${n(-s * 0.5)}q${n(-s * 0.5)} ${n(s * 0.1)} ${n(-s)} ${n(s * 0.95)}q${n(-s * 0.4)} ${n(-s * 0.7)} ${n(-s)} ${n(-s * 0.95)}z`;
  }
  return ink(d, 0.5);
}
// A long bank of cloud with the wind drawn in it.
function bank(x: number, y: number, w: number, h: number, random: Random): Part[] {
  const top: P[] = [];
  const steps = Math.max(5, Math.round(w / 30));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    top.push([x + w * t, y - h * Math.sin(Math.PI * Math.min(1, t * 1.15)) * between(random, 0.6, 1.05)]);
  }
  let d = `M${pt([x - 14, y + h * 0.16])}Q${pt([x - 6, y])} ${pt(top[0])}`;
  for (let i = 1; i <= steps; i++) {
    const [a, b] = [top[i - 1], top[i]];
    const r = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.58;
    d += `A${n(r)} ${n(r)} 0 0 1 ${pt(b)}`;
  }
  d += `Q${pt([x + w + 26, y + h * 0.05])} ${pt([x + w + 40, y + h * 0.3])}Q${pt([x + w * 0.7, y + h * 0.22])} ${pt([x + w * 0.5, y + h * 0.4])}Q${pt([x + w * 0.2, y + h * 0.22])} ${pt([x - 14, y + h * 0.16])}z`;
  let marks = '';
  for (let i = 1; i < steps; i++) {
    const [a, b] = top[i];
    marks += `M${pt([a - 11, b + h * 0.34])}q9 ${n(-h * 0.24)} 19 ${n(-h * 0.02)}q4 7 -3 9`;
  }
  marks += `M${pt([x + w * 0.1, y + h * 0.08])}q${n(w * 0.2)} ${n(-h * 0.12)} ${n(w * 0.42)} ${n(h * 0.05)}M${pt([x + w * 0.56, y + h * 0.1])}q${n(w * 0.16)} ${n(-h * 0.14)} ${n(w * 0.36)} ${n(h * 0.02)}`;
  return [part(d, 'cloud'), ink(marks)];
}
function sky(x: number, y: number, night: boolean, random: Random): Part[] {
  const parts: Part[] = [part(`M0 0H${WIDE}V${HIGH}H0z`, night ? 'night' : 'sky', 0)];
  // Rings of light around the sun or the moon.
  for (const [r, paint] of [[168, night ? 'dusk' : 'pale'], [116, night ? 'night' : 'sky'], [72, night ? 'dusk' : 'pale']] as [number, Paint][]) parts.push(part(ring(x, y, r), paint, HAIR));
  let rays = '';
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    const [from, to] = [i % 2 ? 50 : 46, i % 2 ? 58 : 65];
    rays += `M${pt([x + Math.cos(a) * from, y + Math.sin(a) * from])}L${pt([x + Math.cos(a) * to, y + Math.sin(a) * to])}`;
  }
  parts.push(ink(rays), part(ring(x, y, 38), 'sun'));
  if (night) {
    parts.push(ink(`${ring(x - 12, y - 10, 8)}${ring(x + 13, y + 9, 11)}${ring(x + 10, y - 17, 4.5)}${ring(x - 15, y + 14, 5)}${ring(x - 2, y + 1, 3)}`));
    for (let i = 0; i < 26; i++) {
      const [a, b, s] = [between(random, 8, WIDE - 8), between(random, 8, 290), i % 4 ? between(random, 2.4, 4) : between(random, 6, 8)];
      if (Math.hypot(a - x, b - y) < 52) continue;
      let d = '';
      for (let k = 0; k < 8; k++) d += `${k ? 'L' : 'M'}${pt([a + (k % 2 ? s * 0.32 : s) * Math.sin((k * Math.PI) / 4), b - (k % 2 ? s * 0.32 : s) * Math.cos((k * Math.PI) / 4)])}`;
      parts.push(part(`${d}z`, 'sun', HAIR));
    }
  }
  return parts;
}

// ---- Land ----

// A far row of trees: many small round tops.
function treeline(y: number, h: number, paint: Paint, random: Random, from = -10, to = WIDE + 10): Part[] {
  let d = `M${n(from)} ${n(y + h * 0.7)}`;
  let marks = '';
  let [x, up] = [from, y];
  while (x < to) {
    const step = between(random, 9, 19);
    const next = y - between(random, 0, h);
    const r = Math.hypot(step, next - up) * 0.56;
    d += `${x === from ? `L${pt([x, up])}` : ''}A${n(r)} ${n(r)} 0 0 1 ${pt([x + step, next])}`;
    if (random() > 0.35) marks += `M${pt([x + step * 0.3, next + 7])}q${n(step * 0.2)} -4 ${n(step * 0.4)} 0`;
    if (random() > 0.6) marks += `M${pt([x + step * 0.6, next + 13])}q${n(step * 0.2)} -4 ${n(step * 0.4)} 0`;
    [x, up] = [x + step, next];
  }
  return [part(`${d}V${n(y + h * 1.1)}H${n(from)}z`, paint), ink(marks)];
}
function slope(y: number, wave: number, paint: Paint, random: Random): Part[] {
  const points: P[] = Array.from({ length: 8 }, (_, i) => [-20 + (i * (WIDE + 40)) / 7, y + Math.sin(i * 1.7 + wave) * 7 + between(random, -3, 3)]);
  let marks = '';
  for (let i = 0; i < 30; i++) {
    const [a, b, s] = [between(random, 0, WIDE), y + between(random, 12, 52), between(random, 4, 7)];
    marks += `M${pt([a - s * 0.6, b - s])}Q${pt([a - 1, b - 2])} ${pt([a, b])}Q${pt([a + 0.5, b - s])} ${pt([a + s * 0.3, b - s * 1.5])}M${pt([a, b])}Q${pt([a + 2, b - 3])} ${pt([a + s, b - s * 0.8])}`;
  }
  return [part(`${through(points)}V${HIGH + 4}H-20z`, paint), ink(marks)];
}
function boulder(x: number, y: number, w: number, h: number, random: Random, paint: Paint = 'stone'): Part[] {
  const points: P[] = Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI + (i / 8) * Math.PI;
    const far = between(random, 0.88, 1.08);
    return [x + Math.cos(a) * w * 0.5 * far, y + Math.sin(a) * h * far];
  });
  const crack: P[] = [[x + w * between(random, -0.2, 0.05), y - h * 0.86], [x + w * between(random, -0.12, 0.08), y - h * 0.6], [x + w * between(random, -0.2, 0.1), y - h * 0.36], [x + w * between(random, -0.1, 0.16), y - h * 0.12]];
  let marks = `M${crack.map(pt).join('L')}M${pt(crack[1])}l${n(w * 0.13)} ${n(h * 0.12)}`;
  for (let i = 0; i < 6; i++) marks += `M${pt([x + w * (0.2 + i * 0.042), y - h * (0.62 - i * 0.075)])}l${n(-w * 0.05)} ${n(h * 0.24)}`;
  return [part(`${through(points)}z`, paint), ink(marks)];
}
// A koppie: a pile of boulders, with something green between them.
function koppie(x: number, y: number, s: number, random: Random): Part[] {
  const parts: Part[] = [];
  for (const [row, count] of [[3, 1], [2, 2], [1, 3], [0, 4]]) {
    if (row === 1) parts.push(...clump(x - s * 0.34, y - s * 0.44, s * 0.2, s * 0.14, 'moss', random), ...clump(x + s * 0.36, y - s * 0.4, s * 0.17, s * 0.13, 'leaf', random));
    for (let i = 0; i < count; i++) {
      const w = s * between(random, 0.36, 0.46);
      parts.push(...boulder(x + (i - (count - 1) / 2) * s * 0.33, y - row * s * 0.2 + 6, w, s * between(random, 0.24, 0.31), random, (i + row) % 3 ? 'stone' : 'clay'));
    }
  }
  return parts;
}

// ---- Plants ----

// A bunch of leaves with an edge of small round leaves.
function clump(x: number, y: number, rx: number, ry: number, paint: Paint, random: Random): Part[] {
  const count = Math.max(9, Math.round((rx + ry) / 3.4));
  const points: P[] = Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + between(random, -0.08, 0.08);
    const far = between(random, 0.88, 1.06);
    return [x + Math.cos(a) * rx * far, y + Math.sin(a) * ry * far * (Math.sin(a) > 0 ? 0.62 : 1)];
  });
  let d = `M${pt(points[0])}`;
  points.forEach((from, i) => {
    const to = points[(i + 1) % count];
    const r = Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.54;
    d += `A${n(r)} ${n(r)} 0 0 1 ${pt(to)}`;
  });
  let marks = '';
  for (let i = 0; i < Math.round((rx * ry) / 62); i++) {
    const [a, far] = [random() * Math.PI * 2, Math.sqrt(random()) * 0.76];
    const [mx, my] = [x + Math.cos(a) * rx * far, y - ry * 0.1 + Math.sin(a) * ry * far * 0.72];
    marks += `M${pt([mx - 3.4, my])}q1.6 -3.6 3.4 -0.4q2 -3 3.4 0.6`;
  }
  return [part(`${d}z`, paint), ink(marks)];
}
const limb = ([ax, ay]: P, [bx, by]: P, from: number, to: number, bend = 0) => {
  const [dx, dy] = [bx - ax, by - ay];
  const long = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / long, dx / long];
  const [mx, my] = [(ax + bx) / 2 + nx * bend * long, (ay + by) / 2 + ny * bend * long];
  const mid = (from + to) / 2;
  return `M${pt([ax - (nx * from) / 2, ay - (ny * from) / 2])}Q${pt([mx - (nx * mid) / 2, my - (ny * mid) / 2])} ${pt([bx - (nx * to) / 2, by - (ny * to) / 2])}L${pt([bx + (nx * to) / 2, by + (ny * to) / 2])}Q${pt([mx + (nx * mid) / 2, my + (ny * mid) / 2])} ${pt([ax + (nx * from) / 2, ay + (ny * from) / 2])}z`;
};
// Limbs that grow into each other: first all their edges, then the wood over the joins.
const wood = (d: string, marks: string, paint: Paint = 'wood'): Part[] => [part(d, paint, FINE * 2), part(d, paint, 0), ink(marks)];

function thornTree(x: number, y: number, s: number, random: Random): Part[] {
  const at = (a: number, b: number): P => [x + a * s, y - b * s];
  const lean = between(random, -0.05, 0.05);
  const fork = at(lean, 0.36);
  const ends = [-0.62, -0.38, -0.14, 0.12, 0.36, 0.6].map((a) => at(a + lean, 0.78 + between(random, -0.03, 0.05) - Math.abs(a) * 0.08));
  let d = `${through([at(-0.14, -0.03), at(-0.075, 0.03), at(lean * 0.6 - 0.05, 0.2), at(lean - 0.05, 0.38), at(lean + 0.05, 0.38), at(lean * 0.6 + 0.055, 0.2), at(0.08, 0.03), at(0.15, -0.03)])}z`;
  ends.forEach((end, i) => (d += limb([fork[0] + (i - 2.5) * s * 0.012, fork[1] + s * 0.02], end, s * 0.055, s * 0.02, (i - 2.5) * 0.05)));
  let marks = '';
  for (let i = 0; i < 5; i++) marks += `M${pt(at(-0.04 + i * 0.02, 0.03))}q${n(between(random, -2, 2))} ${n(-s * 0.09)} ${n(lean * s * 0.3)} ${n(-s * between(random, 0.14, 0.26))}`;
  const parts = wood(d, marks);
  const flat = s * 0.17;
  for (const [a, b, w, paint] of [[-0.34, 0.94, 0.3, 'moss'], [0.3, 0.96, 0.32, 'moss'], [0, 1.02, 0.34, 'leaf'], [-0.66, 0.82, 0.27, 'leaf'], [0.66, 0.83, 0.27, 'leaf'], [-0.22, 0.85, 0.3, 'leaf'], [0.24, 0.86, 0.31, 'moss']] as [number, number, number, Paint][])
    parts.push(...clump(...at(a + lean, b), w * s, flat * between(random, 0.7, 0.92), paint, random));
  return parts;
}
function baobab(x: number, y: number, s: number, random: Random): Part[] {
  const at = (a: number, b: number): P => [x + a * s, y - b * s];
  let d = `${through([at(-0.34, -0.03), at(-0.23, 0.04), at(-0.2, 0.26), at(-0.16, 0.54), at(-0.06, 0.62), at(0.08, 0.62), at(0.17, 0.54), at(0.2, 0.28), at(0.24, 0.04), at(0.36, -0.03)])}z`;
  const parts: Part[] = [];
  const tips: P[] = [];
  for (const [a, b, c, e, w] of [[-0.12, 0.5, -0.5, 0.78, 0.11], [-0.06, 0.55, -0.24, 0.96, 0.1], [0.03, 0.55, 0.06, 1.02, 0.09], [0.09, 0.54, 0.34, 0.93, 0.1], [0.14, 0.48, 0.54, 0.74, 0.1]]) {
    const end = at(c, e);
    d += limb(at(a, b), end, w * s, s * 0.026, between(random, -0.12, 0.12));
    for (const turn of [-0.6, 0, 0.6]) {
      const angle = Math.atan2(end[1] - (y - b * s), end[0] - (x + a * s)) + turn;
      const tip: P = [end[0] + Math.cos(angle) * s * 0.13, end[1] + Math.sin(angle) * s * 0.13];
      d += limb(end, tip, s * 0.024, s * 0.008, 0.1);
      tips.push(tip);
    }
  }
  let marks = '';
  for (let i = 0; i < 9; i++) {
    const a = -0.17 + i * 0.043;
    marks += `M${pt(at(a * 1.2, between(random, 0.02, 0.1)))}Q${pt(at(a * 0.9, 0.3))} ${pt(at(a * 0.8, between(random, 0.38, 0.52)))}`;
  }
  marks += `M${pt(at(-0.15, 0.2))}q${n(s * 0.05)} ${n(-s * 0.03)} ${n(s * 0.1)} 0M${pt(at(0.04, 0.33))}q${n(s * 0.05)} ${n(-s * 0.03)} ${n(s * 0.09)} 0`;
  parts.push(...wood(d, marks, 'clay'));
  tips.forEach((tip, i) => parts.push(...clump(tip[0], tip[1], s * 0.085, s * 0.07, i % 2 ? 'leaf' : 'moss', random)));
  return parts;
}
// Grass that grows from one point: long leaves that hang over at the tips, each with its vein.
function tussock(x: number, y: number, h: number, paint: Paint, random: Random): Part[] {
  const blades = Math.round(between(random, 6, 8));
  const w = h * 0.34;
  const base = (i: number): P => [x - w / 2 + (w * i) / blades, y - (i === 0 || i === blades ? 0 : h * between(random, 0.12, 0.24))];
  let from = base(0);
  let d = `M${pt(from)}`;
  let marks = '';
  for (let i = 0; i < blades; i++) {
    const out = (i + 0.5) / blades - 0.5;
    const tall = h * (1 - Math.abs(out) * 0.75) * between(random, 0.78, 1.08);
    const tip: P = [x + out * h * 1.75, y - tall + Math.abs(out) * h * 0.2];
    const to = base(i + 1);
    const over = (p: P, side: number): P => [p[0] + out * h * 0.42 + side, y - tall * 0.82];
    d += `Q${pt(over(from, -1))} ${pt(tip)}Q${pt(over(to, 1))} ${pt(to)}`;
    if (i % 2) marks += `M${pt([(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - h * 0.1])}Q${pt([(from[0] + to[0]) / 2 + out * h * 0.42, y - tall * 0.76])} ${pt([tip[0] - out * h * 0.14, tip[1] + h * 0.09])}`;
    from = to;
  }
  return [part(`${d}q${n(-w / 2)} ${n(h * 0.08)} ${n(-w)} 0z`, paint), ink(marks)];
}
// A stalk of grass in seed.
function seeds(x: number, y: number, h: number, lean: number, paint: Paint): Part[] {
  const at = (t: number): P => [x + lean * t * t, y - h * t];
  let d = '';
  for (let i = 0; i < 9; i++) {
    const [a, b] = at(0.62 + i * 0.043);
    const side = i % 2 ? 1 : -1;
    const s = 5.4 - i * 0.28;
    d += `M${pt([a, b])}q${n(side * s * 0.9)} ${n(s * 0.1)} ${n(side * s)} ${n(-s * 1.5)}q${n(-side * s * 0.9)} ${n(s * 0.2)} ${n(-side * s)} ${n(s * 1.5)}z`;
  }
  return [ink(`M${pt([x, y])}Q${pt([x, y - h * 0.5])} ${pt(at(1))}`, 0.55), part(d, paint, 0.5)];
}
function aloe(x: number, y: number, s: number, random: Random): Part[] {
  const parts: Part[] = [];
  // Two candles of flowers behind the leaves.
  for (const [a, tall] of [[-0.1, 1.28], [0.14, 1.06]]) {
    const [cx, top] = [x + a * s, y - tall * s];
    parts.push(part(limb([x, y - s * 0.2], [cx, top + s * 0.2], s * 0.05, s * 0.04), 'moss'));
    parts.push(part(`${through([[cx, top - s * 0.06], [cx + s * 0.075, top + s * 0.12], [cx + s * 0.09, top + s * 0.36], [cx, top + s * 0.44], [cx - s * 0.09, top + s * 0.36], [cx - s * 0.075, top + s * 0.12]], true)}`, 'bloom'));
    let marks = '';
    for (let row = 0; row < 7; row++) for (const side of [-1, 0, 1]) marks += `M${pt([cx + side * s * 0.045, top + s * (0.04 + row * 0.055)])}q${n(side * s * 0.03 + 1)} ${n(s * 0.02)} ${n(side * s * 0.035)} ${n(s * 0.06)}`;
    parts.push(ink(marks));
  }
  const order = [0, 8, 1, 7, 2, 6, 3, 5, 4];
  for (const i of order) {
    const out = i / 4 - 1;
    const angle = -Math.PI / 2 + out * 1.32;
    const long = s * (0.72 - Math.abs(out) * 0.06) * between(random, 0.92, 1.06);
    const tip: P = [x + Math.cos(angle) * long, y - s * 0.06 + Math.sin(angle) * long - Math.abs(out) * s * 0.12];
    const mid: P = [x + Math.cos(angle) * long * 0.55, y - s * 0.02 + Math.sin(angle) * long * 0.5];
    const w = s * 0.12;
    const [nx, ny] = [-Math.sin(angle), Math.cos(angle)];
    {
      const d = `M${pt([x + nx * w * 0.7, y + ny * w * 0.7])}Q${pt([mid[0] + nx * w * 0.8, mid[1] + ny * w * 0.8])} ${pt(tip)}Q${pt([mid[0] - nx * w * 0.8, mid[1] - ny * w * 0.8])} ${pt([x - nx * w * 0.7, y - ny * w * 0.7])}z`;
      let teeth = `M${pt([x + Math.cos(angle) * s * 0.12, y + Math.sin(angle) * s * 0.12])}Q${pt(mid)} ${pt([(mid[0] + tip[0]) / 2, (mid[1] + tip[1]) / 2])}`;
      for (let k = 1; k < 6; k++) {
        const t = k / 6.5;
        const wide = w * 0.66 * (1 - t * 0.85);
        const [px, py] = [x + (tip[0] - x) * t, y + (tip[1] - y) * t + s * 0.01];
        teeth += `M${pt([px + nx * wide, py + ny * wide])}l${n(nx * 3.4)} ${n(ny * 3.4 - 1.4)}M${pt([px - nx * wide, py - ny * wide])}l${n(-nx * 3.4)} ${n(-ny * 3.4 - 1.4)}`;
      }
      parts.push(part(d, i % 2 ? 'leaf' : 'moss'), ink(teeth));
    }
  }
  return parts;
}
function daisy(x: number, y: number, r: number, stalk: number, paint: Paint): Part[] {
  let d = '';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const at = (turn: number, far: number): P => [x + Math.cos(a + turn) * r * far, y + Math.sin(a + turn) * r * far * 0.78];
    d += `M${pt(at(-0.2, 0.3))}Q${pt(at(-0.34, 0.86))} ${pt(at(0, 1))}Q${pt(at(0.34, 0.86))} ${pt(at(0.2, 0.3))}z`;
  }
  const parts = stalk ? [ink(`M${pt([x, y])}q3 ${n(stalk * 0.5)} -1 ${n(stalk)}`, 0.6), part(`M${pt([x + 1, y + stalk * 0.6])}q${n(r * 0.6)} ${n(-r * 0.7)} ${n(r * 1.4)} ${n(-r * 0.5)}q${n(-r * 0.5)} ${n(r * 0.7)} ${n(-r * 1.4)} ${n(r * 0.5)}z`, 'leaf', 0.5)] : [];
  return [...parts, part(d, paint, 0.5), part(ring(x, y, r * 0.32), 'sun', 0.5)];
}
// A leaf with veins.
function leaf(x: number, y: number, long: number, angle: number, paint: Paint, fat = 0.34): Part[] {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const p = (a: number, b: number) => pt([x + (a * c - b * s) * long, y + (a * s + b * c) * long]);
  let veins = `M${p(-0.12, 0)}Q${p(0.4, 0.03)} ${p(0.93, 0)}`;
  for (const t of [0.22, 0.38, 0.54, 0.7]) veins += `M${p(t, 0.01)}Q${p(t + 0.08, -fat * 0.4)} ${p(t + 0.15, -fat * (0.72 - t * 0.5))}M${p(t, 0.01)}Q${p(t + 0.08, fat * 0.4)} ${p(t + 0.15, fat * (0.72 - t * 0.5))}`;
  return [part(`M${p(0, 0)}C${p(0.2, -fat)} ${p(0.66, -fat)} ${p(1, 0)}C${p(0.66, fat)} ${p(0.2, fat)} ${p(0, 0)}z`, paint), ink(veins)];
}
// A twig with pairs of small leaves, like a thorn tree has.
function feather(x: number, y: number, long: number, angle: number, paint: Paint): Part[] {
  const at = (t: number): P => [x + Math.cos(angle) * long * t, y + Math.sin(angle) * long * t + long * 0.22 * t * t];
  let d = '';
  const pairs = Math.round(long / 6.4);
  for (let i = 1; i <= pairs; i++) {
    const [px, py] = at(i / pairs);
    const size = long * 0.17 * (1.1 - Math.abs(i / pairs - 0.45));
    for (const side of i === pairs ? [0] : [-1, 1]) {
      const a = angle + side * 1.05 + 0.3 * (i / pairs);
      const [ex, ey] = [px + Math.cos(a) * size, py + Math.sin(a) * size];
      const [ox, oy] = [-Math.sin(a) * size * 0.3, Math.cos(a) * size * 0.3];
      d += `M${pt([px, py])}Q${pt([(px + ex) / 2 + ox, (py + ey) / 2 + oy])} ${pt([ex, ey])}Q${pt([(px + ex) / 2 - ox, (py + ey) / 2 - oy])} ${pt([px, py])}z`;
    }
  }
  return [ink(`M${pt([x, y])}Q${pt(at(0.5))} ${pt(at(1))}`, 0.6), part(d, paint, 0.5)];
}
// A branch that comes into the picture from a top corner.
function overhang(left: boolean, random: Random): Part[] {
  const side = (x: number) => (left ? x : WIDE - x);
  const turn = (a: number) => (left ? a : Math.PI - a);
  const spine: P[] = [[side(-12), 20], [side(58), 25], [side(118), 13], [side(178), 22]];
  const d = limb(spine[0], spine[1], 11, 8, 0.04) + limb(spine[1], spine[2], 8, 5.4, 0.05) + limb(spine[2], spine[3], 5.4, 2, -0.05) + limb([side(40), 24], [side(84), 52], 5, 2, 0.1);
  let thorns = '';
  for (const [a, b] of [[22, 16], [78, 17], [104, 11], [146, 14], [62, 42]]) thorns += `M${pt([side(a), b])}l${n(left ? 4 : -4)} -11M${pt([side(a + 3), b])}l${n(left ? 9 : -9)} -7`;
  const parts: Part[] = [];
  for (const [a, b, long, angle] of [[30, 27, 62, 1.25], [66, 28, 58, 1.0], [100, 20, 62, 1.35], [132, 17, 52, 0.9], [160, 20, 50, 1.2], [178, 22, 46, 0.35], [84, 52, 46, 0.7], [84, 52, 42, 1.7]])
    parts.push(...feather(side(a), b, long * between(random, 0.9, 1.1), turn(angle), random() > 0.5 ? 'leaf' : 'moss'));
  return [...parts, ...wood(d, ''), ink(thorns, 0.55)];
}

// ---- Water ----

function lily(x: number, y: number, w: number, flower: boolean): Part[] {
  const h = w * 0.3;
  let veins = '';
  for (let i = 0; i < 9; i++) {
    const a = 0.5 + (i / 8) * 5.2;
    veins += `M${pt([x, y])}L${pt([x + Math.cos(a) * w * 0.4, y + Math.sin(a) * h * 0.8])}`;
  }
  const parts = [part(`M${pt([x, y])}L${pt([x + w * 0.47, y + h * 0.3])}A${n(w / 2)} ${n(h)} 0 1 1 ${pt([x + w * 0.47, y - h * 0.3])}z`, 'leaf'), ink(veins)];
  if (!flower) return parts;
  for (const [out, tall, paint] of [[-0.8, 0.62, 'pale'], [0.8, 0.62, 'pale'], [-0.45, 0.86, 'bloom'], [0.45, 0.86, 'bloom'], [0, 1, 'pale']] as [number, number, Paint][]) {
    const [tx, ty] = [x - w * 0.1 + out * w * 0.32, y - h * 0.3 - tall * w * 0.4];
    const [bx, by] = [x - w * 0.1, y - h * 0.2];
    parts.push(part(`M${pt([bx - 3, by])}Q${pt([(bx + tx) / 2 - w * 0.1, (by + ty) / 2])} ${pt([tx, ty])}Q${pt([(bx + tx) / 2 + w * 0.1, (by + ty) / 2])} ${pt([bx + 3, by])}z`, paint, 0.5));
  }
  return parts;
}
function papyrus(x: number, y: number, h: number, lean: number, random: Random): Part[] {
  const top: P = [x + lean, y - h];
  let d = '';
  const rays = 15;
  for (let i = 0; i < rays; i++) {
    const a = -Math.PI / 2 + (i / (rays - 1) - 0.5) * 3.5;
    const long = h * 0.22 * between(random, 0.86, 1.1);
    const tip: P = [top[0] + Math.cos(a) * long, top[1] + Math.sin(a) * long + long * 0.12];
    const [ox, oy] = [-Math.sin(a) * long * 0.055, Math.cos(a) * long * 0.055];
    d += `M${pt(top)}Q${pt([(top[0] + tip[0]) / 2 + ox, (top[1] + tip[1]) / 2 + oy])} ${pt(tip)}Q${pt([(top[0] + tip[0]) / 2 - ox, (top[1] + tip[1]) / 2 - oy])} ${pt(top)}z`;
  }
  return [part(limb([x, y], top, 5, 3, 0.04), 'moss'), part(d, 'leaf', 0.5)];
}
function reed(x: number, y: number, h: number, lean: number): Part[] {
  const [tx, ty] = [x + lean, y - h];
  return [part(limb([x, y], [tx, ty], 3.4, 2.4, 0.03), 'moss'), part(`M${pt([tx - 4, ty + 2])}v-25a4 4 0 0 1 8 0v25a4 4 0 0 1 -8 0z`, 'wood'), ink(`M${pt([tx, ty - 28])}v-13M${pt([tx - 2, ty - 1])}v-20M${pt([tx + 1.6, ty - 1])}v-20`)];
}
function ripples(y: number, random: Random) {
  let d = '';
  for (let i = 0; i < 34; i++) {
    const w = between(random, 16, 52);
    const [a, b] = [between(random, -10, WIDE - 20), y + Math.pow(random(), 0.8) * (HIGH - y)];
    d += `M${pt([a, b])}q${n(w / 4)} -3.6 ${n(w / 2)} 0t${n(w / 2)} 0`;
  }
  return ink(d, 0.5);
}

// ---- Whole scenes ----

function perch(y: number, random: Random): Part[] {
  const parts: Part[] = [];
  const top: P[] = [[-14, y + 13], [70, y + 5], [150, y + 8], [240, y + 4], [330, y + 2], [420, y - 7], [500, y - 13], [570, y - 24]];
  const low: P[] = top.map(([x, b], i): P => [x, b + 27 - i * 0.9 + between(random, -2.5, 2.5)]).reverse();
  let d = `${through(top)}L${pt(low[0])}${through(low).slice(1).replace(/^[^C]*/, '')}z`;
  // Side twigs with leaves on them.
  const twigs: [number, number, number, number][] = [[58, -1, -2.1, 74], [104, 1, 1.9, 60], [150, 1, 0.9, 54], [448, -1, -0.95, 78], [500, 1, 1.35, 66], [402, 1, 2.1, 52], [522, -1, -2.0, 52]];
  for (const [x, up, angle, long] of twigs) {
    const base = y + (x > 330 ? (330 - x) * 0.1 : 6) + (up > 0 ? 20 : 4);
    const tip: P = [x + Math.cos(angle) * long, base + Math.sin(angle) * long];
    d += limb([x, base], tip, 7, 2, 0.08);
    const leaves = 7;
    for (let i = 0; i < leaves; i++) {
      const t = 0.3 + (i / (leaves - 1)) * 0.7;
      const s = i === leaves - 1 ? 0 : i % 2 ? 1 : -1;
      parts.push(...leaf(x + (tip[0] - x) * t, base + (tip[1] - base) * t, between(random, 27, 36), angle + s * 0.95 + between(random, -0.15, 0.15), i % 3 ? 'leaf' : 'moss', 0.27));
    }
  }
  let bark = '';
  for (let i = 0; i < 26; i++) {
    const [x, t] = [between(random, 0, 520), between(random, 0.2, 0.85)];
    const b = y + (x > 330 ? (330 - x) * 0.105 + 3 : 6) + 26 * t;
    bark += `M${pt([x, b])}q${n(between(random, 8, 20))} ${n(between(random, -3, 2))} ${n(between(random, 22, 46))} ${n(x > 330 ? -3.4 : -0.6)}`;
  }
  bark += `M${pt([216, y + 20])}q9 -9 18 0q-9 8 -18 0zM${pt([220, y + 20])}q5 -4 10 0`;
  return [...parts, ...wood(d, bark)];
}
// The nest of a weaver, hanging from a thread of grass.
function nest(x: number, y: number, s: number): Part[] {
  let marks = '';
  for (let row = 0; row < 7; row++) for (let i = -3; i <= 3; i++) if (Math.abs(i) < 3.6 - Math.abs(row - 3) * 0.5) marks += `M${pt([x + i * s * 0.11 - s * 0.05, y + s * (0.16 + row * 0.1)])}q${n(s * 0.05)} ${n(s * (row % 2 ? 0.07 : -0.05))} ${n(s * 0.11)} ${n(s * 0.02)}`;
  return [ink(`M${pt([x, 0])}Q${pt([x + 3, y * 0.5])} ${pt([x, y])}`, 0.7), part(through([[x, y - 2], [x + s * 0.3, y + s * 0.2], [x + s * 0.44, y + s * 0.52], [x + s * 0.26, y + s * 0.82], [x, y + s * 0.8], [x - s * 0.3, y + s * 0.84], [x - s * 0.42, y + s * 0.5], [x - s * 0.28, y + s * 0.18]], true), 'grass'), ink(marks), part(through([[x - s * 0.02, y + s * 0.62], [x + s * 0.16, y + s * 0.7], [x + s * 0.06, y + s * 0.84], [x - s * 0.12, y + s * 0.76]], true), 'wood', 0.5)];
}

export function fineScene(place: Place, seed: number, feet: number): { behind: Part[]; front: Part[] } {
  const random = dice(seed * 104729 + 7);
  const left = seed % 2 === 0;
  const night = place === 'night';
  const side = (x: number) => (left ? x : WIDE - x);
  const land = place === 'branch' || night ? 372 : feet - 72;
  const behind = sky(side(456), night ? 74 : place === 'branch' ? 92 : 78, night, random);
  const front: Part[] = [];
  if (!night) behind.push(...bank(side(96) - 100, 150, 180, 30, random), ...bank(side(388) - 60, 176, 130, 22, random), birds(side(210) - 40, 96, random));
  else behind.push(...bank(side(420) - 90, 128, 170, 24, random));

  // The land far away: hills, a koppie, a row of trees.
  behind.push(...slope(land - 34, seed, 'hill', random));
  behind.push(...koppie(side(place === 'water' ? 380 : 392), land - 8, place === 'branch' || night ? 74 : 116, random));
  behind.push(...treeline(land - 8, 13, 'moss', random));
  if (place === 'branch' || night) {
    behind.push(...slope(land + 6, seed + 2, 'grass', random), ...thornTree(side(108), land + 30, 78, random), ...tussock(side(250), HIGH + 2, 34, 'straw', random), ...tussock(side(330), HIGH + 3, 40, 'grass', random), ...tussock(side(470), HIGH + 3, 38, 'straw', random));
    if (seed % 3 === 0 && !night) behind.push(...nest(side(66), 44, 74), ...nest(side(128), 20, 58));
    else behind.push(...overhang(left, random));
    behind.push(...perch(feet - 7, random));
    return { behind, front };
  }
  behind.push(...slope(land + 3, seed + 1, 'grass', random));
  behind.push(...(seed % 3 === 1 ? baobab(side(92), land + 34, 190, random) : thornTree(side(96), land + 30, 178, random)));
  behind.push(...thornTree(side(500), land + 24, 104, random));
  if (place === 'water') {
    behind.push(...treeline(feet - 34, 12, 'leaf', random));
    behind.push(part(`${through([[-10, feet - 26], [130, feet - 30], [280, feet - 24], [420, feet - 31], [WIDE + 10, feet - 25]])}V${HIGH + 4}H-10z`, 'water'), ripples(feet - 16, random));
    front.push(...lily(side(178), HIGH - 12, 62, true), ...lily(side(262), HIGH - 6, 48, false), ...lily(side(338), HIGH - 11, 54, seed % 4 < 2));
    for (const [x, h, lean] of [[14, 170, -6], [40, 214, 8], [66, 150, 16]]) behind.push(...papyrus(side(x), HIGH + 4, h, left ? lean : -lean, random));
    for (const [x, h, lean] of [[522, 146, 6], [538, 178, 4], [504, 112, -8]]) behind.push(...reed(side(x), HIGH + 4, h, left ? lean : -lean));
    for (const [x, h] of [[4, 78], [44, 60], [84, 48], [486, 50], [520, 70], [552, 84]]) front.push(...tussock(side(x), HIGH + 4, h, x % 4 ? 'leaf' : 'moss', random));
    return { behind, front };
  }
  behind.push(...overhang(left, random));
  if (place === 'close') {
    behind.push(...aloe(side(500), HIGH - 6, 118, random));
    for (const [x, h, paint] of [[-2, 128, 'straw'], [44, 92, 'grass'], [510, 96, 'grass'], [556, 126, 'straw'], [86, 56, 'straw'], [470, 58, 'straw']] as [number, number, Paint][]) front.push(...tussock(side(x), HIGH + 6, h, paint, random));
    for (const [x, h, lean] of [[24, 168, -12], [60, 138, 10], [530, 160, 10]]) front.push(...seeds(side(x), HIGH + 4, h, left ? lean : -lean, 'straw'));
    front.push(...daisy(side(102), HIGH - 26, 13, 30, 'bloom'), ...daisy(side(450), HIGH - 24, 12, 28, 'pale'));
    return { behind, front };
  }
  behind.push(part(`${through([[-10, feet - 22], [120, feet - 28], [270, feet - 20], [420, feet - 27], [WIDE + 10, feet - 21]])}V${HIGH + 4}H-10z`, 'sand'));
  let ground = '';
  for (let i = 0; i < 46; i++) ground += `M${pt([between(random, 0, WIDE), between(random, feet - 12, HIGH - 4)])}q3 -2.6 ${n(between(random, 5, 9))} ${n(between(random, -1, 1))}`;
  behind.push(ink(ground));
  behind.push(...aloe(side(474), feet - 4, 84, random));
  for (const [x, h] of [[150, 40], [214, 34], [300, 36], [372, 38]]) behind.push(...tussock(side(x), feet - 8, h, x % 4 ? 'grass' : 'straw', random));
  for (const [x, h, lean] of [[16, 128, -8], [52, 104, 12], [534, 118, 8]]) front.push(...seeds(side(x), HIGH + 4, h, left ? lean : -lean, 'straw'));
  for (const [x, h, paint] of [[-4, 88, 'grass'], [36, 62, 'straw'], [84, 44, 'grass'], [140, 34, 'straw'], [236, 28, 'grass'], [326, 30, 'straw'], [414, 38, 'grass'], [462, 48, 'straw'], [512, 64, 'grass'], [556, 86, 'straw']] as [number, number, Paint][]) front.push(...tussock(side(x), HIGH + 5, h, paint, random));
  front.push(...boulder(side(188), HIGH + 3, 54, 24, random), ...boulder(side(382), HIGH + 4, 40, 18, random, 'clay'));
  front.push(...daisy(side(112), HIGH - 22, 11, 26, 'bloom'), ...daisy(side(440), HIGH - 26, 11, 30, 'bloom'), ...daisy(side(276), HIGH - 14, 9, 18, 'pale'));
  return { behind, front };
}
