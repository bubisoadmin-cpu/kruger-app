// On web pages every piece is cut out once and kept as a small picture. After that, moving a piece
// only moves that picture: nothing is drawn again. A drawn shape with the whole photo behind it, as on
// phones, made Safari draw everything again for each step.
import { memo, useEffect, useRef } from 'react';

import { frameOf, type Puzzle } from '@/lib/jigsaw';

import type { BoardProps, PieceProps } from './pictures';

const FADED = 0.32;

// The photo, opened once for all the pieces.
let last: { uri: string; photo: Promise<HTMLImageElement> } | undefined;
function open(uri: string) {
  if (last?.uri !== uri) {
    const photo = new Promise<HTMLImageElement>((done, failed) => {
      const image = new Image();
      image.onload = () => (image.decode ? image.decode() : Promise.resolve()).then(() => done(image), () => done(image));
      image.onerror = failed;
      image.src = uri;
    });
    last = { uri, photo };
  }
  return last!.photo;
}

const shapes = new WeakMap<Puzzle, Path2D[]>();
function shapesOf(puzzle: Puzzle) {
  if (!shapes.has(puzzle)) shapes.set(puzzle, puzzle.pieces.map((piece) => new Path2D(piece.path)));
  return shapes.get(puzzle)!;
}
const sharp = () => Math.min(2, window.devicePixelRatio || 1);

export const PieceArt = memo(function PieceArt({ piece, puzzle, picture, units, size }: PieceProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let current = true;
    open(picture.uri)
      .then((photo) => {
        const canvas = ref.current;
        const pen = current && canvas?.getContext('2d');
        if (!canvas || !pen) return;
        const { x, y, reach } = frameOf(piece, puzzle);
        const dots = Math.max(1, Math.round(size * sharp()));
        canvas.width = canvas.height = dots;
        const shape = shapesOf(puzzle)[piece.id];
        pen.setTransform(dots / reach, 0, 0, dots / reach, (-x * dots) / reach, (-y * dots) / reach);
        pen.save();
        pen.clip(shape);
        // Only the part of the photo that is on this piece.
        const [left, top, right, bottom] = [Math.max(0, x), Math.max(0, y), Math.min(units.w, x + reach), Math.min(units.h, y + reach)];
        const [sx, sy] = [photo.naturalWidth / units.w, photo.naturalHeight / units.h];
        pen.drawImage(photo, left * sx, top * sy, (right - left) * sx, (bottom - top) * sy, left, top, right - left, bottom - top);
        pen.restore();
        pen.strokeStyle = 'rgba(255,255,255,0.75)';
        pen.lineWidth = reach / 80;
        pen.stroke(shape);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [piece, puzzle, picture, units, size]);
  return <canvas ref={ref} style={{ width: size, height: size, display: 'block', pointerEvents: 'none' }} />;
});

export const BoardArt = memo(function BoardArt(props: BoardProps) {
  const { puzzle, picture, width, height } = props;
  const ref = useRef<HTMLCanvasElement>(null);
  const before = useRef<{ look: string; done: Set<number> }>(undefined);
  useEffect(() => {
    let current = true;
    open(picture.uri)
      .then((photo) => {
        const canvas = ref.current;
        const pen = current && canvas?.getContext('2d');
        if (canvas && pen) before.current = draw(canvas, pen, photo, props, before.current);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [props, picture, puzzle]);
  return <canvas ref={ref} style={{ width, height, display: 'block' }} />;
});

function draw(canvas: HTMLCanvasElement, pen: CanvasRenderingContext2D, photo: HTMLImageElement, props: BoardProps, before?: { look: string; done: Set<number> }) {
  const { puzzle, picture, units, done, outlines, faded, whole, finished, width, height } = props;
  // The board is already drawn larger than it looks, for zooming in.
  const dots = Math.min(2400, Math.round(width * Math.min(1.5, sharp())));
  const look = [picture.uri, dots, height, outlines, faded, whole, finished, puzzle.pieces.length].join();
  const all = finished || whole;
  const shapes = shapesOf(puzzle);
  const seam = Math.min(2.2, puzzle.cell.w / 40);
  // One more piece in place: only that one is added.
  const added = before?.look === look && [...before.done].every((id) => done.has(id));
  if (!added) {
    canvas.width = dots;
    canvas.height = Math.round((dots * units.h) / units.w);
  }
  pen.setTransform(dots / units.w, 0, 0, dots / units.w, 0, 0);
  const picturePart = () => pen.drawImage(photo, 0, 0, units.w, units.h);
  if (!added) {
    pen.fillStyle = '#CFC6B8';
    pen.fillRect(0, 0, units.w, units.h);
    if (all) picturePart();
    else if (faded) {
      pen.globalAlpha = FADED;
      picturePart();
      pen.globalAlpha = 1;
    }
    if (outlines && !all) {
      pen.strokeStyle = 'rgba(70,48,38,0.62)';
      pen.lineWidth = Math.min(3, puzzle.cell.w / 26);
      for (const shape of shapes) pen.stroke(shape);
    }
  }
  if (!whole) {
    const fresh = [...done].filter((id) => shapes[id] && !(added && before!.done.has(id)));
    if (!all && fresh.length) {
      const together = new Path2D();
      for (const id of fresh) together.addPath(shapes[id]);
      pen.save();
      pen.clip(together);
      picturePart();
      pen.restore();
    }
    pen.strokeStyle = finished ? 'rgba(20,12,10,0.22)' : 'rgba(20,12,10,0.5)';
    pen.lineWidth = seam;
    for (const id of fresh) pen.stroke(shapes[id]);
  }
  return { look, done };
}
