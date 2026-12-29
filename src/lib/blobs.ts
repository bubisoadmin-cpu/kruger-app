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
    // Not every page may fetch its own pictures. Then ask for one we may copy, and else at least
    // one we may show: that one can be looked at, but not saved in a file.
    const open = async (copy: boolean) => {
      const image = new Image();
      if (copy) image.crossOrigin = 'anonymous';
      image.src = uri;
      await image.decode();
      return createImageBitmap(image);
    };
    return open(true).catch(() => open(false));
  }
}
