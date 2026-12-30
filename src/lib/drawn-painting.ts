// Turns a drawing from the colouring books into a picture to paint on the screen: every place between
// the lines that has its own colour becomes a part you can tap.
import { pictureOf } from '@/lib/drawings';
import type { Move, Shape as Drawn } from '@/lib/book/draw';
import { outlines, roomiest, type Painting, type Shape } from '@/lib/paint';
import { HIGH, PAINTS, WIDE } from '@/lib/scenery';

// One thing in the picture, from back to front: its edge, its lines, and the parts you can paint in it.
export type Layer = { d: string; fill?: string; line?: string; thick?: number; move?: Move; shapes: number[]; animal?: boolean };
export type DrawnPainting = Painting & { layers: Layer[] };

const DOT = 1.15; // how wide one dot is
const breathe = () => new Promise((resolve) => setTimeout(resolve, 0));

export async function drawnPainting(id: string, level: 'kids' | 'adults', numbers: boolean): Promise<DrawnPainting> {
  const { items } = await pictureOf(id, { kind: 'numbers', level }, 0, 0, WIDE, true);
  await breathe();
  const things = items.filter((item): item is Drawn => item.kind === 'shape');
  things.pop(); // the frame
  const [width, height] = [Math.round(WIDE / DOT), Math.round(HIGH / DOT)];

  // 1. Which thing is on top in every dot. The dots of a line belong to nobody yet.
  const top = new Int16Array(width * height).fill(-1);
  const body = things.findIndex((thing) => thing.role === 'body');
  const lines = things.findIndex((thing) => thing.role === 'lines');
  things.forEach((thing, i) => {
    if (thing.fill) cover(top, width, height, thing, i === lines ? -1 : i);
  });
  await breathe();

  // 2. Behind the animal each thing is one part. On the animal, each place between lines is.
  const inAnimal = (i: number) => i >= body && i < lines;
  const owner = new Int32Array(top.length).fill(-1);
  const found: { thing: number; dots: number[] }[] = [];
  const whole = new Map<number, number[]>();
  const seen = new Uint8Array(top.length);
  for (let start = 0; start < top.length; start++) {
    const thing = top[start];
    if (thing < 0 || seen[start]) continue;
    if (!inAnimal(thing)) {
      const dots = whole.get(thing) ?? [];
      if (!dots.length) {
        whole.set(thing, dots);
        found.push({ thing, dots });
      }
      dots.push(start);
      continue;
    }
    const dots = [start];
    seen[start] = 1;
    for (let k = 0; k < dots.length; k++) {
      const x = dots[k] % width;
      for (const [near, ok] of [[dots[k] - 1, x > 0], [dots[k] + 1, x < width - 1], [dots[k] - width, true], [dots[k] + width, true]] as const)
        if (ok && near >= 0 && near < top.length && !seen[near] && top[near] === thing) {
          seen[near] = 1;
          dots.push(near);
        }
    }
    found.push({ thing, dots });
  }
  // Clouds stay white, and specks that are too small to tap go to their neighbour.
  const least = level === 'kids' ? 70 : 34;
  const parts = found.filter(({ thing, dots }) => dots.length >= least && !(numbers && things[thing].fill === PAINTS.cloud));
  parts.forEach(({ dots }, id) => dots.forEach((dot) => (owner[dot] = id)));
  const spots = roomiest(owner.map((id) => (id < 0 ? parts.length : id)), parts.length + 1, width, height);

  // 3. The dots under the lines go to the nearest part.
  let edge = [...owner.keys()].filter((dot) => owner[dot] >= 0);
  while (edge.length) {
    const next: number[] = [];
    for (const dot of edge) {
      const x = dot % width;
      for (const [near, ok] of [[dot - 1, x > 0], [dot + 1, x < width - 1], [dot - width, true], [dot + width, true]] as const)
        if (ok && near >= 0 && near < owner.length && owner[near] < 0) {
          owner[near] = owner[dot];
          next.push(near);
        }
    }
    edge = next;
  }
  await breathe();

  const colors: string[] = [];
  const paths = outlines(owner, parts.length, width, height);
  const shapes: Shape[] = parts.map(({ thing }, id) => {
    const color = things[thing].fill!;
    if (!colors.includes(color)) colors.push(color);
    return { color: colors.indexOf(color), path: paths[id], ...spots[id] };
  });
  const layers = things.flatMap((thing, i): Layer[] => {
    if (inAnimal(i) && i !== body) return [];
    const own = parts.flatMap((part, id) => (part.thing === i || (i === body && inAnimal(part.thing)) ? [id] : []));
    const animal = i === body;
    // A thing with nothing to tap already has its colour.
    const fill = i === lines ? thing.fill : thing.fill && (own.length ? '#FFFFFF' : thing.fill);
    return [{ d: thing.d, fill, line: animal ? undefined : thing.line, thick: thing.thick, move: thing.move, shapes: own, animal }];
  });
  return { width, height, colors, shapes, owner, layers };
}

