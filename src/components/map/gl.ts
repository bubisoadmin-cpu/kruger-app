// The map in a browser, drawn by the phone's graphics chip. Pictures, roads, names and animals are
// handed over once. After that, moving the map only means telling the chip where to look, so every
// frame is light and everything moves as one.
import { Asset } from 'expo-asset';

import { TILE, TILES_FROM } from '@/components/map/view';
import { PARK_PICTURE, TILES } from '@/constants/map-tiles';
import { MAP_HEIGHT, MAP_WIDTH, ROADS, type Point } from '@/lib/geo';

// A small picture that stands on the map: painted once, then kept with all the others.
export type Stamp = { key: string; w: number; h: number; needs?: number; paint: (pen: CanvasRenderingContext2D, image?: HTMLImageElement) => void };
// One stamp on its place. `dx`, `dy`: its middle, seen from the spot on the map.
export type Thing = { key: string; x: number; y: number; dx: number; dy: number; stamp: Stamp; on: boolean; strong?: number; pops?: boolean };
export type Line = { points: Point[]; color: Ink; thick: number; upTo?: () => number };
export type Ink = [number, number, number, number];
type Look = { cx: number; cy: number; s: number };

const VIEW = `#version 300 es
precision highp float;
uniform vec3 look; // the middle of the screen on the map, and pixels for one map unit
uniform vec2 room; // half the screen, in pixels
vec4 onScreen(vec2 at, vec2 push) {
  return vec4(((at - look.xy) * look.z + push) / room * vec2(1., -1.), 0., 1.);
}`;

const PICTURE = [
  `${VIEW}
in vec2 corner;
uniform vec4 box;
out vec2 spot;
out vec2 at;
void main() {
  spot = corner;
  at = box.xy + corner * box.zw;
  gl_Position = onScreen(at, vec2(0.));
}`,
  `#version 300 es
precision highp float;
uniform sampler2D picture;
uniform float shown;
in vec2 spot;
in vec2 at;
out vec4 color;
void main() {
  // The picture fades out at the edges of the map, so its end is not a hard line.
  vec2 near = min(at, vec2(${MAP_WIDTH}., ${MAP_HEIGHT}.) - at) / 1100.;
  float fade = clamp(near.x, 0., 1.) * clamp(near.y, 0., 1.);
  color = vec4(mix(vec3(.102, .071, .078), texture(picture, spot).rgb, fade), 1.) * shown;
}`,
];

const ROAD = [
  `${VIEW}
in vec2 at;
in vec2 push;
in vec3 edge; // across the line, past its end, and how far along
uniform float half_;
out vec3 from;
void main() {
  from = vec3(edge.xy * (half_ + 1.), edge.z);
  gl_Position = onScreen(at, push * (half_ + 1.));
}`,
  `#version 300 es
precision highp float;
uniform float half_;
uniform vec4 ink;
uniform vec2 dash; // how long, and how often. In map units
uniform float upTo;
in vec3 from;
out vec4 color;
void main() {
  if (from.z > upTo || (dash.y > 0. && mod(from.z, dash.y) > dash.x)) discard;
  float a = clamp(half_ + .5 - length(from.xy), 0., 1.) * ink.a;
  color = vec4(ink.rgb * a, a);
}`,
];

const STAMP = [
  `#version 300 es
precision highp float;
in vec2 at;
in vec3 from;
uniform vec2 room;
out vec3 spot;
void main() {
  spot = from;
  gl_Position = vec4((at / room - 1.) * vec2(1., -1.), 0., 1.);
}`,
  `#version 300 es
precision mediump float;
uniform sampler2D sheet;
in vec3 spot;
out vec4 color;
void main() {
  color = texture(sheet, spot.xy) * spot.z;
}`,
];

