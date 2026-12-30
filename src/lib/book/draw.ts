// What a page of the trip book is made of. A page is a square of 600 by 600 with a list of things
// on it, from back to front. The screen, the phone's PDF and the browser's PDF all draw this list.
import { LETTERS } from '@/constants/letters';

export const SIZE = 600;

export type Lettering = 'funky' | 'hand' | 'bold' | 'roman' | 'italic';
export const FAMILY: Record<Lettering, string> = { funky: 'Ranchers_400Regular', hand: 'GochiHand_400Regular', bold: 'Overpass_900Black', roman: 'Marcellus_400Regular', italic: 'EBGaramond_400Regular_Italic' };

export type Cut = 'square' | 'circle' | 'soft';
// Where a drawing with its own measures goes, and how much larger or smaller it becomes.
export type Move = [x: number, y: number, scale: number];
type Turned = { turn?: number }; // degrees, round the middle
export type Item =
  | ({ kind: 'shape'; d: string; fill?: string; line?: string; thick?: number; dash?: number[]; fade?: number; at?: [number, number]; inside?: string; move?: Move; role?: 'body' | 'lines' } & Turned) // inside: the edge it is cut off at
  | ({ kind: 'photo'; name: string; x: number; y: number; w: number; h: number; cut?: Cut } & Turned)
  | ({ kind: 'sticker'; id: string; x: number; y: number; w: number; h: number } & Turned)
  | ({ kind: 'ink'; look: Look; whole?: boolean; photo?: string; species?: string; x: number; y: number; w: number; h: number; inside?: string } & Turned) // a photo as lines to colour in. inside: fills its place and is cut off there
  | ({ kind: 'drawing'; id: string; look: Look; x: number; y: number; w: number; done?: boolean; inside?: string; at?: [number, number] } & Turned) // an animal in its scene, see lib/drawings.ts
  | ({ kind: 'words'; text: string; x: number; y: number; size: number; font: Lettering; color: string; hollow?: number; align?: 'middle' | 'end'; at?: [number, number] } & Turned);
// How a photo is drawn: lines to colour in, or numbered parts to paint.
export type Look = { kind: 'colour' | 'numbers'; level: 'kids' | 'adults' };
export type Shape = Extract<Item, { kind: 'shape' }>;
export type Picture = Extract<Item, { kind: 'photo' | 'sticker' | 'ink' }>;
export type Page = { key: string; ground: string; items: Item[] };

const widths = Object.fromEntries(
  Object.entries(LETTERS).map(([font, table]) => [font, new Map(Object.entries(table).flatMap(([width, letters]) => [...letters].map((letter) => [letter, Number(width) / 100] as const)))]),
) as Record<Lettering, Map<string, number>>;
// A letter that isn't in the table comes from another font, or is an emoji.
const widthOf = (text: string, font: Lettering) => [...text].reduce((sum, letter) => sum + (widths[font].get(letter) ?? (letter.charCodeAt(0) > 0x2000 ? 1.25 : 0.65)), 0);

// Breaks a text into lines, and makes it smaller until it fits.
export function fit(text: string, font: Lettering, biggest: number, width: number, most: number, smallest = 9) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  for (let size = biggest; ; size *= 0.94) {
    const lines: string[] = [];
    let tooWide = false;
    for (const word of words) {
      const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
      if (lines.length && widthOf(longer, font) * size <= width) lines[lines.length - 1] = longer;
      else lines.push(word);
      tooWide ||= widthOf(word, font) * size > width;
    }
    if (lines.length <= most && !tooWide) return { size, lines };
    if (size <= smallest) {
      const kept = lines.slice(0, most);
      if (lines.length > most) kept[most - 1] = `${kept[most - 1].replace(/[\s.,]*$/, '')}…`;
      return { size, lines: kept.map((line) => (widthOf(line, font) * size > width ? `${[...line].slice(0, Math.floor(width / size / 0.6)).join('')}…` : line)) };
    }
  }
}

export const wide = (text: string, font: Lettering, size: number) => widthOf(text, font) * size;

