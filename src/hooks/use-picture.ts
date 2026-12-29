// The address of the picture for a jigsaw or painting, and its shape.
import { useEffect, useState } from 'react';
import { Image } from 'react-native';

import { pictureUri, type PictureRef } from '@/lib/picture';

export type Picture = { uri: string; width: number; height: number };

export function usePicture({ photo, species }: PictureRef) {
  const [picture, setPicture] = useState<Picture>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    (async () => {
      try {
        const uri = await pictureUri({ photo, species });
        const [width, height] = await new Promise<[number, number]>((resolve, reject) =>
          Image.getSize(uri, (w, h) => resolve([w, h]), reject),
        );
        if (current) setPicture({ uri, width, height });
      } catch {
        if (current) setFailed(true);
      }
    })();
    return () => {
      current = false;
    };
  }, [photo, species]);
  return { picture, failed };
}
