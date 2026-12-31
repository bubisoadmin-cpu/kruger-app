// The very small logo and copyright line at the foot of every page of every book. It is about the
// drawings and the design of the pages, never about the photos: those stay the visitor's own.
import { COPYRIGHT, LOGO } from '@/constants/company';
import { SIZE, soft, wide, type Item, type Page } from '@/lib/book/draw';

const LETTER = 6.6;
const PAW = 11;

export function marked(pages: Page[], photos = false): Page[] {
  const text = photos ? `Book design ${COPYRIGHT}` : COPYRIGHT;
  const across = PAW + 4 + wide(text, 'roman', LETTER);
  const left = (SIZE - across) / 2;
  return pages.map((page): Page => {
    const items: Item[] = [
      ...page.items,
      { kind: 'shape', d: soft(left - 7, 585.5, across + 14, 13, 5), fill: '#FFFFFF', fade: 0.78 },
      { kind: 'shape', d: LOGO, fill: '#3A3A3A', move: [left, 587, PAW / 100] },
      { kind: 'words', text, x: left + PAW + 4, y: 594.4, size: LETTER, font: 'roman', color: '#3A3A3A' },
    ];
    return { ...page, items };
  });
}
