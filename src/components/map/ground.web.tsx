// The ground of the map in a browser: satellite pictures, roads, your drive and your trail, all
// drawn on one canvas and drawn again for every frame. So nothing is ever stretched, swapped or
// loaded again while you move, and lines keep their width at every zoom.
import { Asset } from 'expo-asset';
import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { useAnimatedReaction } from 'react-native-reanimated';

import { EDGES } from '@/components/map/edges';
import type { GroundProps } from '@/components/map/ground';
import { onceAFrame } from '@/components/map/frame';
import { TILE, TILES_FROM } from '@/components/map/view';
import { PARK_PICTURE, TILES } from '@/constants/map-tiles';
import { Colors } from '@/constants/theme';
import { inClaude } from '@/lib/disk';
import { MAP_HEIGHT, MAP_WIDTH, type Point } from '@/lib/geo';

type Picture = { image?: ImageBitmap | HTMLImageElement; since: number }; // since: when it was ready, 0 is not yet
const pictures = new Map<number, Picture>();

// Unpacked away from the page, so a new picture doesn't hold up your finger. Where files can't be
// read that way (inside Claude), they are unpacked here, one at a time, with room to move in between.
let line: Promise<unknown> = Promise.resolve();
async function unpack(uri: string): Promise<ImageBitmap | HTMLImageElement> {
  const quick = typeof createImageBitmap === 'function';
  if (quick && !inClaude())
    try {
      return await createImageBitmap(await (await fetch(uri)).blob());
    } catch {}
  const image = new Image();
  image.src = uri;
  await image.decode();
  if (!quick) return image;
  const turn = line.then(async () => {
    await new Promise((next) => setTimeout(next, 24));
    return createImageBitmap(image).catch(() => image);
  });
  line = turn;
  return turn;
}

function pictureOf(source: number, ready: () => void) {
  let one = pictures.get(source);
  if (!one) {
    const made: Picture = { since: 0 };
    one = made;
    pictures.set(source, made);
    unpack(Asset.fromModule(source).uri)
      .then((image) => {
        made.image = image;
        made.since = performance.now();
        ready();
      })
      .catch(() => pictures.delete(source));
  }
  return one;
}

function trace(path: Path2D, points: Point[], least = 0) {
  let [lastX, lastY] = [NaN, NaN];
  points.forEach(({ x, y }, i) => {
    if (!i) path.moveTo(x, y);
    else if (i === points.length - 1 || Math.abs(x - lastX) + Math.abs(y - lastY) >= least) path.lineTo(x, y);
    else return;
    [lastX, lastY] = [x, y];
  });
}

type Kind = 'tar' | 'gravel' | 'other';
const kindOf = ({ road }: (typeof EDGES)[number]): Kind => (!road.name ? 'other' : road.tar ? 'tar' : 'gravel');
// Seen from far away: all the roads as two simple lines. Close by: one line for each road.
let far: Record<Kind, Path2D> | undefined;
let near: { path: Path2D; kind: Kind; edge: (typeof EDGES)[number] }[] | undefined;
function farRoads() {
  if (!far) {
    far = { tar: new Path2D(), gravel: new Path2D(), other: new Path2D() };
    for (const edge of EDGES) trace(far[kindOf(edge)], edge.road.points, 30);
  }
  return far;
}
function nearRoads() {
  near ??= EDGES.map((edge) => {
    const path = new Path2D();
    trace(path, edge.road.points);
    return { path, kind: kindOf(edge), edge };
  });
  return near;
}

const lineOf = (points?: Point[]) => {
  if (!points?.length) return;
  const path = new Path2D();
  trace(path, points);
  return path;
};

