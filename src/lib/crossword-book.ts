// A book of ten crosswords to fill in with a pencil: the days you had first, then mixed ones from
// other animals of the park. The answers are at the back.
import { boardFor } from '@/lib/bingo';
import { box, fit, n, SIZE, soft, type Item, type Page } from '@/lib/book/draw';
import { block, INK, MIXES, PAPER, printed, star } from '@/lib/book/look';
import { marked } from '@/lib/book/mark';
import { makeCrossword, solution, squaresOf, type Crossword, type Level } from '@/lib/crossword';
import { weekdayText } from '@/lib/trips';

export const PUZZLES = 10;
const LINE = '#241A1C';
const WHITE = '#FFFFFF';
type Made = { title: string; word: Crossword };

// One at a time, so the screen can keep moving in between.
export function puzzleAt(index: number, days: { day: string; kinds: string[] }[], level: Level): Made | undefined {
  const own = days[index];
  if (own) {
    const word = makeCrossword(own.day, own.kinds, level);
    if (word) return { title: `Seen on ${weekdayText(own.day)}`, word };
  }
  const kinds = boardFor(`crossword book ${index + 1}`).slice(0, 9);
  const word = makeCrossword(`book ${index + 1}`, kinds, level);
  return word && { title: 'Around Kruger', word };
}

function gridItems(word: Crossword, x: number, y: number, cell: number, letters: boolean): Item[] {
  const items: Item[] = [];
  const answers = solution(word);
  const spot = (square: number) => [x + (square % word.width) * cell, y + Math.floor(square / word.width) * cell];
  const squares = Object.keys(answers).map(Number);
  items.push({ kind: 'shape', d: squares.map((square) => box(spot(square)[0], spot(square)[1], cell, cell)).join(''), fill: WHITE, line: LINE, thick: letters ? 0.8 : 1.4 });
  if (letters) for (const square of squares) items.push({ kind: 'words', text: answers[square], x: spot(square)[0] + cell / 2, y: spot(square)[1] + cell * 0.77, size: cell * 0.72, font: 'hand', color: LINE, align: 'middle' });
  else {
    const numbers = new Map(word.entries.map((entry) => [squaresOf(word, entry)[0], entry.number]));
    for (const [square, number] of numbers) items.push({ kind: 'words', text: String(number), x: spot(square)[0] + 2.5, y: spot(square)[1] + 9, size: 9, font: 'bold', color: LINE });
  }
  return items;
}

// Across and down, side by side, as large as they fit.
function clueItems(word: Crossword, top: number): Item[] {
  const WIDE = 262;
  const sides = [false, true].map((down) => word.entries.filter((entry) => entry.down === down).sort((a, b) => a.number - b.number));
  for (let size = 15; ; size -= 0.5) {
    const high = size * 1.2;
    const columns = sides.map((list) => list.map((entry) => ({ entry, lines: fit(`${entry.clue} (${entry.answer.length})`, 'roman', size, WIDE - 22, 6, size).lines })));
    const most = Math.max(...columns.map((list) => list.reduce((sum, one) => sum + one.lines.length * high + 2, 0)));
    if (top + 22 + most > 578 && size > 8) continue;
    return columns.flatMap((list, side): Item[] => {
      const left = 30 + side * (WIDE + 16);
      let y = top + 22;
      return [
        { kind: 'words', text: side ? 'Down' : 'Across', x: left, y: top, size: 19, font: 'funky', color: LINE },
        ...list.flatMap(({ entry, lines }): Item[] => {
          const items: Item[] = [{ kind: 'words', text: String(entry.number), x: left, y, size: size * 0.9, font: 'bold', color: LINE }, ...lines.map((text, i): Item => ({ kind: 'words', text, x: left + 22, y: y + i * high, size, font: 'roman', color: LINE }))];
          y += lines.length * high + 2;
          return items;
        }),
      ];
    });
  }
}

export function crosswordPages(made: Made[], level: Level): Page[] {
  const cover = MIXES[2];
  const words = ['SAFARI', 'CROSS', 'WORDS'];
  const cell = 74;
  const pages: Page[] = [
    {
      key: 'cover',
      ground: cover.ground,
      items: [
        printed('giraffe', cover.print),
        ...words.flatMap((word, row) =>
          [...word].flatMap((letter, i): Item[] => {
            const x = 300 - (word.length * cell) / 2 + i * cell;
            const y = 118 + row * (cell + 16);
            const pop = (row * 3 + i) % 4 === 1;
            return [block(x + 7, y + 8, cell - 6, cell - 6, INK, 0, 0.35), { kind: 'shape', d: soft(x + 3, y + 3, cell - 6, cell - 6, 8), fill: pop ? cover.big : PAPER }, { kind: 'words', text: letter, x: x + cell / 2, y: y + 57, size: 56, font: 'funky', color: INK, align: 'middle' }];
          }),
        ),
        { kind: 'shape', d: star(476, 486, 74), fill: cover.pop },
        { kind: 'words', text: `${made.length} puzzles`, x: 476, y: 484, size: 25, font: 'funky', color: cover.popText, align: 'middle', turn: -8 },
        { kind: 'words', text: level === 'walk' ? 'clear clues' : 'with riddles', x: 479, y: 508, size: 20, font: 'hand', color: cover.popText, align: 'middle', turn: -8 },
      ],
    },
    ...made.map(({ title, word }, i): Page => {
      const size = Math.min(28, 292 / word.height, 520 / word.width);
      const x = 300 - (word.width * size) / 2;
      return {
        key: `puzzle ${i}`,
        ground: WHITE,
        items: [
          { kind: 'words', text: `${i + 1}. ${title}`, x: 300, y: 42, size: 27, font: 'funky', color: LINE, align: 'middle' },
          ...gridItems(word, n(x), 60, size, false),
          ...clueItems(word, 60 + word.height * size + 30),
        ],
      };
    }),
  ];
  for (let i = 0; i < made.length; i += 6) {
    const mix = MIXES[3];
    pages.push({
      key: `answers ${i}`,
      ground: mix.ground,
      items: [
        printed('tracks', mix.print),
        { kind: 'words', text: 'The answers', x: 300, y: 58, size: 42, font: 'funky', color: mix.big, align: 'middle' },
        ...made.slice(i, i + 6).flatMap(({ word }, k): Item[] => {
          const size = Math.min(15, 166 / word.width, 200 / word.height);
          const cx = 112 + (k % 3) * 188;
          const top = 106 + Math.floor(k / 3) * 244;
          return [{ kind: 'words', text: String(i + k + 1), x: cx, y: top, size: 22, font: 'funky', color: INK, align: 'middle' }, ...gridItems(word, cx - (word.width * size) / 2, top + 10, size, true)];
        }),
      ],
    });
  }
  pages.push({ key: 'end', ground: cover.ground, items: [printed('giraffe', cover.print), { kind: 'shape', d: star(SIZE / 2, SIZE / 2, 190), fill: cover.big }, { kind: 'words', text: 'Well solved!', x: 300, y: 318, size: 56, font: 'funky', color: INK, align: 'middle', turn: -6 }] });
  return marked(pages);
}
