// Keeps the photos people add, in the app's own folder on the phone.
// We remember only the file name: the folder's address changes when the app is updated.
import { Directory, File, Paths } from 'expo-file-system';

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

export function usePhotoUri(name: string | undefined) {
  return name ? new File(folder, name).uri : undefined;
}

export const photoUri = async (name: string) => new File(folder, name).uri;

// The whole file as text, which is how pictures travel inside a PDF.
export const base64Of = (uri: string) => new File(uri).base64();

export function dropPhoto(name: string) {
  const file = new File(folder, name);
  if (file.exists) file.delete();
}
