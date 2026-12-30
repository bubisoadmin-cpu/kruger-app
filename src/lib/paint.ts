// Turns a photo into a paint-by-number picture. All of it happens on the phone:
// pick the main colours, clean up tiny specks, then draw smooth outlines round each shape.
import { decode } from 'jpeg-js';

import { inkFrom, inkPicture } from '@/lib/ink';
import { base64Of } from '@/lib/photo-files';
import { shrink } from '@/lib/shrink';

export type Shape = { color: number; path: string; x: number; y: number; room: number };
export type Painting = {
  width: number;
  height: number;
  colors: string[];
  shapes: Shape[];
  owner: Int32Array; // which shape each dot of the picture belongs to
};
// With the animal's own lines, as a see-through picture to lay over the paint.
export type LinedPainting = Painting & { lines: string };

// More colours means more, smaller shapes.
export const LEVELS = [
  { label: 'Easy', colors: 12, dots: 170, least: 36 },
  { label: 'Medium', colors: 20, dots: 250, least: 28 },
  { label: 'Tricky', colors: 30, dots: 330, least: 34 },
];

const breathe = () => new Promise((resolve) => setTimeout(resolve, 0));

// The dots of a photo, made smaller first.
export async function dotsOf(uri: string, longest: number) {
  const small = await shrink(uri, longest, 0.95);
  const text = atob(await base64Of(small.uri));
  const bytes = Uint8Array.from(text, (letter) => letter.charCodeAt(0));
  return decode(bytes, { useTArray: true });
}

export async function paintingFrom(uri: string, size: number): Promise<LinedPainting> {
  const level = LEVELS.find((one) => one.colors === size) ?? LEVELS[1];
  const [few, many] = [await dotsOf(uri, level.dots), await dotsOf(uri, 800)];
  await breathe(); // lets the "Mixing the paint" message show
  const lines = inkPicture(inkFrom(many.data, many.width, many.height, Math.max(many.width, many.height) / 1000, true));
  await breathe();
  return { ...makePainting(few.data, few.width, few.height, level.colors, level.least), lines };
}

// `animal` marks the dots of the animal: then no shape runs from the animal into what is behind it.
export function makePainting(rgba: ArrayLike<number>, width: number, height: number, count: number, least: number, animal?: Uint8Array): Painting {
  const total = width * height;

  // 1. Soften, so fur and grass don't break into thousands of specks.
  let pixels = new Float32Array(total * 3);
  for (let i = 0; i < total; i++) for (let c = 0; c < 3; c++) pixels[i * 3 + c] = rgba[i * 4 + c];
  for (let pass = 0; pass < 2; pass++) pixels = soften(pixels, width, height);

  // 2. Find the main colours. Greens are weighted the way eyes see them.
  const weight = [0.9, 1.25, 0.75];
  const plain = pickColors(pixels, width, height, count, weight);
  // The same colours twice: once for what is behind the animal, and once for the animal.
  const middle = new Float32Array(plain.length * 2);
  middle.set(plain);
  middle.set(plain, plain.length);
  let color = new Uint8Array(total);
  for (let i = 0; i < total; i++) color[i] = nearest(pixels, i * 3, plain, weight) + (animal?.[i] ? count : 0);

  // 3. Let each dot follow its neighbours, which rounds off ragged edges.
  for (let pass = 0; pass < 3; pass++) color = smooth(color, width, height, count * 2);

  // 4. Join dots into shapes, and hand shapes that are too small to a neighbour.
  let { owner, sizes, shades } = join(color, width, height);
  for (let pass = 0; pass < 6; pass++) {
    const moved = absorb(owner, sizes, shades, color, width, height, least, middle);
    ({ owner, sizes, shades } = join(color, width, height));
    if (!moved) break;
  }

  // 5. Only keep colours that are still used, ordered from dark to light.
  const used = [...new Set(shades.map((shade) => shade % count))].sort((a, b) => light(middle, a) - light(middle, b));
  const order = new Map(used.map((old, index) => [old, index]));
  const spots = roomiest(owner, sizes.length, width, height);
  const paths = outlines(owner, sizes.length, width, height);
  return {
    width,
    height,
    owner,
    colors: used.map((index) => hex(middle.slice(index * 3, index * 3 + 3))),
    shapes: shades.map((shade, id) => ({ color: order.get(shade % count)!, path: paths[id], ...spots[id] })),
  };
}

