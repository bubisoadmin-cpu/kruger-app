// Web only: turns the album's pages into a PDF file without the browser's print window, for
// places where printing is blocked. Each page is laid out by the browser, drawn as one picture,
// and the pictures are put in a PDF.
import { PAGE } from '@/lib/album-pages';

const SHARP = 2; // dots for each point: enough for a clear A4 print

function draw(section: HTMLElement) {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE.width * SHARP;
  canvas.height = PAGE.height * SHARP;
  const pen = canvas.getContext('2d')!;
  pen.scale(SHARP, SHARP);
  pen.imageSmoothingQuality = 'high';
  pen.fillStyle = '#FBF6EA';
  pen.fillRect(0, 0, PAGE.width, PAGE.height);
  const page = section.getBoundingClientRect();

  for (const image of section.querySelectorAll('img')) {
    const box = image.getBoundingClientRect();
    // Fill the box and cut off what sticks out, like the page does.
    const scale = Math.max(box.width / image.naturalWidth, box.height / image.naturalHeight);
    const [w, h] = [box.width / scale, box.height / scale];
    pen.drawImage(image, (image.naturalWidth - w) / 2, (image.naturalHeight - h) / 2, w, h, box.x - page.x, box.y - page.y, box.width, box.height);
  }
  if (section.querySelector('.shade')) {
    const shade = pen.createLinearGradient(0, PAGE.height * 0.45, 0, PAGE.height);
    shade.addColorStop(0, 'rgba(10,8,8,0)');
    shade.addColorStop(1, 'rgba(10,8,8,0.75)');
    pen.fillStyle = shade;
    pen.fillRect(0, 0, PAGE.width, PAGE.height);
  }

  const texts = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
  for (let node = texts.nextNode(); node; node = texts.nextNode()) {
    const look = getComputedStyle(node.parentElement!);
    pen.font = `${look.fontStyle} ${look.fontWeight} ${look.fontSize} ${look.fontFamily}`;
    pen.fillStyle = look.color;
    if ('letterSpacing' in pen) pen.letterSpacing = look.letterSpacing === 'normal' ? '0px' : look.letterSpacing;
    pen.textBaseline = 'middle';
    const oneLine = look.textOverflow === 'ellipsis' ? node.parentElement!.getBoundingClientRect().width : undefined;
    // Words that sit at the same height belong on one line.
    let line: { text: string; x: number; y: number } | undefined;
    const write = () => {
      if (!line) return;
      let text = line.text.trimEnd();
      if (oneLine && pen.measureText(text).width > oneLine) {
        while (text && pen.measureText(`${text}…`).width > oneLine) text = text.slice(0, -1);
        text += '…';
      }
      pen.fillText(text, line.x, line.y);
    };
    for (const { 0: word, index } of node.textContent!.matchAll(/\S+\s*/g)) {
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + word.trimEnd().length);
      const box = range.getClientRects()[0];
      if (!box) continue;
      const y = box.y - page.y + box.height / 2;
      if (line && Math.abs(line.y - y) < 3) line.text += word;
      else {
        write();
        line = { text: word, x: box.x - page.x, y };
      }
    }
    write();
  }
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('This page could not be drawn'))), 'image/jpeg', 0.86),
  );
}

export async function makePdf(html: string): Promise<Blob> {
  const holder = document.createElement('div');
  holder.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;overflow:hidden;visibility:hidden';
  const root = holder.attachShadow({ mode: 'open' });
  const inside = new DOMParser().parseFromString(html, 'text/html');
  const style = document.createElement('style');
  style.textContent = inside.querySelector('style')!.textContent!.replace('body{', '.album{');
  const album = document.createElement('div');
  album.className = 'album';
  album.append(...inside.body.childNodes);
  root.append(style, album);
  document.body.append(holder);
  try {
    const parts: BlobPart[] = ['%PDF-1.4\n'];
    const places: number[] = [];
    let size = 9;
    const add = (part: string | Blob) => {
      parts.push(part);
      size += typeof part === 'string' ? part.length : part.size;
    };
    const object = (body: string) => {
      places.push(size);
      add(`${places.length} 0 obj\n${body}`);
    };
    const pages = [...album.children] as HTMLElement[];
    object('<</Type/Catalog/Pages 2 0 R>>\nendobj\n');
    object(`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>\nendobj\n`);
    for (const [i, page] of pages.entries()) {
      await Promise.all([...page.querySelectorAll('img')].map((image) => image.decode()));
      const picture = await draw(page);
      const [drawing, image] = [4 + i * 3, 5 + i * 3];
      const { width, height } = PAGE;
      object(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${width} ${height}]/Resources<</XObject<</P ${image} 0 R>>>>/Contents ${drawing} 0 R>>\nendobj\n`);
      const put = `q ${width} 0 0 ${height} 0 0 cm /P Do Q`;
      object(`<</Length ${put.length}>>\nstream\n${put}\nendstream\nendobj\n`);
      object(
        `<</Type/XObject/Subtype/Image/Width ${width * SHARP}/Height ${height * SHARP}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${picture.size}>>\nstream\n`,
      );
      add(picture);
      add('\nendstream\nendobj\n');
      page.remove(); // done with it: free its photos
    }
    const start = size;
    add(`xref\n0 ${places.length + 1}\n0000000000 65535 f \n${places.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}`);
    add(`trailer\n<</Size ${places.length + 1}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  } finally {
    holder.remove();
  }
}
