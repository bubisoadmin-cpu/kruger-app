// A page to paint by number, for the printed book: the edge of every part, its number, and a bold
// line round the animal. paint.ts works out the parts.
import type { Ink } from '@/lib/ink';
import { makePainting, outlines } from '@/lib/paint';
import { onAnimal, part, soften, stroke, type Dots, type Found, type PenDrawing, type Style } from '@/lib/pen';

const LEVEL = {
  kids: { across: 200, colors: 8, least: 150, calm: 3.4, rim: 0.0085, line: 0.0034, digits: 0.021 },
  adults: { across: 330, colors: 18, least: 44, calm: 3, rim: 0.004, line: 0.0016, digits: 0.0115 },
};

// How to write each number, in strokes: x, y, x, y, … in a box 1 wide and 1.6 high.
const DIGITS = [
  [0.5, 0, 0.15, 0.2, 0, 0.8, 0.15, 1.4, 0.5, 1.6, 0.85, 1.4, 1, 0.8, 0.85, 0.2, 0.5, 0],
  [0.15, 0.35, 0.6, 0, 0.6, 1.6],
  [0.05, 0.4, 0.25, 0.08, 0.6, 0, 0.92, 0.25, 0.9, 0.6, 0.05, 1.6, 1, 1.6],
  [0.05, 0.15, 0.5, 0, 0.9, 0.2, 0.9, 0.55, 0.45, 0.75, 0.95, 1, 0.95, 1.35, 0.5, 1.6, 0.03, 1.4],
  [0.75, 1.6, 0.75, 0, 0, 1.1, 1, 1.1],
  [0.9, 0, 0.15, 0, 0.08, 0.7, 0.5, 0.6, 0.95, 0.85, 0.95, 1.3, 0.5, 1.6, 0.03, 1.42],
  [0.85, 0.08, 0.4, 0.2, 0.05, 0.8, 0.05, 1.3, 0.45, 1.6, 0.92, 1.35, 0.92, 0.95, 0.5, 0.7, 0.08, 1],
  [0, 0, 1, 0, 0.4, 1.6],
  [0.5, 0.72, 0.12, 0.5, 0.12, 0.18, 0.5, 0, 0.88, 0.18, 0.88, 0.5, 0.5, 0.72, 0.05, 1, 0.05, 1.38, 0.5, 1.6, 0.95, 1.38, 0.95, 1, 0.5, 0.72],
  [0.92, 0.6, 0.5, 0.9, 0.08, 0.65, 0.08, 0.25, 0.55, 0, 0.95, 0.3, 0.95, 0.8, 0.6, 1.4, 0.2, 1.55],
];

// The corners of a path that is made of straight lines.
const cornersOf = (path: string) =>
  path
    .split('Z')
    .filter(Boolean)
    .map((loop) => {
      const points = loop.slice(1).split(/[L ]/).map(Number);
      return [...points, points[0], points[1]];
    });

const lengthOf = (points: number[]) => {
  let sum = 0;
  for (let i = 2; i < points.length; i += 2) sum += Math.hypot(points[i] - points[i - 2], points[i + 1] - points[i - 1]);
  return sum;
};

// `drawing`: the pen lines of the same photo, so the animal has a face and folds and not only patches.
export function numbered(dots: Dots, { from, mask }: Found, drawing: PenDrawing | undefined, style: Style, width: number): { ink: Ink; colors: string[] } {
  const how = LEVEL[style];
  const [w, h] = [how.across, Math.round((how.across * from.h) / from.w)];
  const sharp = part(dots, from, w, h);
  const at = onAnimal(mask, w, h);
  const animal = new Uint8Array(w * h);
  const behind = new Float32Array(w * h * 4); // without the animal, or its colours would leak out in a ring
  for (let i = 0; i < w * h; i++) {
    const on = at(i % w, Math.floor(i / w));
    animal[i] = on > 0.5 ? 1 : 0;
    const share = on > 0.15 ? 0.001 : 1;
    for (let c = 0; c < 3; c++) behind[i * 4 + c] = sharp[i * 3 + c] * share;
    behind[i * 4 + 3] = share;
  }
  // What is behind the animal becomes calm, with a few big parts.
  const blurred = soften(behind, w, h, 4, how.calm * 2);
  const rgba = new Float32Array(w * h * 4);
  for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) rgba[i * 4 + c] = animal[i] ? sharp[i * 3 + c] : blurred[i * 4 + c] / blurred[i * 4 + 3];
  const { shapes, colors } = makePainting(rgba, w, h, how.colors, how.least, animal);
  const scale = width / w;
  const ink: Ink = { width, height: Math.round(h * scale), ink: new Uint8Array(width * Math.round(h * scale)) };
  const lines = (path: string, thick: number, black: number) => {
    for (const loop of cornersOf(path)) stroke(ink, loop.map((value) => value * scale), () => Math.max(0.6, (thick * width) / 2), black);
  };
  for (const shape of shapes) lines(shape.path, how.line, style === 'kids' ? 190 : 150);
  // Round the animal, without the specks beside it.
  const rims = cornersOf(outlines(Int32Array.from(animal), 2, w, h)[1]).filter((loop) => loop.length > w * 0.4);
  for (const loop of rims) stroke(ink, loop.map((value) => value * scale), () => (how.rim * width) / 2);
  const inside = drawing?.lines.filter((line) => !line.outside) ?? [];
  const details = { ...ink, ink: new Uint8Array(ink.ink.length) };
  // Not for an animal that is all stripes or spots: the patches show those already.
  if (inside.reduce((sum, line) => sum + lengthOf(line.points), 0) < (style === 'kids' ? 8 : 5))
    for (const { points } of inside) stroke(details, points.map((value) => value * width), () => (how.rim * width) / 3);
  for (const { color, x, y, room } of shapes) {
    const text = String(color + 1);
    // As big as fits, but never too small to read on paper.
    const size = Math.max(width * how.digits * 0.72, Math.min(width * how.digits * 1.5, (room * scale * 1.05) / (text.length > 1 ? 1.25 : 1)));
    const [wide, gap] = [size * 0.52, size * 0.2];
    // The lines leave room for the number.
    const [halfWide, halfHigh] = [(text.length * wide + (text.length - 1) * gap) / 2 + size * 0.22, size * 0.72];
    for (let row = Math.max(0, Math.floor(y * scale - halfHigh)); row < Math.min(ink.height, y * scale + halfHigh); row++)
      details.ink.fill(0, row * width + Math.max(0, Math.floor(x * scale - halfWide)), row * width + Math.min(width, Math.ceil(x * scale + halfWide)));
    let left = x * scale - (text.length * wide + (text.length - 1) * gap) / 2;
    for (const digit of text) {
      stroke(ink, DIGITS[Number(digit)].map((value, i) => (i % 2 ? y * scale + (value / 1.6 - 0.5) * size : left + value * wide)), () => Math.max(0.6, size * 0.055), 235);
      left += wide + gap;
    }
  }
  for (let i = 0; i < ink.ink.length; i++) if (details.ink[i] > ink.ink[i]) ink.ink[i] = details.ink[i];
  return { ink, colors };
}