// Leaves out points that hardly change the line.
function simpler(points: Point[], least: number): Point[] {
  if (points.length < 3 || !least) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const todo = [[0, points.length - 1]];
  for (let job = todo.pop(); job; job = todo.pop()) {
    const [a, b] = job;
    const [ax, ay, dx, dy] = [points[a].x, points[a].y, points[b].x - points[a].x, points[b].y - points[a].y];
    const long = dx * dx + dy * dy;
    let [worst, at] = [least, 0];
    for (let i = a + 1; i < b; i++) {
      const t = long ? Math.max(0, Math.min(1, ((points[i].x - ax) * dx + (points[i].y - ay) * dy) / long)) : 0;
      const away = Math.hypot(points[i].x - ax - t * dx, points[i].y - ay - t * dy);
      if (away > worst) [worst, at] = [away, i];
    }
    if (at) {
      keep[at] = 1;
      todo.push([a, at], [at, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

// A line as a ribbon of triangles, with round ends and round sharp corners.
function ribbon(lines: Point[][], least = 0) {
  const corners: number[] = [];
  const order: number[] = [];
  let count = 0;
  const pair = (x: number, y: number, tx: number, ty: number, nx: number, ny: number, past: number, along: number, join: boolean) => {
    corners.push(x, y, nx + tx * past, ny + ty * past, 1, Math.abs(past), along, x, y, -nx + tx * past, -ny + ty * past, -1, Math.abs(past), along);
    if (join) order.push(count - 2, count - 1, count, count - 1, count + 1, count);
    count += 2;
  };
  for (const line of lines) {
    const points = simpler(line, least).filter((one, i, all) => !i || one.x !== all[i - 1].x || one.y !== all[i - 1].y);
    if (points.length < 2) continue;
    let along = 0;
    let [bx, by] = [0, 0];
    for (let i = 0; i < points.length; i++) {
      const { x, y } = points[i];
      const next = points[i + 1];
      const long = next ? Math.hypot(next.x - x, next.y - y) : 0;
      const [tx, ty] = next ? [(next.x - x) / long, (next.y - y) / long] : [bx, by];
      if (!i) {
        pair(x, y, tx, ty, -ty, tx, -1, along, false);
        pair(x, y, tx, ty, -ty, tx, 0, along, true);
      } else if (!next) {
        pair(x, y, bx, by, -by, bx, 0, along, true);
        pair(x, y, bx, by, -by, bx, 1, along, true);
      } else {
        const turn = 1 + bx * tx + by * ty;
        if (turn > 0.6) pair(x, y, tx, ty, -(by + ty) / turn, (bx + tx) / turn, 0, along, true);
        else {
          pair(x, y, bx, by, -by, bx, 0, along, true);
          pair(x, y, bx, by, -by, bx, 1, along, true);
          pair(x, y, tx, ty, -ty, tx, -1, along, false);
          pair(x, y, tx, ty, -ty, tx, 0, along, true);
        }
      }
      [bx, by] = [tx, ty];
      along += long;
    }
  }
  return { corners: new Float32Array(corners), order: new Uint32Array(order) };
}

type Kind = 'tar' | 'gravel' | 'other';
type Ribbon = ReturnType<typeof ribbon>;
const LEVELS = [30, 7, 0]; // from far away, closer, and close by
const sorted: Record<Kind, Point[][]> = { tar: [], gravel: [], other: [] };
const roadShapes = new Map<string, Ribbon>();
function roadShape(kind: Kind, level: number) {
  if (!sorted.tar.length) for (const road of ROADS) sorted[!road.name ? 'other' : road.tar ? 'tar' : 'gravel'].push(road.points);
  const key = `${kind}${level}`;
  let shape = roadShapes.get(key);
  if (!shape) roadShapes.set(key, (shape = ribbon(sorted[kind], LEVELS[level])));
  return shape;
}

// Pictures are fetched a few at a time, and unpacked before they are needed.
const images = new Map<number, HTMLImageElement | 'busy'>();
let busy = 0;
function imageOf(source: number, ready: () => void, most = 6) {
  const have = images.get(source);
  if (have) return have === 'busy' ? undefined : have;
  if (busy >= most) return;
  busy++;
  images.set(source, 'busy');
  const image = new Image();
  image.src = Asset.fromModule(source).uri;
  image
    .decode()
    .then(
      () => images.set(source, image),
      () => setTimeout(() => images.delete(source), 2000),
    )
    .finally(() => {
      busy--;
      ready();
    });
}

const INK = {
  edge: [24 / 255, 17 / 255, 13 / 255, 0.6] as Ink,
  gravel: [235 / 255, 211 / 255, 169 / 255, 1] as Ink,
  tar: [1, 1, 1, 1] as Ink,
  path: [1, 1, 1, 0.42] as Ink,
};
const SHEET = 2048; // the sheet all stamps are kept on
const ROOM = 90e6; // memory for the sharp pictures, in bytes

export type Board = {
  size: (width: number, height: number) => void;
  show: (things: Thing[], lines: Line[]) => void;
  place: (key: string, at: Point) => void;
  draw: (look: Look) => boolean; // true: something is still fading or loading
  lost: () => boolean; // the graphics chip was taken away
  close: () => void;
};

// Undefined when this browser can't do it. Then the older way of drawing is used.
export function openBoard(canvas: HTMLCanvasElement, sharp: number, again: () => void): Board | undefined {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl || gl.isContextLost()) return;

  const build = ([vertex, fragment]: string[], names: string[]) => {
    const program = gl.createProgram();
    for (const [kind, text] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    names.forEach((name, i) => gl.bindAttribLocation(program, i, name));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    const spots = new Map<string, WebGLUniformLocation | null>();
    return {
      program,
      at: (name: string) => {
        if (!spots.has(name)) spots.set(name, gl.getUniformLocation(program, name));
        return spots.get(name)!;
      },
    };
  };
  const picture = build(PICTURE, ['corner']);
  const road = build(ROAD, ['at', 'push', 'edge']);
  const stamper = build(STAMP, ['at', 'from']);
  if (!picture || !road || !stamper) return;

  const square = gl.createVertexArray();
  gl.bindVertexArray(square);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const stampShape = gl.createVertexArray();
  const stampCorners = gl.createBuffer();
  gl.bindVertexArray(stampShape);
  gl.bindBuffer(gl.ARRAY_BUFFER, stampCorners);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 20, 8);

  // Lines: handed over once, kept until they change.
  type Kept = { shape: WebGLVertexArrayObject; buffers: WebGLBuffer[]; count: number };
  const keep = ({ corners, order }: Ribbon): Kept => {
    const shape = gl.createVertexArray();
    const buffers = [gl.createBuffer(), gl.createBuffer()];
    gl.bindVertexArray(shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0]);
    gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[1]);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
    for (const [i, size, from] of [
      [0, 2, 0],
      [1, 2, 8],
      [2, 3, 16],
    ]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 28, from);
    }
    gl.bindVertexArray(null);
    return { shape, buffers, count: order.length };
  };
  const drop = ({ shape, buffers }: Kept) => {
    gl.deleteVertexArray(shape);
    buffers.forEach((one) => gl.deleteBuffer(one));
  };
  const roads = new Map<string, Kept>();
  const roadOf = (kind: Kind, level: number) => {
    const key = `${kind}${level}`;
    let one = roads.get(key);
    if (!one) roads.set(key, (one = keep(roadShape(kind, level))));
    return one;
  };
  let extra: { points: Point[]; kept: Kept }[] = [];
  let lines: Line[] = [];

  const texture = (small: number) => {
    const one = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, one);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, small);
    return one;
  };

  // The satellite pictures. Seen from further away a picture of half the size is enough, which takes
  // a quarter of the memory.
  type Laid = { texture: WebGLTexture; since: number; used: number; bytes: number };
  const laid = new Map<string, Laid>();
  let waiting = false;
  let fresh = 0; // one new picture for each frame: handing it over is the heavy part
  // Unpacked away from the page itself, so handing them over doesn't hold anything up.
  const unpacked = new Map<string, ImageBitmap | HTMLImageElement | 'busy'>();
  let unpacking = 0;
  const unpack = (key: string, image: HTMLImageElement, half: boolean) => {
    const have = unpacked.get(key);
    if (have) return have === 'busy' ? undefined : have;
    if (unpacking > 1) return;
    unpacking++;
    unpacked.set(key, 'busy');
    createImageBitmap(image, half ? { resizeWidth: 512, resizeHeight: 512, resizeQuality: 'medium' } : undefined)
      .catch(() => image)
      .then((made) => {
        unpacking--;
        unpacked.set(key, made);
        again();
      });
  };
  const lay = (source: number, half: boolean, now: number): Laid | undefined => {
    const key = `${source}${half ? '-' : ''}`;
    const have = laid.get(key);
    if (have) {
      have.used = now;
      return have;
    }
    const image = imageOf(source, again);
    const ready = image && unpack(key, image, half);
    if (!ready) return;
    if (fresh) {
      waiting = true;
      return;
    }
    fresh = 1;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const one = { texture: texture(gl.LINEAR_MIPMAP_LINEAR), since: now, used: now, bytes: half ? 1.4e6 : 5.6e6 };
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ready);
    if ('close' in ready) ready.close();
    unpacked.delete(key);
    gl.generateMipmap(gl.TEXTURE_2D);
    laid.set(key, one);
    return one;
  };
  const tidy = (now: number) => {
    let total = 0;
    for (const one of laid.values()) total += one.bytes;
    if (total < ROOM) return;
    for (const [key, one] of [...laid].sort((a, b) => a[1].used - b[1].used)) {
      if (total < ROOM * 0.8 || one.used === now) break;
      gl.deleteTexture(one.texture);
      laid.delete(key);
      total -= one.bytes;
    }
  };

  // The stamps, all on one sheet.
  const sheet = texture(gl.LINEAR);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, SHEET, SHEET);
  const brush = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const stamps = new Map<string, [number, number, number, number]>();
  let [sheetX, sheetY, rowHeight] = [0, 0, 0];
  const forget = () => {
    stamps.clear();
    [sheetX, sheetY, rowHeight] = [0, 0, 0];
  };
  const stampOf = ({ key, w, h, needs, paint }: Stamp) => {
    const have = stamps.get(key);
    if (have) return have;
    if (performance.now() > paintUntil) return;
    const image = needs === undefined ? undefined : imageOf(needs, again, 12);
    if (needs !== undefined && !image) return;
    const [pw, ph] = [Math.ceil(w * sharp) + 2, Math.ceil(h * sharp) + 2];
    if (sheetX + pw > SHEET) [sheetX, sheetY, rowHeight] = [0, sheetY + rowHeight, 0];
    if (sheetY + ph > SHEET) {
      if (hurry) return;
      // Full: start again with what is needed now.
      forget();
      full = true;
      return;
    }
    brush.canvas.width = pw;
    brush.canvas.height = ph;
    brush.setTransform(sharp, 0, 0, sharp, pw / 2, ph / 2);
    paint(brush, image);
    gl.bindTexture(gl.TEXTURE_2D, sheet);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, sheetX, sheetY, gl.RGBA, gl.UNSIGNED_BYTE, brush.canvas);
    const spot: [number, number, number, number] = [sheetX, sheetY, pw, ph];
    stamps.set(key, spot);
    sheetX += pw;
    rowHeight = Math.max(rowHeight, ph);
    return spot;
  };
  let paintUntil = 0;
  let [full, hurry] = [false, false];

  type Shown = { thing: Thing; part: number; wanted: boolean };
  let crowd = new Map<string, Shown>();
  let corners = new Float32Array(0);

  let [width, height] = [1, 1];
  let before = 0;

  const board: Board = {
    size(w, h) {
      [width, height] = [w, h];
      canvas.width = Math.round(w * sharp);
      canvas.height = Math.round(h * sharp);
    },
    show(things, next) {
      const now = new Map<string, Shown>();
      // What goes away fades out underneath what stays.
      const stays = new Set(things.map(({ key }) => key));
      for (const [key, one] of crowd) if (!stays.has(key) && one.part > 0) now.set(key, { ...one, wanted: false });
      for (const thing of things) now.set(thing.key, { thing, part: crowd.get(thing.key)?.part ?? 0, wanted: thing.on });
      crowd = now;
      lines = next;
      extra = extra.filter((one) => {
        if (next.some(({ points }) => points === one.points)) return true;
        drop(one.kept);
        return false;
      });
      for (const { points } of next) if (!extra.some((one) => one.points === points)) extra.push({ points, kept: keep(ribbon([points])) });
    },
    place(key, at) {
      const one = crowd.get(key);
      if (one) one.thing = { ...one.thing, ...at };
    },
    draw({ cx, cy, s }) {
      if (gl.isContextLost()) return false;
      const now = performance.now();
      const step = Math.min(50, now - before || 16);
      before = now;
      fresh = 0;
      waiting = false;
      let more = false;
      const [w, h] = [canvas.width, canvas.height];
      const [left, top, right, bottom] = [cx - width / 2 / s, cy - height / 2 / s, cx + width / 2 / s, cy + height / 2 / s];
      const look = (to: NonNullable<typeof picture>) => {
        gl.useProgram(to.program);
        gl.uniform3f(to.at('look'), cx, cy, s * sharp);
        gl.uniform2f(to.at('room'), w / 2, h / 2);
      };
      gl.viewport(0, 0, w, h);
      gl.clearColor(0.102, 0.071, 0.078, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      // The ground.
      look(picture);
      gl.bindVertexArray(square);
      const put = (one: Laid, x: number, y: number, bw: number, bh: number) => {
        const shown = Math.min(1, (now - one.since) / 260 + 0.04);
        if (shown < 1) more = true;
        gl.bindTexture(gl.TEXTURE_2D, one.texture);
        gl.uniform4f(picture.at('box'), x, y, bw, bh);
        gl.uniform1f(picture.at('shown'), shown);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return shown;
      };
      const park = lay(PARK_PICTURE, false, now);
      // Fetched a little before they are needed: just off the screen, and just before you are close enough.
      const near = park && s > TILES_FROM * 0.7 ? TILES.filter(({ x, y }) => x * TILE < right + TILE / 2 && y * TILE < bottom + TILE / 2 && (x + 1.5) * TILE > left && (y + 1.5) * TILE > top) : [];
      const close = s * sharp > 0.36;
      const middle = ({ x, y }: { x: number; y: number }) => Math.hypot((x + 0.5) * TILE - cx, (y + 0.5) * TILE - cy);
      near.sort((a, b) => middle(a) - middle(b));
      if (park) put(park, 0, 0, MAP_WIDTH, MAP_HEIGHT);
      for (const { x, y, source } of near) {
        const sharpest = close ? lay(source, false, now) : laid.get(`${source}`);
        const whole = sharpest && now - sharpest.since > 260;
        const half = whole ? undefined : (laid.get(`${source}-`) ?? (sharpest ? undefined : lay(source, true, now)));
        if (half) half.used = now;
        if (sharpest) sharpest.used = now;
        if (s < TILES_FROM || x * TILE > right || y * TILE > bottom || (x + 1) * TILE < left || (y + 1) * TILE < top) continue;
        if (half) put(half, x * TILE, y * TILE, TILE, TILE);
        if (sharpest) put(sharpest, x * TILE, y * TILE, TILE, TILE);
      }
      if (fresh) tidy(now);
      if (waiting) more = true;

      // The roads. They grow a little as you come closer, without a jump.
      look(road);
      const stroke = ({ shape, count }: Kept, [r, g, b, a]: Ink, thick: number, upTo = 1e9) => {
        gl.bindVertexArray(shape);
        gl.uniform1f(road.at('half_'), (thick * sharp) / 2);
        gl.uniform4f(road.at('ink'), r, g, b, a);
        gl.uniform1f(road.at('upTo'), upTo);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
      };
      const thick = Math.max(0.7, Math.min(2.1, 0.7 + Math.log2(s / 0.03) / 5.6));
      const level = s < 0.05 ? 0 : s < 0.16 ? 1 : 2;
      if (level) {
        gl.uniform2f(road.at('dash'), 4 / s, 9 / s);
        stroke(roadOf('other', level), [...INK.path.slice(0, 3), INK.path[3] * Math.min(1, (s - 0.05) / 0.012)] as Ink, 1.2 * thick);
      }
      gl.uniform2f(road.at('dash'), 0, 0);
      stroke(roadOf('gravel', level), INK.edge, 4.6 * thick);
      stroke(roadOf('tar', level), INK.edge, 5.4 * thick);
      stroke(roadOf('gravel', level), INK.gravel, 2.1 * thick);
      stroke(roadOf('tar', level), INK.tar, 3 * thick);
      for (const { points, color, thick, upTo } of lines) {
        const one = extra.find((each) => each.points === points);
        if (one) stroke(one.kept, color, thick, upTo?.());
      }

      // Everything that stands on it.
      paintUntil = hurry ? Infinity : now + 7;
      full = false;
      if (corners.length < crowd.size * 30) corners = new Float32Array(crowd.size * 30 + 600);
      let n = 0;
      for (const [key, one] of crowd) {
        const { thing } = one;
        const [x, y] = [width / 2 + (thing.x - cx) * s, height / 2 + (thing.y - cy) * s];
        const away = x < -180 || y < -90 || x > width + 90 || y > height + 110;
        const spot = away && !one.part ? undefined : stampOf(thing.stamp);
        if (!spot) {
          if (!one.wanted) crowd.delete(key);
          else if (!away && thing.stamp.needs === undefined) more = true;
          continue;
        }
        const goal = one.wanted ? 1 : 0;
        if (one.part !== goal) {
          one.part = away ? goal : goal ? Math.min(1, one.part + step / 190) : Math.max(0, one.part - step / 130);
          if (one.part !== goal) more = true;
        }
        if (!one.part || away) {
          if (!one.part && !thing.on) crowd.delete(key);
          continue;
        }
        const soft = one.part * (2 - one.part);
        const grow = thing.pops ? 0.4 + 0.6 * soft : 1;
        const alpha = soft * (thing.strong ?? 1);
        const [u, v, pw, ph] = spot;
        // On whole pixels, so letters stay sharp.
        const ax = Math.round((x + thing.dx * grow) * sharp - (pw * grow) / 2);
        const ay = Math.round((y + thing.dy * grow) * sharp - (ph * grow) / 2);
        const [bx, by] = [ax + pw * grow, ay + ph * grow];
        const [u1, v1, u2, v2] = [u / SHEET, v / SHEET, (u + pw) / SHEET, (v + ph) / SHEET];
        corners.set([ax, ay, u1, v1, alpha, bx, ay, u2, v1, alpha, ax, by, u1, v2, alpha, bx, ay, u2, v1, alpha, ax, by, u1, v2, alpha, bx, by, u2, v2, alpha], n);
        n += 30;
      }
      if (full) {
        hurry = true;
        const rest = board.draw({ cx, cy, s });
        hurry = false;
        return rest;
      }
      if (n) {
        gl.useProgram(stamper.program);
        gl.uniform2f(stamper.at('room'), w / 2, h / 2);
        gl.bindVertexArray(stampShape);
        gl.bindBuffer(gl.ARRAY_BUFFER, stampCorners);
        gl.bufferData(gl.ARRAY_BUFFER, corners.subarray(0, n), gl.DYNAMIC_DRAW);
        gl.bindTexture(gl.TEXTURE_2D, sheet);
        gl.drawArrays(gl.TRIANGLES, 0, n / 5);
      }
      gl.bindVertexArray(null);
      return more;
    },
    lost: () => gl.isContextLost(),
    close: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
  return board;
}
