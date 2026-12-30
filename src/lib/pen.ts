// Draws an animal from a photo the way a person would for a colouring book: smooth pen lines, and
// nothing of the background. Two small models help: one says where the animal is, the other where
// its edges are (lib/drawer.ts runs them). Everything here is plain arithmetic, on the phone.
import type { Drawer } from '@/lib/drawer';
import type { Ink } from '@/lib/ink';

export type Style = 'kids' | 'adults';
export type Dots = { data: ArrayLike<number>; width: number; height: number }; // four numbers per dot
type Rect = { x: number; y: number; w: number; h: number };
type Line = { points: number[]; strength: number; outside: boolean }; // x, y, x, y, …

export const SHAPE = 1024 / 792; // of the drawing on the page
const SEEN = 320;
const STYLE = {
  // Which size the edges are looked for at, how soft the photo is first, how clear an edge must be,
  // the shortest line (as a part of the width), how even the lines are, how thick the pen is, and
  // how far a loose end may reach for the next line.
  kids: { width: 512, height: 396, soft: 1.6, clear: 0.42, short: 0.05, even: 14, pen: 0.0066, rim: 0.0092, reach: 0.07 },
  adults: { width: 1024, height: 792, soft: 0.6, clear: 0.3, short: 0.017, even: 5, pen: 0.0023, rim: 0.0042, reach: 0.022 },
};
const breathe = () => new Promise((resolve) => setTimeout(resolve, 0));

// A part of the photo, made w x h. What lies outside the photo becomes white paper.
export function part({ data, width, height }: Dots, from: Rect, w: number, h: number) {
  const out = new Float32Array(w * h * 3).fill(255);
  const [sx, sy] = [from.w / w, from.h / h];
  const [nx, ny] = [Math.max(1, Math.min(4, Math.round(sx))), Math.max(1, Math.min(4, Math.round(sy)))];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let [r, g, b, n] = [0, 0, 0, 0];
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const px = from.x + (x + (i + 0.5) / nx) * sx - 0.5;
          const py = from.y + (y + (j + 0.5) / ny) * sy - 0.5;
          if (px < -0.5 || py < -0.5 || px > width - 0.5 || py > height - 0.5) continue;
          const [x0, y0] = [Math.max(0, Math.floor(px)), Math.max(0, Math.floor(py))];
          const [x1, y1] = [Math.min(width - 1, x0 + 1), Math.min(height - 1, y0 + 1)];
          const [fx, fy] = [Math.max(0, px - x0), Math.max(0, py - y0)];
          const [a, c, d, e] = [(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy];
          const [p, q, s, t] = [(y0 * width + x0) * 4, (y0 * width + x1) * 4, (y1 * width + x0) * 4, (y1 * width + x1) * 4];
          r += data[p] * a + data[q] * c + data[s] * d + data[t] * e;
          g += data[p + 1] * a + data[q + 1] * c + data[s + 1] * d + data[t + 1] * e;
          b += data[p + 2] * a + data[q + 2] * c + data[s + 2] * d + data[t + 2] * e;
          n++;
        }
      if (!n) continue;
      const i = (y * w + x) * 3;
      out[i] = r / n;
      out[i + 1] = g / n;
      out[i + 2] = b / n;
    }
  return out;
}

// Soft focus, for `step` values next to each other.
export function soften(from: Float32Array, w: number, h: number, step: number, sigma: number) {
  if (sigma < 0.3) return from;
  const reach = Math.ceil(sigma * 2.5);
  const share = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * sigma * sigma)));
  const all = share.reduce((sum, one) => sum + one, 0);
  const pass = (source: Float32Array, wide: boolean) => {
    const out = new Float32Array(source.length);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        for (let k = 0; k < step; k++) {
          let sum = 0;
          for (let i = -reach; i <= reach; i++) {
            const at = wide ? y * w + Math.min(w - 1, Math.max(0, x + i)) : Math.min(h - 1, Math.max(0, y + i)) * w + x;
            sum += source[at * step + k] * share[i + reach];
          }
          out[(y * w + x) * step + k] = sum / all;
        }
    return out;
  };
  return pass(pass(from, true), false);
}

// From 0 to 1, whatever it was.
function even(from: Float32Array) {
  let [least, most] = [Infinity, -Infinity];
  for (const value of from) {
    if (value < least) least = value;
    if (value > most) most = value;
  }
  return from.map((value) => (value - least) / (most - least || 1));
}

