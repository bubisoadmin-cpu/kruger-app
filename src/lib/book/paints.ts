// The paints under a page to paint by number: a dot of each colour with its number.
import { ring, type Item } from '@/lib/book/draw';

const LINE = '#241A1C';
export function paintDots(paints: string[]): Item[] {
  const [r, step] = paints.length > 10 ? [Math.min(12.5, 230 / paints.length), 530 / paints.length] : [18, 54];
  return paints.flatMap((color, i): Item[] => {
    const x = 300 + (i - (paints.length - 1) / 2) * Math.min(step, 58);
    const [red, green, blue] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
    const dark = red * 0.3 + green * 0.59 + blue * 0.11 < 130;
    return [
      { kind: 'shape', d: ring(x, 474, r), fill: color, line: LINE, thick: 1.2 },
      { kind: 'words', text: String(i + 1), x, y: 474 + r * 0.36, size: r * 1.1, font: 'bold', color: dark ? '#FFFFFF' : LINE, align: 'middle' },
    ];
  });
}