const light = (middle: Float32Array, i: number) => middle[i * 3] * 0.3 + middle[i * 3 + 1] * 0.59 + middle[i * 3 + 2] * 0.11;
const hex = (rgb: Float32Array) =>
  `#${[...rgb].map((value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0')).join('')}`;

function soften(from: Float32Array, width: number, height: number) {
  const to = new Float32Array(from.length);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 3;
      let [r, g, b, sum] = [0, 0, 0, 0];
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const [nx, ny] = [x + dx, y + dy];
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const near = (ny * width + nx) * 3;
          const gap = Math.abs(from[near] - from[at]) + Math.abs(from[near + 1] - from[at + 1]) + Math.abs(from[near + 2] - from[at + 2]);
          const share = 1 / (1 + gap / 40); // blurs less across real edges
          r += from[near] * share;
          g += from[near + 1] * share;
          b += from[near + 2] * share;
          sum += share;
        }
      to[at] = r / sum;
      to[at + 1] = g / sum;
      to[at + 2] = b / sum;
    }
  return to;
}

function apart(a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number, weight: number[]) {
  let sum = 0;
  for (let c = 0; c < 3; c++) sum += weight[c] * (a[i + c] - b[j + c]) ** 2;
  return sum;
}

function nearest(pixels: Float32Array, at: number, middle: Float32Array, weight: number[]) {
  let best = 0;
  let least = Infinity;
  for (let k = 0; k * 3 < middle.length; k++) {
    const gap = apart(pixels, at, middle, k * 3, weight);
    if (gap < least) {
      least = gap;
      best = k;
    }
  }
  return best;
}

function pickColors(pixels: Float32Array, width: number, height: number, count: number, weight: number[]) {
  // Look mostly at the detailed parts, usually the animal, so a blurry background
  // doesn't use up all the colours.
  const total = width * height;
  const sample: number[] = [];
  let due = 0;
  const pace = Math.max(1, total / 9000);
  for (let i = 0; i < total - width * 2; i++) {
    const detail = Math.sqrt(apart(pixels, i * 3, pixels, (i + 2) * 3, weight)) + Math.sqrt(apart(pixels, i * 3, pixels, (i + width * 2) * 3, weight));
    due += Math.min(1, 0.08 + detail / 60);
    if (due >= pace) {
      sample.push(i * 3);
      due = 0;
    }
  }
  // Start with colours that are far apart, so small bright details get a colour too.
  const middle = new Float32Array(count * 3);
  middle.set(pixels.subarray(sample[0], sample[0] + 3));
  const gaps = sample.map((at) => apart(pixels, at, middle, 0, weight));
  for (let k = 1; k < count; k++) {
    let sum = 0;
    for (const gap of gaps) sum += gap;
    let target = sum * ((k * 0.618034) % 1);
    let pick = 0;
    while (pick < gaps.length - 1 && (target -= gaps[pick]) > 0) pick++;
    middle.set(pixels.subarray(sample[pick], sample[pick] + 3), k * 3);
    sample.forEach((at, i) => {
      gaps[i] = Math.min(gaps[i], apart(pixels, at, middle, k * 3, weight));
    });
  }
  for (let round = 0; round < 12; round++) {
    const sums = new Float64Array(count * 4);
    for (const at of sample) {
      const k = nearest(pixels, at, middle, weight);
      for (let c = 0; c < 3; c++) sums[k * 4 + c] += pixels[at + c];
      sums[k * 4 + 3]++;
    }
    for (let k = 0; k < count; k++)
      if (sums[k * 4 + 3]) for (let c = 0; c < 3; c++) middle[k * 3 + c] = sums[k * 4 + c] / sums[k * 4 + 3];
  }
  return middle;
}