// Where the animal is. It looks twice, the second time in a mirror: what one look misses, the other
// often sees.
async function animalIn(dots: Dots, from: Rect, drawer: Drawer, quick = false) {
  const points = part(dots, from, SEEN, SEEN);
  const all = SEEN * SEEN;
  let bright = 1;
  for (const value of points) if (value > bright) bright = value;
  const [middle, spread] = [[0.485, 0.456, 0.406], [0.229, 0.224, 0.225]];
  const look = async (mirror: boolean) => {
    const data = new Float32Array(all * 3);
    for (let i = 0; i < all; i++) {
      const at = mirror ? i - (i % SEEN) + SEEN - 1 - (i % SEEN) : i;
      for (let c = 0; c < 3; c++) data[c * all + i] = (points[at * 3 + c] / bright - middle[c]) / spread[c];
    }
    return even(await drawer('animal', data, [1, 3, SEEN, SEEN]));
  };
  if (quick) return look(false);
  const [plain, mirrored] = await Promise.all([look(false), look(true)]);
  return plain.map((value, i) => Math.max(value, mirrored[i - (i % SEEN) + SEEN - 1 - (i % SEEN)]));
}

async function edgesIn(points: Float32Array, w: number, h: number, drawer: Drawer) {
  const data = new Float32Array(points.length); // blue comes first here
  for (let i = 0; i < points.length; i += 3) [data[i], data[i + 1], data[i + 2]] = [points[i + 2], points[i + 1], points[i]];
  return even(await drawer('edges', data, [1, h, w, 3]));
}

// The part of the photo with the animal in it, with some room around it and the shape of the page.
function around(mask: Float32Array, from: Rect, dots: Dots): Rect {
  const [across, down] = [new Float32Array(SEEN), new Float32Array(SEEN)];
  let all = 0;
  mask.forEach((value, i) => {
    if (value < 0.5) return;
    across[i % SEEN]++;
    down[Math.floor(i / SEEN)]++;
    all++;
  });
  if (all < SEEN * SEEN * 0.004) return whole(dots);
  const ends = (count: Float32Array) => {
    let [first, last, sum] = [-1, SEEN - 1, 0];
    for (let i = 0; i < SEEN; i++) {
      sum += count[i];
      if (first < 0 && sum > all * 0.004) first = i;
      if (sum < all * 0.996) last = i + 1;
    }
    return [first / SEEN, (last + 1) / SEEN];
  };
  const [[l, r], [t, b]] = [ends(across), ends(down)];
  const [x, y, w, h] = [from.x + l * from.w, from.y + t * from.h, (r - l) * from.w, (b - t) * from.h];
  const room = 0.09 * Math.max(w, h);
  let [wide, high] = [w + room * 2, h + room * 2];
  if (wide / high > SHAPE) high = wide / SHAPE;
  else wide = high * SHAPE;
  // Rather a little less room than empty paper beside a photo that ends there.
  const most = Math.min(dots.width, dots.height * SHAPE);
  if (wide > most && w < most * 1.12 && h < (most / SHAPE) * 1.12) [wide, high] = [most, most / SHAPE];
  // Stay inside the photo where that is possible.
  const place = (middle: number, size: number, most: number) => (size >= most ? Math.min(0, Math.max(most - size, middle - size / 2)) : Math.max(0, Math.min(most - size, middle - size / 2)));
  return { x: place(x + w / 2, wide, dots.width), y: place(y + h / 2, high, dots.height), w: wide, h: high };
}
function whole({ width, height }: Dots): Rect {
  const [w, h] = width / height > SHAPE ? [width, width / SHAPE] : [height * SHAPE, height];
  return { x: (width - w) / 2, y: (height - h) / 2, w, h };
}

// How much a place belongs to the animal, at any size.
const reader = (mask: Float32Array, w: number, h: number) => (x: number, y: number) => {
  const [u, v] = [Math.min(SEEN - 1.001, Math.max(0, (x / w) * SEEN - 0.5)), Math.min(SEEN - 1.001, Math.max(0, (y / h) * SEEN - 0.5))];
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [f, g] = [u - i, v - j];
  const at = j * SEEN + i;
  return (mask[at] * (1 - f) + mask[at + 1] * f) * (1 - g) + (mask[at + SEEN] * (1 - f) + mask[at + SEEN + 1] * f) * g;
};

