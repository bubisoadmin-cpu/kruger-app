// Makes a photo a sensible size: still sharp enough to print, but quick to show and to store.
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export async function shrink(uri: string, longest = 2000, compress = 0.82) {
  const context = ImageManipulator.manipulate(uri);
  const original = await context.renderAsync();
  const { width, height } = original;
  let image = original;
  if (Math.max(width, height) > longest) {
    context.resize(width > height ? { width: longest } : { height: longest });
    image = await context.renderAsync();
  }
  const saved = await image.saveAsync({ compress, format: SaveFormat.JPEG });
  // Free the full-size pictures straight away: this matters when adding hundreds of photos.
  if (image !== original) image.release();
  original.release();
  context.release();
  return saved;
}
