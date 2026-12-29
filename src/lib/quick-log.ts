// Understands a quick note such as "2 lions S114, 3km from H3".
import { SPECIES, type Species } from '@/constants/species';

export type Quick = { species: Species; count: number; place: string };

const plain = (text: string) => text.toLowerCase().replace(/[’'-]/g, ' ');

export function readQuickNote(words: string): Quick | undefined {
  const match = words.trim().match(/^(\d{1,3})?\s*(.+)$/);
  if (!match) return undefined;
  const rest = plain(match[2]);
  let best: { species: Species; length: number } | undefined;
  for (const species of SPECIES) {
    const name = plain(species.name);
    // "buffalo" and "hornbill" also match longer names, but the longest exact name wins.
    for (const form of [name, `${name}s`, `${name}es`, name.replace(/y$/, 'ies')])
      if ((rest === form || rest.startsWith(`${form} `)) && form.length > (best?.length ?? 0))
        best = { species, length: form.length };
  }
  const place = best ? match[2].slice(best.length).replace(/^[\s,]+/, '').replace(/^(on|at|near)\s+(the\s+)?/i, '') : '';
  if (!best || (!match[1] && !place)) return undefined;
  return { species: best.species, count: Math.max(1, Number(match[1] ?? 1)), place };
}