// Makes thick edges one dot wide (Zhang and Suen's way).
function thin(on: Uint8Array, w: number, h: number) {
  let left: number[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!x || !y || x === w - 1 || y === h - 1) on[i] = 0;
      else if (on[i]) left.push(i);
    }
  const around = [-w, -w + 1, 1, w + 1, w, w - 1, -1, -w - 1];
  for (let changed = true; changed; ) {
    changed = false;
    for (const odd of [true, false]) {
      const gone: number[] = [];
      for (const i of left) {
        let [count, turns] = [0, 0];
        for (let k = 0; k < 8; k++) {
          const now = on[i + around[k]];
          count += now;
          if (!now && on[i + around[(k + 1) % 8]]) turns++;
        }
        if (count < 2 || count > 6 || turns !== 1) continue;
        const [n, e, s, o] = [on[i - w], on[i + 1], on[i + w], on[i - 1]];
        if (odd ? n * e * s || e * s * o : n * e * o || n * s * o) continue;
        gone.push(i);
      }
      for (const i of gone) on[i] = 0;
      if (gone.length) {
        changed = true;
        left = left.filter((i) => on[i]);
      }
    }
  }
  return left;
}

// Follows the dots from end to end. At a crossing it goes straight on.
function follow(dots: number[], on: Uint8Array, w: number) {
  const steps = [1, w, -1, -w, w + 1, w - 1, -w + 1, -w - 1];
  const free = Uint8Array.from(on);
  const near = (i: number) => steps.filter((step) => free[i + step]).length;
  const lines: number[][] = [];
  const walk = (start: number) => {
    const line = [start];
    free[start] = 0;
    for (let i = start; ; ) {
      const from = line[Math.max(0, line.length - 6)];
      const [dx, dy] = [(i % w) - (from % w), Math.floor(i / w) - Math.floor(from / w)];
      let [best, value] = [0, -Infinity];
      for (const step of steps) {
        if (!free[i + step]) continue;
        const [x, y] = [((i + step) % w) - (i % w), Math.floor((i + step) / w) - Math.floor(i / w)];
        const straight = (x * dx + y * dy) / (Math.hypot(x, y) * (Math.hypot(dx, dy) || 1)) - Math.hypot(x, y) * 0.05;
        if (straight > value) [best, value] = [step, straight];
      }
      if (!best || (line.length > 6 && value < -0.35)) return line;
      i += best;
      free[i] = 0;
      line.push(i);
    }
  };
  for (const i of dots) if (free[i] && near(i) === 1) lines.push(walk(i));
  for (const i of dots) if (free[i]) lines.push(walk(i));
  return lines;
}

// Takes the shake out of a line. A line that ends where it began stays closed.
function smooth(points: number[], times: number, dot: number) {
  const n = points.length / 2;
  const closed = n > 12 && Math.hypot(points[0] - points[n * 2 - 2], points[1] - points[n * 2 - 1]) < dot * 2.5;
  let now = points;
  for (let k = 0; k < times; k++) {
    const next = now.slice();
    for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) {
      const [a, b] = [(i + n - 1) % n, (i + 1) % n];
      next[i * 2] = (now[a * 2] + now[i * 2] * 2 + now[b * 2]) / 4;
      next[i * 2 + 1] = (now[a * 2 + 1] + now[i * 2 + 1] * 2 + now[b * 2 + 1]) / 4;
    }
    now = next;
  }
  return closed ? [...now, now[0], now[1]] : now;
}

// The edge of the animal as one line, for where the photo itself shows no edge.
function rimOf(at: (x: number, y: number) => number, w: number, h: number) {
  const on = new Uint8Array(w * h);
  const inside = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) inside[y * w + x] = at(x + 0.5, y + 0.5) > 0.5 ? 1 : 0;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (inside[i] && !(inside[i - 1] && inside[i + 1] && inside[i - w] && inside[i + w])) on[i] = 1;
    }
  return { on, dots: thin(on, w, h) };
}

// How far every dot is from the nearest marked one, roughly.
function farFrom(on: Uint8Array, w: number, h: number) {
  const far = Float32Array.from(on, (one) => (one ? 0 : 1e6));
  const look = (i: number, j: number, more: number) => {
    if (far[j] + more < far[i]) far[i] = far[j] + more;
  };
  for (let y = 1; y < h; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      look(i, i - 1, 1);
      look(i, i - w, 1);
      look(i, i - w - 1, 1.41);
      look(i, i - w + 1, 1.41);
    }
  for (let y = h - 2; y >= 0; y--)
    for (let x = w - 2; x > 0; x--) {
      const i = y * w + x;
      look(i, i + 1, 1);
      look(i, i + w, 1);
      look(i, i + w + 1, 1.41);
      look(i, i + w - 1, 1.41);
    }
  return far;
}

export type PenDrawing = { width: number; height: number; style: Style; lines: Line[]; from: Rect };