export function Ground({ live, width, height, route, trails, play }: GroundProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { cx, cy, s } = live;
  const lines = useMemo(() => ({ route: lineOf(route), trails: trails?.map((one) => lineOf(one)).filter((one) => one !== undefined) }), [route, trails]);
  const watched = useMemo(() => {
    if (!play) return;
    const along = [0];
    for (let i = 1; i < play.points.length; i++) along.push(along[i - 1] + Math.hypot(play.points[i].x - play.points[i - 1].x, play.points[i].y - play.points[i - 1].y));
    return { path: lineOf(play.points)!, long: along[along.length - 1] || 1, part: play.part };
  }, [play]);

  const draw = useRef(() => {});
  const waiting = useRef(0);
  const soon = useRef(() => {
    waiting.current ||= requestAnimationFrame(() => {
      waiting.current = 0;
      draw.current();
    });
  });

  useEffect(() => {
    draw.current = () => {
      const pen = canvas.current?.getContext('2d', { alpha: false });
      if (!pen) return;
      const sharp = Math.min(window.devicePixelRatio || 1, 2);
      const scale = s.get();
      const [left, top] = [cx.get() - width / 2 / scale, cy.get() - height / 2 / scale];
      const [right, bottom] = [left + width / scale, top + height / scale];
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.globalAlpha = 1;
      pen.fillStyle = '#1A1214';
      pen.fillRect(0, 0, width * sharp, height * sharp);
      pen.setTransform(scale * sharp, 0, 0, scale * sharp, -left * scale * sharp, -top * scale * sharp);
      pen.imageSmoothingQuality = 'medium';

      const now = performance.now();
      const park = pictureOf(PARK_PICTURE, soon.current);
      const sharpOnes: { image: ImageBitmap | HTMLImageElement; x: number; y: number; shown: number }[] = [];
      let covered = 0; // how much of the screen the sharp pictures fill
      if (scale >= TILES_FROM)
        for (const tile of TILES) {
          const [x, y] = [tile.x * TILE, tile.y * TILE];
          // The ones just beyond the screen are fetched early.
          if (x > right + TILE / 2 || y > bottom + TILE / 2 || x + TILE < left - TILE / 2 || y + TILE < top - TILE / 2) continue;
          const { image, since } = pictureOf(tile.source, soon.current);
          const [w, h] = [Math.min(right, x + TILE) - Math.max(left, x), Math.min(bottom, y + TILE) - Math.max(top, y)];
          if (!image || w <= 0 || h <= 0) continue;
          const shown = Math.min(1, (now - since) / 220 + 0.05);
          sharpOnes.push({ image, x, y, shown });
          if (shown < 1) soon.current();
          else covered += w * h;
        }
      if (park.image && covered < (right - left) * (bottom - top) * 0.999) pen.drawImage(park.image, 0, 0, MAP_WIDTH, MAP_HEIGHT);
      for (const { image, x, y, shown } of sharpOnes) {
        pen.globalAlpha = shown;
        pen.drawImage(image, x, y, TILE + 1 / scale, TILE + 1 / scale);
      }
      pen.globalAlpha = 1;
      // The picture fades out at its edges, so the end of the map is not a hard line.
      const soft = 1100;
      for (const [x, y, w, h, x2, y2] of [
        [0, 0, MAP_WIDTH, soft, 0, soft],
        [0, MAP_HEIGHT, MAP_WIDTH, -soft, 0, MAP_HEIGHT - soft],
        [0, 0, soft, MAP_HEIGHT, soft, 0],
        [MAP_WIDTH, 0, -soft, MAP_HEIGHT, MAP_WIDTH - soft, 0],
      ]) {
        if (Math.min(x, x + w) > right || Math.max(x, x + w) < left || Math.min(y, y + h) > bottom || Math.max(y, y + h) < top) continue;
        const fade = pen.createLinearGradient(x, y, x2, y2);
        fade.addColorStop(0, '#1A1214');
        fade.addColorStop(1, 'rgba(26,18,20,0)');
        pen.fillStyle = fade;
        pen.fillRect(x, y, w, h);
      }

      pen.lineJoin = 'round';
      pen.lineCap = 'round';
      const stroke = (paths: Path2D[], color: string, thick: number) => {
        pen.strokeStyle = color;
        pen.lineWidth = thick / scale;
        for (const path of paths) pen.stroke(path);
      };
      // Lines grow a little as you come closer, without a jump.
      const thick = Math.max(0.7, Math.min(2.1, 0.7 + (Math.log2(scale / 0.03) / 5.6) * 1.0));
      let roads: Record<Kind, Path2D[]>;
      if (scale < 0.05) {
        const { tar, gravel } = farRoads();
        roads = { tar: [tar], gravel: [gravel], other: [] };
      } else {
        roads = { tar: [], gravel: [], other: [] };
        for (const { path, kind, edge } of nearRoads()) if (edge.right > left && edge.left < right && edge.bottom > top && edge.top < bottom) roads[kind].push(path);
        pen.setLineDash([4 / scale, 5 / scale]);
        stroke(roads.other, 'rgba(255,255,255,0.42)', 1.2 * thick);
        pen.setLineDash([]);
      }
      stroke(roads.gravel, 'rgba(24,17,13,0.6)', 4.6 * thick);
      stroke(roads.tar, 'rgba(24,17,13,0.6)', 5.4 * thick);
      stroke(roads.gravel, '#EBD3A9', 2.1 * thick);
      stroke(roads.tar, '#FFFFFF', 3 * thick);
      if (lines.trails) stroke(lines.trails, '#5CC8FF', 4);
      if (lines.route) {
        stroke([lines.route], 'rgba(16,12,10,0.7)', 9.5);
        stroke([lines.route], Colors.sign, 5.5);
      }
      if (watched) {
        const { path, long, part } = watched;
        stroke([path], 'rgba(16,12,10,0.7)', 9.5);
        stroke([path], 'rgba(255,243,208,0.6)', 5);
        pen.setLineDash([long * part.get(), long * 2]);
        pen.lineCap = 'butt';
        stroke([path], Colors.sign, 5.5);
        pen.setLineDash([]);
      }
    };
    soon.current();
  }, [cx, cy, s, width, height, lines, watched]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const sharp = Math.min(window.devicePixelRatio || 1, 2);
    element.width = Math.round(width * sharp);
    element.height = Math.round(height * sharp);
    draw.current();
  }, [width, height]);
  useEffect(() => {
    // The roads for close by are made ready in a quiet moment, before the first zoom needs them.
    const early = setTimeout(nearRoads, 900);
    return () => {
      clearTimeout(early);
      cancelAnimationFrame(waiting.current);
    };
  }, []);

  const part = play?.part;
  useAnimatedReaction(
    () => [cx.get(), cy.get(), s.get(), part?.get()],
    () => onceAFrame(draw),
    [part],
  );

  return <canvas ref={canvas} style={{ ...StyleSheet.flatten(StyleSheet.absoluteFill), width, height, display: 'block' }} />;
}
