// The part of the offline identifier that is the same on every phone and in the browser: where to
// look, and what to tell the person.
import { getSpecies } from '@/constants/species';
import type { Answer, Guess, Square } from '@/lib/identify';

export type Known = { id: string; group?: string; sort?: string; name: string; sci: string; tested: boolean; danger?: boolean; neverLog?: boolean; appId?: string };
export type Labels = { species: Known[]; limits: Record<'sure' | 'sureBird' | 'likely' | 'other' | 'danger' | 'hint' | 'sort', number> };
export type Area = { x: number; y: number; w: number; h: number }; // in the photo's own pixels
export type Look = { p: number[]; heat: number[] };

// The part of the photo inside the person's square, or all of it.
export function areaOf(pw: number, ph: number, square: Square | undefined): Area {
  if (!square) return { x: 0, y: 0, w: pw, h: ph };
  const side = Math.min(square.wide * pw, pw, ph);
  return { x: Math.max(0, Math.min(pw - side, square.x * pw - side / 2)), y: Math.max(0, Math.min(ph - side, square.y * ph - side / 2)), w: side, h: side };
}

// `heat` says for 16 x 16 pieces of the area how much each looks like an animal. This gives the
// part around the warmest patch, always inside the area.
const CELLS = 16;
export function spotOf(heat: number[], area: Area): Area {
  const warm = heat.map((value) => 1 / (1 + Math.exp(-value)));
  const within = (value: number) => Math.min(CELLS - 1, Math.max(0, value));
  const at = (y: number, x: number) => warm[within(y) * CELLS + within(x)];
  const even = warm.map((_, i) => {
    const [y, x] = [Math.floor(i / CELLS), i % CELLS];
    return (2 * at(y, x) + at(y, x + 1) + at(y, x - 1) + at(y + 1, x) + at(y - 1, x)) / 6;
  });
  const top = even.indexOf(Math.max(...even));
  const seen = new Set([top]);
  const next = [top];
  let [left, right, high, low] = [CELLS, 0, CELLS, 0];
  while (next.length) {
    const i = next.pop()!;
    const [y, x] = [Math.floor(i / CELLS), i % CELLS];
    [left, right, high, low] = [Math.min(left, x), Math.max(right, x + 1), Math.min(high, y), Math.max(low, y + 1)];
    for (const [v, u] of [[y, x + 1], [y, x - 1], [y + 1, x], [y - 1, x]]) {
      const j = v * CELLS + u;
      if (v < 0 || v >= CELLS || u < 0 || u >= CELLS || seen.has(j) || even[j] < even[top] * 0.45) continue;
      seen.add(j);
      next.push(j);
    }
  }
  const side = Math.max(((right - left) / CELLS) * area.w, ((low - high) / CELLS) * area.h, 0.16 * Math.min(area.w, area.h)) * 1.3;
  const [w, h] = [Math.min(side, area.w), Math.min(side, area.h)];
  const x = area.x + ((left + right) / 2 / CELLS) * area.w - w / 2;
  const y = area.y + ((high + low) / 2 / CELLS) * area.h - h / 2;
  return { x: Math.min(Math.max(x, area.x), area.x + area.w - w), y: Math.min(Math.max(y, area.y), area.y + area.h - h), w, h };
}

// It looks twice: at the whole photo (or the part the person zoomed in on), then closer at the spot
// where it saw an animal.
export async function twoLooks(area: Area, look: (part: Area) => Promise<Look>) {
  const first = await look(area);
  const spot = spotOf(first.heat, area);
  const share = (spot.w * spot.h) / (area.w * area.h);
  if (share > 0.8) return first.p; // the animal already fills it
  const second = await look(spot);
  // The smaller the animal, the more the closer look counts.
  const weight = 0.5 + 0.4 * Math.min(1, (0.8 - share) / 0.55);
  return first.p.map((chance, i) => (1 - weight) * chance + weight * second.p[i]);
}

export const GUESS_ONLY = 'I can’t tell which kind.';

// Turns the chances into what the person is told. After the known animals come five more:
// snake, spider, scorpion, some other animal, and no animal at all.
export function answerFor({ species, limits }: Labels, chances: number[]): Answer {
  const [snake, spider, scorpion, other, none] = chances.slice(species.length);
  const top = species
    .map((one, index) => ({ one, chance: chances[index] }))
    .sort((a, b) => b.chance - a.chance)
    .slice(0, 3)
    .filter(({ chance }, index) => chance >= (index ? 0.05 : 0.02));
  const best = top[0]?.chance ?? 0;
  // Never names the kind of snake, spider or scorpion, and never calls anything safe.
  if (snake >= limits.danger && snake >= spider && snake >= scorpion)
    return { kind: 'care', head: 'This looks like a snake', text: GUESS_ONLY, care: 'Treat it as dangerous. Stay well back and don’t touch it.', guesses: [] };
  if (spider + scorpion >= limits.danger)
    return { kind: 'care', head: scorpion > spider ? 'This looks like a scorpion' : 'This looks like a spider', text: GUESS_ONLY, care: 'Treat it as dangerous. Don’t touch it.', guesses: [] };

  const likelyOne = (test: (one: Known) => boolean | undefined) => top.some(({ one, chance }, index) => test(one) && (index === 0 || chance >= 0.15));
  const care =
    [
      likelyOne((one) => one.danger) && 'Dangerous animal. Keep well back and stay in your car.',
      snake + spider + scorpion >= 0.15 && 'It could also be a snake, spider or scorpion. Stay well back.',
      likelyOne((one) => one.neverLog) && 'Please don’t share where or when you saw it. That helps keep rhinos safe from poachers.',
    ]
      .filter(Boolean)
      .join(' ') || undefined;
  const guesses: Guess[] = top.map(({ one, chance }) => ({ name: getSpecies(one.appId)?.name ?? one.name, latin: one.sci, chance, key: one.appId ?? one.id, id: one.neverLog ? undefined : one.appId, never: one.neverLog }));

  // One that couldn't be tested on any photo is never more than "probably".
  if (best >= (top[0]?.one.group === 'bird' ? limits.sureBird : limits.sure) && top[0].one.tested) return { kind: 'sure', head: 'Quite sure', care, guesses: guesses.slice(0, 1) };
  if (other + none > best && other + none >= limits.other && best < limits.hint)
    return none > other
      ? { kind: 'none', head: 'I don’t see an animal here', text: 'If there is one, zoom in on it.', care, guesses: [] }
      : { kind: 'other', head: 'I don’t know this one', text: 'It may be an animal that isn’t on my list, so I would rather not guess.', care, guesses: [] };
  if (best >= limits.likely) return { kind: 'likely', head: 'Probably', care, guesses };
  // A poor photo can still show what sort it is: "a heron or egret", with the likely ones under it.
  const sorts = new Map<string, number>();
  species.forEach((one, i) => one.sort && sorts.set(one.sort, (sorts.get(one.sort) ?? 0) + chances[i]));
  const [sort, share] = [...sorts].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
  if (guesses.length && share >= limits.sort)
    return { kind: 'unsure', head: `This looks like ${sort}`, text: 'The photo doesn’t show enough to tell which one. It could be one of these.', care, guesses };
  return { kind: 'unsure', head: 'I’m not sure', text: guesses.length ? 'This is my best guess. Look at the others below too.' : 'I have no good guess.', care, guesses };
}
