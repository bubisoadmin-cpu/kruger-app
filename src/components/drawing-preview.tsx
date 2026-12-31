// The drawing you chose, with all its fine lines, before you start on it.
import { memo, useEffect, useState } from 'react';
import Svg, { G, Path } from 'react-native-svg';

import type { Shape } from '@/lib/book/draw';
import { HIGH, WIDE } from '@/lib/scenery';

export const DrawingPreview = memo(function DrawingPreview({ id }: { id: string }) {
  const [drawn, setDrawn] = useState<{ id: string; shapes: Shape[] }>();
  useEffect(() => {
    let current = true;
    import('@/lib/drawings')
      .then(({ pictureOf }) => pictureOf(id, { kind: 'colour', level: 'adults' }, 0, 0, WIDE))
      .then(({ items }) => {
        const shapes = items.filter((item): item is Shape => item.kind === 'shape');
        if (current) setDrawn({ id, shapes: shapes.slice(0, -1) }); // without the frame
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [id]);
  if (drawn?.id !== id) return null;
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${WIDE} ${HIGH}`} preserveAspectRatio="xMidYMid slice" pointerEvents="none">
      {drawn.shapes.map(({ d, fill, line, thick = 2, move = [0, 0, 1] }, i) => (
        <G key={i} transform={`translate(${move[0]} ${move[1]}) scale(${move[2]})`}>
          <Path d={d} fill={fill ?? 'none'} stroke={line} strokeWidth={line ? thick : 0} strokeLinejoin="round" strokeLinecap="round" />
        </G>
      ))}
    </Svg>
  );
});
