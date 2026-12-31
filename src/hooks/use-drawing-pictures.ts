import { useEffect, useState } from 'react';

// The small pictures of the drawings are 3 MB, so they're only read by a screen that shows them.
// Never import drawing-pictures.ts straight into a screen: then every start of the app gets slower.
let small: Record<string, number> = {};
export function useDrawingPictures(on: boolean) {
  const [pictures, setPictures] = useState(small);
  useEffect(() => {
    if (!on) return;
    let current = true;
    import('@/constants/drawing-pictures').then(({ DRAWING_PICTURES }) => {
      small = DRAWING_PICTURES;
      if (current) setPictures(small);
    });
    return () => {
      current = false;
    };
  }, [on]);
  return pictures;
}
