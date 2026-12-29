// Shows a photo someone added, from the app's own folder.
import { Image, type ImageProps } from 'expo-image';

import { usePhotoUri } from '@/lib/photo-files';

export function OwnPhoto({ name, ...rest }: { name: string } & Omit<ImageProps, 'source'>) {
  return <Image source={usePhotoUri(name)} contentFit="cover" recyclingKey={name} {...rest} />;
}
