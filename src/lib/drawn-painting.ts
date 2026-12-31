// Turns a drawing from the colouring books into a picture to paint on the screen: every place between
// the lines that has its own colour becomes a part you can tap.
import { cover, DOT } from '@/lib/cover';
import { pictureOf } from '@/lib/drawings';
import type { Move, Shape as Drawn } from '@/lib/book/draw';
import { outlines, roomiest, type Painting, type Shape } from '@/lib/paint';
import { HIGH, PAINTS, WIDE } from '@/lib/scenery';

// One thing in the picture, from back to front: its edge, its lines, and the parts you can paint in it.
export type Layer = { d: string; fill?: string; line?: string; thick?: number; move?: Move; shapes: number[]; animal?: boolean };
export type DrawnPainting = Painting & { layers: Layer[] };

const breathe = () => new Promise((resolve) => setTimeout(resolve, 0));

export async function drawnPainting(id: string, level: 'kids' | 'adults', numbers: boolean, plain = false): Promise<DrawnPainting> {
  const { items } = await pictureOf(id, { kind: 'numbers', level }, 0, 0, WIDE, true, undefined, plain);
  await breathe();
  const things = items.filter((item): item is Drawn => item.kind === 'shape');
  things.pop(); // the frame
  const [width, height] = [Math.round(WIDE / DOT), Math.round(HIGH / DOT)];

  // 1. Which thing is on top in every dot. The dots of a line belong to nobody yet.
  const top = new Int16Array(width * height).fill(-1);
  const body = things.findIndex((thing) => thing.role === 'body');
  const lines = things.findIndex((thing) => thing.role === 'lines');
  things.forEach((thing, i) => {
    if (thing.fill) cover(top, width, height, thing, i === lines ? -1 : i);
  });
  await breathe();

  // 2. Behind the animal each thing is one part. On the animal, each place between lines is.
  const inAnimal = (i: number) => i >= body && i < lines;
  const owner = new Int32Array(top.length).fill(-1);
  const found: { thing: number; dots: number[] }[] = [];
  const whole = new Map<number, number[]>();
  const seen = new Uint8Array(top.length);
  for (let start = 0; start < top.length; start++) {
    const thing = top[start];
    if (thing < 0 || seen[start]) continue;
    if (!inAnimal(thing)) {
      const dots = whole.get(thing) ?? [];
      if (!dots.length) {
        whole.set(thing, dots);
        found.push({ thing, dots });
      }
      dots.push(start);
      continue;
    }
    const dots = [start];
    seen[start] = 1;
    for (let k = 0; k < dots.length; k++) {
      const x = dots[k] % width;
      for (const [near, ok] of [[dots[k] - 1, x > 0], [dots[k] + 1, x < width - 1], [dots[k] - width, true], [dots[k] + width, true]] as const)
        if (ok && near >= 0 && near < top.length && !seen[near] && top[near] === thing) {
          seen[near] = 1;
          dots.push(near);
        }
    }
    found.push({ thing, dots });
  }
  // Clouds stay white, and specks that are too small to tap go to their neighbour.
  const least = (thing: number) => (level === 'kids' ? 70 : inAnimal(thing) || plain ? 34 : 110);
  const parts = found.filter(({ thing, dots }) => dots.length >= least(thing) && !(numbers && things[thing].fill === PAINTS.cloud));
  parts.forEach(({ dots }, id) => dots.forEach((dot) => (owner[dot] = id)));
  const spots = roomiest(owner.map((id) => (id < 0 ? parts.length : id)), parts.length + 1, width, height);

  // 3. The dots under the lines go to the nearest part.
  let edge = [...owner.keys()].filter((dot) => owner[dot] >= 0);
  while (edge.length) {
    const next: number[] = [];
    for (const dot of edge) {
      const x = dot % width;
      for (const [near, ok] of [[dot - 1, x > 0], [dot + 1, x < width - 1], [dot - width, true], [dot + width, true]] as const)
        if (ok && near >= 0 && near < owner.length && owner[near] < 0) {
          owner[near] = owner[dot];
          next.push(near);
        }
    }
    edge = next;
  }
  await breathe();

  const colors: string[] = [];
  const paths = outlines(owner, parts.length, width, height);
  const shapes: Shape[] = parts.map(({ thing }, id) => {
    const color = things[thing].fill!;
    if (!colors.includes(color)) colors.push(color);
    return { color: colors.indexOf(color), path: paths[id], ...spots[id] };
  });
  const layers = things.flatMap((thing, i): Layer[] => {
    if (inAnimal(i) && i !== body) return [];
    const own = parts.flatMap((part, id) => (part.thing === i || (i === body && inAnimal(part.thing)) ? [id] : []));
    const animal = i === body;
    // A thing with nothing to tap already has its colour.
    const fill = i === lines ? thing.fill : thing.fill && (own.length ? '#FFFFFF' : thing.fill);
    return [{ d: thing.d, fill, line: animal ? undefined : thing.line, thick: thing.thick, move: thing.move, shapes: own, animal }];
  });
  return { width, height, colors, shapes, owner, layers };
}