function smooth(from: Uint8Array, width: number, height: number, count: number) {
  const to = new Uint8Array(from.length);
  const votes = new Uint8Array(count);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      votes.fill(0);
      let best = from[y * width + x];
      votes[best] = 1;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const [nx, ny] = [x + dx, y + dy];
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const near = from[ny * width + nx];
          if (++votes[near] > votes[best]) best = near;
        }
      to[y * width + x] = best;
    }
  return to;
}

function join(color: Uint8Array, width: number, height: number) {
  const owner = new Int32Array(color.length).fill(-1);
  const sizes: number[] = [];
  const shades: number[] = [];
  const queue = new Int32Array(color.length);
  for (let start = 0; start < color.length; start++) {
    if (owner[start] >= 0) continue;
    const id = sizes.length;
    const shade = color[start];
    let [head, tail] = [0, 0];
    queue[tail++] = start;
    owner[start] = id;
    while (head < tail) {
      const i = queue[head++];
      const x = i % width;
      const visit = (j: number) => {
        if (owner[j] < 0 && color[j] === shade) {
          owner[j] = id;
          queue[tail++] = j;
        }
      };
      if (x > 0) visit(i - 1);
      if (x < width - 1) visit(i + 1);
      if (i >= width) visit(i - width);
      if (i < color.length - width) visit(i + width);
    }
    sizes.push(tail);
    shades.push(shade);
  }
  return { owner, sizes, shades };
}

function absorb(
  owner: Int32Array,
  sizes: number[],
  shades: number[],
  color: Uint8Array,
  width: number,
  height: number,
  least: number,
  middle: Float32Array,
) {
  // For each small shape, count how much border it shares with each neighbouring colour.
  const borders = new Map<number, Map<number, number>>();
  const meet = (a: number, b: number) => {
    if (a === b || sizes[a] >= least) return;
    const shared = borders.get(a) ?? new Map<number, number>();
    shared.set(b, (shared.get(b) ?? 0) + 1);
    borders.set(a, shared);
  };
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (x < width - 1) {
        meet(owner[i], owner[i + 1]);
        meet(owner[i + 1], owner[i]);
      }
      if (y < height - 1) {
        meet(owner[i], owner[i + width]);
        meet(owner[i + width], owner[i]);
      }
    }
  const next = new Map<number, number>();
  for (const [id, shared] of borders) {
    let best = -1;
    let most = -1;
    for (const [other, length] of shared) {
      if (sizes[other] < sizes[id]) continue;
      const likeness = 1 / (1 + apart(middle, shades[id] * 3, middle, shades[other] * 3, [1, 1, 1]) / 2500);
      if (length * likeness > most) {
        most = length * likeness;
        best = shades[other];
      }
    }
    if (best >= 0) next.set(id, best);
  }
  for (let i = 0; i < owner.length; i++) {
    const shade = next.get(owner[i]);
    if (shade !== undefined) color[i] = shade;
  }
  return next.size;
}

// Where in each shape there is most room for its number.
function roomiest(owner: Int32Array, count: number, width: number, height: number) {
  const deep = new Float32Array(owner.length).fill(0);
  const same = (x: number, y: number, id: number) =>
    x >= 0 && y >= 0 && x < width && y < height && owner[y * width + x] === id;
  const value = (x: number, y: number, id: number) => (same(x, y, id) ? deep[y * width + x] : 0);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const id = owner[y * width + x];
      deep[y * width + x] = Math.min(value(x - 1, y, id) + 1, value(x, y - 1, id) + 1, value(x - 1, y - 1, id) + 1.41, value(x + 1, y - 1, id) + 1.41);
    }
  const spots = Array.from({ length: count }, () => ({ x: 0, y: 0, room: 0 }));
  for (let y = height - 1; y >= 0; y--)
    for (let x = width - 1; x >= 0; x--) {
      const id = owner[y * width + x];
      const i = y * width + x;
      deep[i] = Math.min(deep[i], value(x + 1, y, id) + 1, value(x, y + 1, id) + 1, value(x + 1, y + 1, id) + 1.41, value(x - 1, y + 1, id) + 1.41);
      if (deep[i] > spots[id].room) spots[id] = { x: x + 0.5, y: y + 0.5, room: deep[i] };
    }
  return spots;
}

