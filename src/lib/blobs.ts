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

async function show(uri: string, copy = false) {
  const image = new Image();
  if (copy) image.crossOrigin = 'anonymous';
  image.src = uri;
  await image.decode();
  return image;
}

// May we read its colours? Some pages may show a picture but not look into it.
function readable(image: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext('2d')!;
  pen.drawImage(image, 0, 0, 1, 1);
  try {
    pen.getImageData(0, 0, 1, 1);
    return true;
  } catch {
    return false;
  }
}

// Opens a photo. Always through an <img>: createImageBitmap(blob) can lose the turn that iPhones
// save with a photo, and then it lies on its side (WebKit bug 237895).
export async function openPicture(uri: string): Promise<HTMLImageElement> {
  const plain = await show(uri).catch(() => undefined);
  if (plain && readable(plain)) return plain;
  try {
    // Some pages may only read pictures that are written out in full.
    const blob = await readBlob(uri);
    const text = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    return await show(text);
  } catch {
    // Ask for one we may copy, and else one we may only show: that one can't be saved in a file.
    return show(uri, true).catch((problem) => {
      if (plain) return plain;
      throw problem;
    });
  }
}

export const readPicture = async (uri: string): Promise<ImageBitmap> => createImageBitmap(await openPicture(uri));
