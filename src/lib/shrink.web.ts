// The web version of shrink.ts, using the browser's own faster way to resize pictures.
export async function shrink(uri: string, longest = 2000, compress = 0.82) {
  const picture = await createImageBitmap(await (await fetch(uri)).blob());
  const scale = Math.min(1, longest / Math.max(picture.width, picture.height));
  const width = Math.round(picture.width * scale);
  const height = Math.round(picture.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext('2d')!;
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(picture, 0, 0, width, height);
  picture.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', compress));
  if (!blob) throw new Error('This picture could not be resized');
  const made = URL.createObjectURL(blob);
  // Long enough for whoever asked to read it.
  setTimeout(() => URL.revokeObjectURL(made), 60000);
  return { uri: made, width, height };
}