// Marks every dot inside a shape.
function cover(top: Int16Array, width: number, height: number, { d, move = [0, 0, 1] }: Drawn, mark: number) {
  const rows: [x: number, turn: number][][] = Array.from({ length: height }, () => []);
  for (const loop of loopsOf(d)) {
    const points = loop.map(([x, y]) => [(x * move[2] + move[0]) / DOT, (y * move[2] + move[1]) / DOT]);
    points.forEach(([ax, ay], i) => {
      const [bx, by] = points[(i + 1) % points.length];
      if (ay === by) return;
      const from = Math.max(0, Math.ceil(Math.min(ay, by) - 0.5));
      const to = Math.min(height - 1, Math.ceil(Math.max(ay, by) - 0.5) - 1);
      for (let row = from; row <= to; row++) rows[row].push([ax + ((row + 0.5 - ay) / (by - ay)) * (bx - ax), ay < by ? 1 : -1]);
    });
  }
  rows.forEach((row, y) => {
    row.sort((a, b) => a[0] - b[0]);
    let turns = 0;
    row.forEach(([x, turn], i) => {
      turns += turn;
      if (!turns || i === row.length - 1) return;
      const end = Math.min(width, Math.ceil(row[i + 1][0] - 0.5));
      for (let at = Math.max(0, Math.ceil(x - 0.5)); at < end; at++) top[y * width + at] = mark;
    });
  });
}

// The edge of a shape as short straight steps.
function loopsOf(d: string) {
  const loops: [number, number][][] = [];
  let [x, y] = [0, 0];
  let pull = [0, 0]; // where the last curve was heading, for a curve that carries on from it
  const go = (nx: number, ny: number) => {
    [x, y] = [nx, ny];
    loops[loops.length - 1].push([x, y]);
  };
  for (const [, letter, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const v = (rest.match(/-?(\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    const own = letter === letter.toLowerCase(); // counted from where the pen is
    const kind = letter.toLowerCase();
    if (kind === 'z') {
      const last = loops[loops.length - 1];
      if (last?.length) [x, y] = last[0];
      continue;
    }
    const step = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, a: 7 }[kind];
    if (!step) continue;
    for (let i = 0; i + step <= v.length; i += step) {
      const [ox, oy] = own ? [x, y] : [0, 0];
      const at = (k: number): [number, number] => [ox + v[i + k], oy + v[i + k + 1]];
      if (kind === 'm' && !i) {
        [x, y] = at(0);
        loops.push([[x, y]]);
      } else if (kind === 'm' || kind === 'l') go(...at(0));
      else if (kind === 'h') go(ox + v[i], y);
      else if (kind === 'v') go(x, oy + v[i]);
      else if (kind === 'a') {
        const [ex, ey] = at(5);
        for (const [px, py] of arc([x, y], [ex, ey], v[i], v[i + 1], v[i + 3], v[i + 4])) go(px, py);
      } else {
        const [sx, sy] = [x, y];
        const [ex, ey] = at(step - 2);
        const [ax, ay] = kind === 's' ? [2 * x - pull[0], 2 * y - pull[1]] : at(0);
        const [bx, by] = kind === 'c' ? at(2) : at(0);
        pull = [bx, by];
        const steps = 6;
        for (let k = 1; k <= steps; k++) {
          const t = k / steps;
          const u = 1 - t;
          if (kind !== 'q') go(u ** 3 * sx + 3 * u * u * t * ax + 3 * u * t * t * bx + t ** 3 * ex, u ** 3 * sy + 3 * u * u * t * ay + 3 * u * t * t * by + t ** 3 * ey);
          else go(u * u * sx + 2 * u * t * ax + t * t * ex, u * u * sy + 2 * u * t * ay + t * t * ey);
        }
      }
    }
  }
  return loops;
}

// Points along an arc that isn't tilted.
function arc([ax, ay]: [number, number], [bx, by]: [number, number], rx: number, ry: number, large: number, sweep: number): [number, number][] {
  if (!rx || !ry || (ax === bx && ay === by)) return [[bx, by]];
  // As if it were a circle of size 1.
  const [px, py, qx, qy] = [ax / rx, ay / ry, bx / rx, by / ry];
  const half = Math.hypot(qx - px, qy - py) / 2;
  const grow = Math.max(1, half);
  const off = Math.sqrt(Math.max(0, grow * grow - half * half)) * (large === sweep ? -1 : 1);
  const [cx, cy] = [(px + qx) / 2 + (-(qy - py) / 2 / half) * off, (py + qy) / 2 + ((qx - px) / 2 / half) * off];
  const from = Math.atan2(py - cy, px - cx);
  let turn = Math.atan2(qy - cy, qx - cx) - from;
  if (sweep && turn < 0) turn += Math.PI * 2;
  if (!sweep && turn > 0) turn -= Math.PI * 2;
  return Array.from({ length: 12 }, (_, k) => {
    const angle = from + (turn * (k + 1)) / 12;
    return [(cx + Math.cos(angle) * grow) * rx, (cy + Math.sin(angle) * grow) * ry];
  });
}
