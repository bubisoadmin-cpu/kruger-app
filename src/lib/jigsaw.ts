// Cuts a picture into interlocking pieces.
export type Piece = { id: number; column: number; row: number; path: string; edge: boolean };
export type Puzzle = { columns: number; rows: number; cell: { w: number; h: number }; pieces: Piece[] };

// The same picture and size always gives the same pieces, so a saved puzzle fits again.
function dice(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export type Units = { w: number; h: number };
export const REACH = 1.6; // a piece with its knobs, compared to one without
// The square round a piece, with room for its knobs.
export function frameOf(piece: Piece, { cell }: Puzzle) {
  const reach = Math.max(cell.w, cell.h) * REACH;
  return { reach, x: (piece.column + 0.5) * cell.w - reach / 2, y: (piece.row + 0.5) * cell.h - reach / 2 };
}

type P = [number, number];

// One side of a piece, from a to b, with a knob to the left or right (or straight, for the rim).
function side(a: P, b: P, knob: number): string {
  if (!knob) return `L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
  const along: P = [b[0] - a[0], b[1] - a[1]];
  const across: P = [-along[1] * Math.sign(knob), along[0] * Math.sign(knob)];
  const lean = (Math.abs(knob) - 1.5) * 0.12; // moves the knob a little off centre
  const at = (t: number, up: number) =>
    `${(a[0] + along[0] * t + across[0] * up).toFixed(1)} ${(a[1] + along[1] * t + across[1] * up).toFixed(1)}`;
  const m = 0.5 + lean;
  return (
    `C${at(0.18, -0.02)} ${at(m - 0.17, -0.05)} ${at(m - 0.13, 0.03)}` +
    `C${at(m - 0.1, 0.07)} ${at(m - 0.12, 0.09)} ${at(m - 0.14, 0.13)}` +
    `C${at(m - 0.19, 0.28)} ${at(m + 0.19, 0.28)} ${at(m + 0.14, 0.13)}` +
    `C${at(m + 0.12, 0.09)} ${at(m + 0.1, 0.07)} ${at(m + 0.13, 0.03)}` +
    `C${at(m + 0.17, -0.05)} ${at(0.82, -0.02)} ${at(1, 0)}`
  );
}

export function cut(width: number, height: number, count: number): Puzzle {
  const columns = Math.max(2, Math.round(Math.sqrt((count * width) / height)));
  const rows = Math.max(2, Math.round(count / columns));
  const w = width / columns;
  const h = height / rows;
  const random = dice(columns * 1000 + rows);
  const knob = () => (random() < 0.5 ? -1 : 1) * (1 + random());
  const across = Array.from({ length: rows + 1 }, (_, r) =>
    Array.from({ length: columns }, () => (r === 0 || r === rows ? 0 : knob())),
  );
  const down = Array.from({ length: rows }, () =>
    Array.from({ length: columns + 1 }, (_, c) => (c === 0 || c === columns ? 0 : knob())),
  );
  // Going the other way along a shared side: mirror the lean, so both pieces match exactly.
  const back = (value: number) => (value ? -Math.sign(value) * (3 - Math.abs(value)) : 0);

  const pieces: Piece[] = [];
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const [x0, y0, x1, y1] = [column * w, row * h, (column + 1) * w, (row + 1) * h];
      pieces.push({
        id: row * columns + column,
        column,
        row,
        edge: row === 0 || column === 0 || row === rows - 1 || column === columns - 1,
        path:
          `M${x0.toFixed(1)} ${y0.toFixed(1)}` +
          side([x0, y0], [x1, y0], across[row][column]) +
          side([x1, y0], [x1, y1], down[row][column + 1]) +
          side([x1, y1], [x0, y1], back(across[row + 1][column])) +
          side([x0, y1], [x0, y0], back(down[row][column])) +
          'Z',
      });
    }
  return { columns, rows, cell: { w, h }, pieces };
}

export function shuffled(ids: number[], seed: number) {
  const random = dice(seed);
  const list = [...ids];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
