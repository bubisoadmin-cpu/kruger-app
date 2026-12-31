// Web only: a drawn picture as a JPEG file.
// Chrome packs a picture when the page has nothing else to do, which can take many seconds while
// something moves on the screen. When it isn't done soon, we pack it ourselves, straight away.
export function jpegOf(canvas: HTMLCanvasElement, compress: number) {
  return new Promise<Blob | null>((resolve) => {
    const late = setTimeout(() => {
      const [, text = ''] = canvas.toDataURL('image/jpeg', compress).split(',');
      const letters = atob(text);
      const bytes = new Uint8Array(letters.length);
      for (let i = 0; i < letters.length; i++) bytes[i] = letters.charCodeAt(i);
      resolve(bytes.length ? new Blob([bytes], { type: 'image/jpeg' }) : null);
    }, 250);
    canvas.toBlob(
      (blob) => {
        clearTimeout(late);
        resolve(blob);
      },
      'image/jpeg',
      compress,
    );
  });
}
