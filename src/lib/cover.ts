// Which dots of a picture a drawn shape covers.
import type { Move } from '@/lib/book/draw';

export const DOT = 1.15; // how wide one dot is

// Marks every dot inside a shape.
export function cover(top: Int16Array, width: number, height: number, { d, move = [0, 0, 1] }: { d: string; move?: Move }, mark: number) {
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
