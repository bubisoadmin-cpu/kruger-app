// The ranks, from the points someone has.
export const LEVELS = [
  { from: 0, name: 'First light' },
  { from: 100, name: 'Dusty boots' },
  { from: 300, name: 'Bush walker' },
  { from: 750, name: 'Track reader' },
  { from: 1500, name: 'Elephant path' },
  { from: 3000, name: 'Baobab' },
];
export function levelFor(points: number) {
  const index = LEVELS.reduce((best, level, i) => (points >= level.from ? i : best), 0);
  const next = LEVELS[index + 1];
  return { ...LEVELS[index], number: index + 1, next, part: next ? (points - LEVELS[index].from) / (next.from - LEVELS[index].from) : 1 };
}
