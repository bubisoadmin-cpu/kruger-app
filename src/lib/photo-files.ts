// Keeps the photos people add, in the app's own folder on the phone.
// We remember only the file name: the folder's address changes when the app is updated.
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import { useEffect, useState } from 'react';

import { SAMPLE_PHOTOS } from '@/constants/samples';
import { shrink } from '@/lib/shrink';
import { newId } from '@/lib/store';

const folder = new Directory(Paths.document, 'photos');

export async function keepPhoto(uri: string) {
  if (!folder.exists) folder.create({ intermediates: true });
  const small = await shrink(uri);
  const name = `${newId()}.jpg`;
  const temporary = new File(small.uri);
  await temporary.copy(new File(folder, name));
  if (small.uri !== uri) temporary.delete();
  return { name, width: small.width, height: small.height };
}

// The photos of the sample trips come with the app. A few may first have to be unpacked.
async function sampleUri(name: string) {
  const asset = Asset.fromModule(SAMPLE_PHOTOS[name].source);
  if (!asset.localUri) await asset.downloadAsync();
  return asset.localUri ?? asset.uri;
}

export function usePhotoUri(name: string | undefined) {
  const [sample, setSample] = useState<{ name: string; uri: string }>();
  const isSample = Boolean(name && SAMPLE_PHOTOS[name]);
  useEffect(() => {
    let current = true;
    if (name && isSample) sampleUri(name).then((uri) => current && setSample({ name, uri })).catch(() => {});
    return () => {
      current = false;
    };
  }, [name, isSample]);
  if (isSample) return sample?.name === name ? sample?.uri : undefined;
  return name ? new File(folder, name).uri : undefined;
}

export const photoUri = async (name: string) => (SAMPLE_PHOTOS[name] ? sampleUri(name) : new File(folder, name).uri);

// The whole file as text, which is how pictures travel inside a PDF.
export const base64Of = (uri: string) => new File(uri).base64();

export function dropPhoto(name: string) {
  if (SAMPLE_PHOTOS[name]) return;
  const file = new File(folder, name);
  if (file.exists) file.delete();
}
