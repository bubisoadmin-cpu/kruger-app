// The browser's version of save.ts: draws every page as one sharp picture and puts those in a PDF.
import { cutOf, FAMILY, middleOf, SIZE, type Page } from '@/lib/book/draw';
import { addressOf, keyOf, picturesOn } from '@/lib/book/pictures';
import { withDrawings } from '@/lib/drawings';
import { readPicture } from '@/lib/blobs';
import { claudeDownloads, inClaude } from '@/lib/disk.web';

const SHARP = 2.6; // 1560 dots across 21 cm: clear in print
const SIDE = 595;

export async function drawPage(plain: Page, canvas: HTMLCanvasElement) {
  const page = await withDrawings(plain);
  const pictures = new Map<string, ImageBitmap>();
  for (const item of picturesOn(page)) {
    const uri = await addressOf(item, true);
    if (uri) await readPicture(uri).then((picture) => pictures.set(keyOf(item), picture)).catch(() => {});
  }
  const pen = canvas.getContext('2d')!;
  pen.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  pen.imageSmoothingQuality = 'high';
  pen.lineJoin = pen.lineCap = 'round';
  pen.fillStyle = page.ground;
  pen.fillRect(0, 0, SIZE, SIZE);
  for (const item of page.items) {
    pen.save();
    if (item.turn) {
      const [x, y] = middleOf(item);
      pen.translate(x, y);
      pen.rotate((item.turn * Math.PI) / 180);
      pen.translate(-x, -y);
    }
    if (item.kind === 'shape') {
      const path = new Path2D(item.d);
      if (item.inside) pen.clip(new Path2D(item.inside));
      if (item.move) {
        pen.translate(item.move[0], item.move[1]);
        pen.scale(item.move[2], item.move[2]);
      }
      pen.globalAlpha = item.fade ?? 1;
      if (item.fill) {
        pen.fillStyle = item.fill;
        pen.fill(path);
      }
      if (item.line) {
        pen.strokeStyle = item.line;
        pen.lineWidth = item.thick ?? 2;
        pen.setLineDash(item.dash ?? []);
        pen.stroke(path);
      }
    } else if (item.kind === 'words') {
      pen.font = `${item.size}px ${FAMILY[item.font]}`;
      pen.fillStyle = item.color;
      pen.textAlign = item.align === 'middle' ? 'center' : (item.align ?? 'left');
      if (item.hollow) {
        pen.strokeStyle = item.color;
        pen.lineWidth = item.hollow;
        pen.strokeText(item.text, item.x, item.y);
        pen.fillStyle = '#FFFFFF';
      }
      pen.fillText(item.text, item.x, item.y);
    } else if (item.kind !== 'drawing') {
      const picture = pictures.get(keyOf(item));
      const { x, y, w, h } = item;
      if (item.kind === 'photo') {
        const path = new Path2D(cutOf(item));
        pen.fillStyle = '#D9C7A8';
        pen.fill(path);
        pen.clip(path);
      }
      if (picture && item.kind === 'ink') {
        if (item.inside) pen.clip(new Path2D(item.inside));
        const scale = Math[item.inside ? 'max' : 'min'](w / picture.width, h / picture.height);
        const [iw, ih] = [picture.width * scale, picture.height * scale];
        pen.drawImage(picture, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
      } else if (picture) {
        // Photos fill their place and lose what sticks out. Stickers have the right shape already.
        const scale = Math.max(w / picture.width, h / picture.height);
        const [sw, sh] = item.kind === 'photo' ? [w / scale, h / scale] : [picture.width, picture.height];
        pen.drawImage(picture, (picture.width - sw) / 2, (picture.height - sh) / 2, sw, sh, x, y, w, h);
      }
    }
    pen.restore();
  }
  pictures.forEach((picture) => picture.close());
}

async function makePdf(pages: Page[], onProgress: (done: number) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.round(SIZE * SHARP);
  await Promise.all(Object.values(FAMILY).map((name) => document.fonts.load(`20px ${name}`).catch(() => {})));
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
  object('<</Type/Catalog/Pages 2 0 R>>\nendobj\n');
  object(`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>\nendobj\n`);
  for (const [i, page] of pages.entries()) {
    onProgress(i + 1);
    await drawPage(page, canvas);
    const picture = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('This page could not be drawn'))), 'image/jpeg', 0.86));
    const [drawing, image] = [4 + i * 3, 5 + i * 3];
    object(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${SIDE} ${SIDE}]/Resources<</XObject<</P ${image} 0 R>>>>/Contents ${drawing} 0 R>>\nendobj\n`);
    const put = `q ${SIDE} 0 0 ${SIDE} 0 0 cm /P Do Q`;
    object(`<</Length ${put.length}>>\nstream\n${put}\nendstream\nendobj\n`);
    object(`<</Type/XObject/Subtype/Image/Width ${canvas.width}/Height ${canvas.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${picture.size}>>\nstream\n`);
    add(picture);
    add('\nendstream\nendobj\n');
  }
  canvas.width = canvas.height = 0; // gives its memory back at once
  const start = size;
  add(`xref\n0 ${places.length + 1}\n0000000000 65535 f \n${places.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}`);
  add(`trailer\n<</Size ${places.length + 1}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

export async function saveBook(pages: Page[], title: string, onProgress: (done: number) => void) {
  const data = await makePdf(pages, onProgress);
  const filename = `${title.replace(/[^\p{L}\p{N} -]/gu, '').replace(/ +/g, ' ').trim() || 'Trip book'}.pdf`;
  if (inClaude()) {
    const downloads = await claudeDownloads();
    if (!downloads) throw new Error('Files can’t be saved here');
    try {
      await downloads.save({ filename, data });
    } catch (error) {
      // Saying "no" to saving isn't a problem.
      if ((error as { code?: string }).code !== 'declined') throw error;
    }
    return;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(data);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