// The part of the photo that goes on the page, and where the animal is in it.
export type Found = { from: Rect; mask: Float32Array };

// `all`: the whole photo, so the lines fit on top of it. Otherwise it zooms in on the animal.
export async function findAnimal(dots: Dots, drawer: Drawer, all = false): Promise<Found> {
  const photo = { x: 0, y: 0, w: dots.width, h: dots.height };
  const first = await animalIn(dots, photo, drawer, !all); // roughly where it is
  if (all) return { from: photo, mask: sure(first) };
  const from = around(first, photo, dots);
  await breathe();
  return { from, mask: sure(await animalIn(dots, from, drawer)) };
}
// Nothing stands out: then the whole picture counts.
const sure = (mask: Float32Array) => (mask.reduce((sum, value) => sum + (value > 0.5 ? 1 : 0), 0) < SEEN * SEEN * 0.01 ? mask.map(() => 1) : mask);
// Is this dot of a w x h picture on the animal?
export function onAnimal(mask: Float32Array, w: number, h: number) {
  const at = reader(soften(mask, SEEN, SEEN, 1, 2), w, h);
  return (x: number, y: number) => at(x + 0.5, y + 0.5);
}

export async function penLines(dots: Dots, { from, mask }: Found, style: Style, drawer: Drawer): Promise<PenDrawing> {
  const how = STYLE[style];
  const w = how.width;
  const h = Math.max(64, Math.round((w * from.h) / from.w / 8) * 8);
  const edges = await edgesIn(soften(part(dots, from, w, h), w, h, 3, how.soft), w, h, drawer);
  await breathe();
  const at = reader(soften(mask, SEEN, SEEN, 1, style === 'kids' ? 2.2 : 1), w, h);

  // Only what belongs to the animal, and the very edge of it.
  const [inPhoto, border] = [(x: number, y: number) => {
    const [px, py] = [from.x + (x / w) * from.w, from.y + (y / h) * from.h];
    const gap = (from.w / w) * 3;
    return px > gap && py > gap && px < dots.width - gap && py < dots.height - gap;
  }, 3];
  const on = new Uint8Array(w * h);
  const clear = (near: number, i: number) => (near > 0.3 ? edges[i] > how.clear : edges[i] * near > how.clear * 0.45);
  for (let y = border; y < h - border; y++)
    for (let x = border; x < w - border; x++) {
      const i = y * w + x;
      if (edges[i] > how.clear * 0.9 && inPhoto(x, y) && clear(at(x, y), i)) on[i] = 1;
    }
  const spine = thin(on, w, h);
  const rim = rimOf(at, w, h);
  const toRim = farFrom(rim.on, w, h);
  await breathe();

  const lines: Line[] = [];
  const drawn = new Uint8Array(w * h);
  const add = (path: number[], outside?: boolean) => {
    const length = path.length;
    let [sum, close] = [0, 0];
    for (const i of path) {
      sum += edges[i];
      if (toRim[i] < w * 0.012) close++;
    }
    const edge = outside ?? close > length * 0.6;
    if (!outside && length < how.short * w * (edge ? 0.7 : 1)) return;
    for (const i of path) drawn[i] = 1;
    lines.push({ points: smooth(path.flatMap((i) => [((i % w) + 0.5) / w, (Math.floor(i / w) + 0.5) / w]), how.even, 1 / w), strength: outside ? 0.7 : sum / length, outside: edge });
  };
  for (const path of follow(spine, on, w)) add(path);
  // Close the gaps in the outline, so colours stay inside.
  const far = farFrom(drawn, w, h);
  const gap = w * (style === 'kids' ? 0.02 : 0.009);
  const missing = new Uint8Array(w * h);
  for (const i of rim.dots) if (far[i] > gap && inPhoto(i % w, Math.floor(i / w)) && i % w > border * 2 && i % w < w - border * 2) missing[i] = 1;
  for (const path of follow(rim.dots.filter((i) => missing[i]), missing, w)) if (path.length > gap) add(path, true);
  join(lines, w, h, how.reach);
  return { width: w, height: h, style, lines, from };
}

