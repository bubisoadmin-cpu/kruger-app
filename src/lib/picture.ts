// The picture used for a jigsaw or painting: one of your photos, or one from the animal book.
import { Asset } from 'expo-asset';

import { getSpecies } from '@/constants/species';
import { photoUri } from '@/lib/photo-files';

export type PictureRef = { photo?: string; species?: string };

export async function pictureUri({ photo, species }: PictureRef) {
  if (photo) return photoUri(photo);
  const asset = Asset.fromModule(getSpecies(species)!.photo);
  await asset.downloadAsync();
  return asset.localUri ?? asset.uri;
}
