// Finds the date a photo was taken inside a JPEG file. Phones hand this over by themselves;
// browsers don't, so there we read the first part of the file.
export function dateInJpeg(buffer: ArrayBuffer): string | undefined {
  const view = new DataView(buffer);
  try {
    if (view.getUint16(0) !== 0xffd8) return undefined;
    let at = 2;
    while (at < view.byteLength - 10) {
      const marker = view.getUint16(at);
      if ((marker & 0xff00) !== 0xff00 || marker === 0xffda) return undefined;
      // "Exif" at the start of an APP1 block
      if (marker === 0xffe1 && view.getUint32(at + 4) === 0x45786966) return readDates(view, at + 10);
      at += 2 + view.getUint16(at + 2);
    }
  } catch {
    // Cut short or unusual: no date.
  }
  return undefined;
}

function readDates(view: DataView, start: number) {
  const little = view.getUint16(start) === 0x4949;
  const short = (at: number) => view.getUint16(start + at, little);
  const long = (at: number) => view.getUint32(start + at, little);
  const find = (list: number, tag: number) => {
    for (let i = 0; i < short(list); i++) if (short(list + 2 + i * 12) === tag) return list + 2 + i * 12;
  };
  const text = (entry: number | undefined) => {
    if (entry === undefined) return undefined;
    const from = start + long(entry + 8);
    let words = '';
    for (let i = 0; i < 19; i++) words += String.fromCharCode(view.getUint8(from + i));
    return words;
  };
  const first = long(4);
  const more = find(first, 0x8769);
  const inside = more === undefined ? undefined : long(more + 8);
  // When it was taken, or else when it was made into a file, or else the plain date.
  return (inside !== undefined ? (text(find(inside, 0x9003)) ?? text(find(inside, 0x9004))) : undefined) ?? text(find(first, 0x0132));
}