// Draws loose ends on to the nearest line, the way a pen would, so there are no gaps for the
// colours to run through. Short strokes, like fur, stay loose.
function join(lines: Line[], w: number, h: number, reach: number) {
  const cell = reach;
  const places = new Map<number, [number, number, number, number][]>(); // x, y, which line, which point
  const placeOf = (x: number, y: number) => Math.floor(y / cell) * 1000 + Math.floor(x / cell);
  const tall = h / w;
  lines.forEach(({ points }, which) => {
    for (let i = 0; i < points.length; i += 2) {
      const [x, y] = [points[i], points[i + 1] * tall];
      const place = placeOf(x, y);
      if (!places.has(place)) places.set(place, []);
      places.get(place)!.push([x, y, which, i / 2]);
    }
  });
  const longest = lines.map(({ points }) => (points.length / 2) / w);
  lines.forEach((line, which) => {
    const { points } = line;
    const n = points.length / 2;
    if (longest[which] < reach || (points[0] === points[n * 2 - 2] && points[1] === points[n * 2 - 1])) return;
    const ends: number[][] = [[], []];
    for (const side of [0, 1]) {
      const [tip, back] = side ? [n - 1, Math.max(0, n - 9)] : [0, Math.min(n - 1, 8)];
      const [x, y] = [points[tip * 2], points[tip * 2 + 1] * tall];
      const [dx, dy] = [x - points[back * 2], y - points[back * 2 + 1] * tall];
      const size = Math.hypot(dx, dy) || 1;
      let [best, cost] = [undefined as [number, number, number, number] | undefined, reach];
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++)
          for (const one of places.get(placeOf(x + i * cell, y + j * cell)) ?? []) {
            if (one[2] === which && Math.abs(one[3] - tip) < n * 0.6) continue;
            if (longest[one[2]] < reach * 0.7) continue;
            const far = Math.hypot(one[0] - x, one[1] - y);
            const ahead = far < 0.003 ? 1 : ((one[0] - x) * dx + (one[1] - y) * dy) / (far * size);
            if (ahead > 0.2 && far * (1.6 - ahead * 0.6) < cost) [best, cost] = [one, far * (1.6 - ahead * 0.6)];
          }
      if (!best) continue;
      // A gentle bend instead of a corner.
      const [bx, by] = [best[0], best[1]];
      const far = Math.hypot(bx - x, by - y);
      const [mx, my] = [x + (dx / size) * far * 0.5, y + (dy / size) * far * 0.5];
      const steps = Math.max(2, Math.round(far * w * 0.5));
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        ends[side].push((1 - t) ** 2 * x + 2 * t * (1 - t) * mx + t * t * bx, ((1 - t) ** 2 * y + 2 * t * (1 - t) * my + t * t * by) / tall);
      }
    }
    const first: number[] = [];
    for (let i = ends[0].length - 2; i >= 0; i -= 2) first.push(ends[0][i], ends[0][i + 1]);
    line.points = [...first, ...points, ...ends[1]];
  });
}

// One stroke of the pen on the paper, with round ends and soft edges. `thick` gives half the width
// at each point.
export function stroke({ width, height, ink }: Ink, points: number[], thick: (i: number) => number, black = 255) {
  for (let i = 0; i < points.length / 2 - 1; i++) {
    const r = thick(i);
    const [ax, ay, bx, by] = [points[i * 2], points[i * 2 + 1], points[i * 2 + 2], points[i * 2 + 3]];
    const [dx, dy] = [bx - ax, by - ay];
    const size = dx * dx + dy * dy || 1e-9;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - r - 1)); y <= Math.min(height - 1, Math.max(ay, by) + r + 1); y++)
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - r - 1)); x <= Math.min(width - 1, Math.max(ax, bx) + r + 1); x++) {
        const [px, py] = [x + 0.5 - ax, y + 0.5 - ay];
        const t = Math.max(0, Math.min(1, (px * dx + py * dy) / size));
        const now = black * Math.min(1, Math.max(0, r + 0.5 - Math.hypot(px - t * dx, py - t * dy)));
        if (now > ink[y * width + x]) ink[y * width + x] = now;
      }
  }
}

// Puts the lines on paper, at any size.
export function inked({ width: w, height: h, style, lines }: PenDrawing, width: number): Ink {
  const how = STYLE[style];
  const height = Math.round((width * h) / w);
  const paper = { width, height, ink: new Uint8Array(width * height) };
  for (const { points, strength, outside } of lines) {
    const n = points.length / 2;
    const full = ((outside ? how.rim : how.pen) * width * (style === 'kids' ? 1 : 0.65 + 0.5 * Math.min(1, strength))) / 2;
    // Adults' lines get thinner towards their ends, like a real pen.
    stroke(paper, points.map((value) => value * width), (i) => Math.max(0.55, full * (style === 'kids' ? 1 : Math.min(1, 0.45 + (Math.min(i, n - 2 - i) / Math.min(n / 2, 14)) * 0.55))));
  }
  return paper;
}