// Walks round every shape and draws its edge as a smooth line.
export function outlines(owner: Int32Array, count: number, width: number, height: number) {
  const next = Array.from({ length: count }, () => new Map<number, number[]>());
  const stride = width + 1;
  const id = (x: number, y: number) => (x < 0 || y < 0 || x >= width || y >= height ? -1 : owner[y * width + x]);
  const add = (shape: number, from: number, to: number) => {
    const list = next[shape].get(from);
    if (list) list.push(to);
    else next[shape].set(from, [to]);
  };
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const me = id(x, y);
      const corner = y * stride + x;
      if (id(x, y - 1) !== me) add(me, corner, corner + 1);
      if (id(x + 1, y) !== me) add(me, corner + 1, corner + 1 + stride);
      if (id(x, y + 1) !== me) add(me, corner + 1 + stride, corner + stride);
      if (id(x - 1, y) !== me) add(me, corner + stride, corner);
    }
  const onRim = (point: number) => {
    const x = point % stride;
    const y = Math.floor(point / stride);
    return x === 0 || y === 0 || x === width || y === height;
  };
  const places = relax(next, stride, onRim);
  return next.map((steps) => {
    let path = '';
    for (const start of [...steps.keys()]) {
      while (steps.get(start)?.length) {
        const loop: number[] = [];
        let point = start;
        let before = 0;
        do {
          loop.push(point);
          const options = steps.get(point)!;
          // Where two corners touch, keep turning right, so the loop stays on its own shape.
          let choice = 0;
          if (options.length > 1) {
            const right = before === 1 ? stride : before === stride ? -1 : before === -1 ? -stride : 1;
            choice = Math.max(0, options.findIndex((to) => to - point === right));
          }
          const to = options.splice(choice, 1)[0];
          before = to - point;
          point = to;
        } while (point !== start);
        path += curve(loop, places);
      }
    }
    return path;
  });
}

// Evens out the staircase edges. Both shapes along a border share the same points,
// so they keep fitting together. Places where three shapes meet stay put.
function relax(next: Map<number, number[]>[], stride: number, onRim: (point: number) => boolean) {
  const near = new Map<number, Set<number>>();
  for (const steps of next)
    for (const [from, list] of steps)
      for (const to of list) {
        near.set(from, (near.get(from) ?? new Set()).add(to));
        near.set(to, (near.get(to) ?? new Set()).add(from));
      }
  let places = new Map<number, [number, number]>();
  for (const point of near.keys()) places.set(point, [point % stride, Math.floor(point / stride)]);
  for (let pass = 0; pass < 6; pass++) {
    const moved = new Map(places);
    for (const [point, around] of near) {
      if (around.size !== 2 || onRim(point)) continue;
      const [a, b] = [...around].map((other) => places.get(other)!);
      const [x, y] = places.get(point)!;
      moved.set(point, [x * 0.4 + (a[0] + b[0]) * 0.3, y * 0.4 + (a[1] + b[1]) * 0.3]);
    }
    places = moved;
  }
  return places;
}

function curve(loop: number[], places: Map<number, [number, number]>) {
  // Every second point is plenty now that the line is smooth, except where shapes meet.
  const points = loop.map((point) => places.get(point)!);
  let path = '';
  let [lastX, lastY] = [NaN, NaN];
  points.forEach(([x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length];
    // Leave out points on a straight line.
    if (i > 0 && Math.abs((x - lastX) * (ny - lastY) - (y - lastY) * (nx - lastX)) < 0.12 && Math.hypot(x - lastX, y - lastY) < 6) return;
    path += `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`;
    [lastX, lastY] = [x, y];
  });
  return `${path}Z`;
}