export const box = (x: number, y: number, w: number, h: number) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;
export const ring = (x: number, y: number, r: number) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0z`;
export const soft = (x: number, y: number, w: number, h: number, r: number) =>
  `M${n(x + r)} ${n(y)}h${n(w - r * 2)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - r * 2)}a${r} ${r} 0 0 1 ${-r} ${r}h${n(r * 2 - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(r * 2 - h)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
export const n = (value: number) => Math.round(value * 10) / 10;

export const middleOf = (item: Item): [number, number] => ('h' in item ? [item.x + item.w / 2, item.y + item.h / 2] : (item.at ?? (item.kind === 'words' ? [item.x, item.y] : [SIZE / 2, SIZE / 2])));

const safe = (text: string) => text.replace(/[&<>"]/g, (letter) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[letter]!).replace(/[\u0000-\u001f]/g, ' ');

// The page as an SVG drawing. `picture` gives the address of a photo, a sticker or an ink drawing.
export function svgOf(page: Page, picture: (item: Picture) => string | undefined, id = 'p') {
  const clips: string[] = [];
  const items = page.items.map((item, i) => {
    const [cx, cy] = middleOf(item);
    const turn = item.turn ? ` transform="rotate(${n(item.turn)} ${n(cx)} ${n(cy)})"` : '';
    if (item.kind === 'shape') {
      if (item.inside) clips.push(`<clipPath id="${id}${i}"><path d="${item.inside}"/></clipPath>`);
      const drawn = `<path d="${item.d}" fill="${item.fill ?? 'none'}"${item.line ? ` stroke="${item.line}" stroke-width="${item.thick ?? 2}" stroke-linejoin="round" stroke-linecap="round"` : ''}${item.dash ? ` stroke-dasharray="${item.dash.join(' ')}"` : ''}${item.fade !== undefined ? ` opacity="${item.fade}"` : ''}${turn}${item.move ? ` transform="translate(${n(item.move[0])} ${n(item.move[1])}) scale(${item.move[2]})"` : ''}/>`;
      return item.inside ? `<g clip-path="url(#${id}${i})">${drawn}</g>` : drawn;
    }
    if (item.kind === 'words')
      return `<text x="${n(item.x)}" y="${n(item.y)}" font-family="${FAMILY[item.font]}" font-size="${n(item.size)}" ${item.hollow ? `fill="#FFFFFF" stroke="${item.color}" stroke-width="${item.hollow}" stroke-linejoin="round"` : `fill="${item.color}"`}${item.align ? ` text-anchor="${item.align}"` : ''}${turn}>${safe(item.text)}</text>`;
    if (item.kind === 'drawing') return ''; // it was changed into shapes before
    const href = picture(item);
    const place = `x="${n(item.x)}" y="${n(item.y)}" width="${n(item.w)}" height="${n(item.h)}"`;
    if (item.kind === 'sticker') return href ? `<image ${place} href="${href}" preserveAspectRatio="xMidYMid meet"${turn}/>` : '';
    if (item.kind === 'ink') {
      if (!href) return '';
      if (!item.inside) return `<image ${place} href="${href}" preserveAspectRatio="xMidYMid meet"${turn}/>`;
      clips.push(`<clipPath id="${id}${i}"><path d="${item.inside}"/></clipPath>`);
      return `<g clip-path="url(#${id}${i})"><image ${place} href="${href}" preserveAspectRatio="xMidYMid slice"/></g>`;
    }
    const d = cutOf(item);
    clips.push(`<clipPath id="${id}${i}"><path d="${d}"/></clipPath>`);
    return `<g${turn}><path d="${d}" fill="#D9C7A8"/>${href ? `<g clip-path="url(#${id}${i})"><image ${place} href="${href}" preserveAspectRatio="xMidYMid slice"/></g>` : ''}</g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="100%" height="100%"><defs>${clips.join('')}</defs><rect width="${SIZE}" height="${SIZE}" fill="${page.ground}"/>${items.join('')}</svg>`;
}

export function cutOf({ x, y, w, h, cut }: Extract<Item, { kind: 'photo' }>) {
  if (cut === 'circle') return ring(x + w / 2, y + h / 2, Math.min(w, h) / 2);
  return cut === 'soft' ? soft(x, y, w, h, 26) : box(x, y, w, h);
}
