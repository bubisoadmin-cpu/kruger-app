// One page of the trip book on the screen, in a browser.
import { useId, useMemo } from 'react';

import { svgOf, type Page } from '@/lib/book/draw';
import { keyOf, usePictures } from '@/lib/book/pictures';

export function PageView({ page, size }: { page: Page; size: number }) {
  const id = useId().replace(/\W/g, '');
  const { page: ready, map: pictures } = usePictures(page);
  const drawing = useMemo(() => ({ __html: svgOf(ready, (item) => pictures?.get(keyOf(item)), id) }), [ready, pictures, id]);
  return <div aria-hidden style={{ width: size, height: size, pointerEvents: 'none', userSelect: 'none' }} dangerouslySetInnerHTML={drawing} />;
}
