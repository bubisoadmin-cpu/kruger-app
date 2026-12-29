// Web only: reads a picture's bytes. Pictures we made ourselves are remembered for a minute,
// because some web pages aren't allowed to fetch them back.
const made = new Map<string, Blob>();

export function rememberBlob(blob: Blob) {
  const uri = URL.createObjectURL(blob);
  made.set(uri, blob);
  setTimeout(() => {
    made.delete(uri);
    URL.revokeObjectURL(uri);
  }, 60000);
  return uri;
}

// A photo from this phone. It stays for as long as the page is open.
export function holdFile(file: Blob) {
  const uri = URL.createObjectURL(file);
  made.set(uri, file);
  return uri;
}

export const readBlob = async (uri: string) => made.get(uri) ?? (await fetch(uri)).blob();

export async function readPicture(uri: string): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(await readBlob(uri));
  } catch {
    const image = new Image();
    image.src = uri;
    await image.decode();
    return createImageBitmap(image);
  }
}
