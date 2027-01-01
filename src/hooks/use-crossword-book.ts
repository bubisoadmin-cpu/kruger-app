import { useEffect, useMemo, useState } from 'react';

import { crosswordDays, type Level } from '@/lib/crossword';
import { crosswordPages, puzzleAt, PUZZLES } from '@/lib/crossword-book';
import { sightings } from '@/lib/sightings';

type Made = NonNullable<ReturnType<typeof puzzleAt>>;
// Lays out one crossword after the other. `pages` is there once they are all made.
export function useCrosswordBook(level: Level) {
  const seen = sightings.use();
  const days = useMemo(() => crosswordDays(seen), [seen]);
  const [result, setResult] = useState<{ days: typeof days; level: Level; made: Made[] }>();
  useEffect(() => {
    const made: Made[] = [];
    let timer: ReturnType<typeof setTimeout>;
    const next = (index: number) => {
      const one = puzzleAt(index, days, level);
      if (one) made.push(one);
      if (index + 1 < PUZZLES) timer = setTimeout(() => next(index + 1), 0);
      else setResult({ days, level, made });
    };
    timer = setTimeout(() => next(0), 0);
    return () => clearTimeout(timer);
  }, [days, level]);
  const ready = result?.days === days && result.level === level ? result : undefined;
  return { pages: useMemo(() => (ready ? crosswordPages(ready.made, level) : []), [ready, level]), own: Math.min(PUZZLES, days.length) };
}
