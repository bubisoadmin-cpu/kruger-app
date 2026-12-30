// Turns a photo into an ink drawing: dark lines on white, like a page of a colouring book.
// Lines are drawn where the light changes quickly, so a blurry background stays empty.

export type Ink = { width: number; height: number; ink: Uint8Array }; // 0 is white paper, 255 is black

// Three quick averages in a row are as good as a real blur, and much faster for wide ones.
function blur(from: Float32Array, width: number, height: number, sigma: number) {
  const ideal = Math.sqrt((12 * sigma * sigma) / 3 + 1);
  const small = Math.max(1, Math.floor((ideal - 1) / 2));
  const larger = Math.round((12 * sigma * sigma - 3 * (small * 2 + 1) ** 2 - 12 * (small * 2 + 1) - 9) / (-4 * (small * 2 + 1) - 4));
  let now = from;
  for (let pass = 0; pass < 3; pass++) {
    const reach = pass < larger ? small : small + 1;
    now = slide(slide(now, width, height, reach), height, width, reach);
  }
  return now;
}

// Averages along the rows, and turns the picture on its side for the next time.
function slide(from: Float32Array, width: number, height: number, reach: number) {
  const to = new Float32Array(from.length);
  const share = 1 / (reach * 2 + 1);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let sum = from[row] * reach;
    for (let x = 0; x <= reach; x++) sum += from[row + Math.min(width - 1, x)];
    for (let x = 0; x < width; x++) {
      to[x * height + y] = sum * share;
      sum += from[row + Math.min(width - 1, x + reach + 1)] - from[row + Math.max(0, x - reach)];
    }
  }
  return to;
}

export function inkFrom(rgba: ArrayLike<number>, width: number, height: number, thick = 1, calm = false): Ink {
  const total = width * height;
  const light = new Float32Array(total);
  for (let i = 0; i < total; i++) light[i] = Math.sqrt((rgba[i * 4] * 0.3 + rgba[i * 4 + 1] * 0.59 + rgba[i * 4 + 2] * 0.11) / 255);
  // A line is a place that is darker than what is around it.
  const fine = blur(light, width, height, 1.1 * thick);
  const coarse = blur(light, width, height, 2.6 * thick);
  const wide = blur(light, width, height, 7 * thick);
  const soft = blur(light, width, height, 3.2 * thick);
  const wider = blur(light, width, height, 10 * thick);
  const raw = new Float32Array(total);
  const power = new Float32Array(total);
  const big = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    raw[i] = Math.max(0, coarse[i] - fine[i]) * 1.1 + Math.max(0, wide[i] - fine[i]) * 0.55;
    power[i] = raw[i];
    // The big shapes, like the back of an elephant in front of a bush.
    big[i] = Math.max(0, wider[i] - soft[i]);
  }
  const strongBig = Float32Array.from(big).sort()[Math.floor(total * 0.94)] || 0.01;
  // Even out the strength, so a pale bird and a dark buffalo both get good lines.
  const near = blur(power, width, height, 22 * thick);
  const sorted = Float32Array.from(raw).sort();
  const strong = sorted[Math.floor(total * 0.93)] || 0.01;
  const ink = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const least = Math.max(strong * 0.42, near[i] * 1.5);
    const over = (raw[i] - least) / (strong * 0.42);
    const broad = (big[i] - strongBig) / (strongBig * 0.5);
    ink[i] = Math.round(255 * Math.max(0, Math.min(1, over), raw[i] > least * 0.45 ? Math.min(1, broad) : 0));
  }
  clean(ink, width, height, Math.round(44 * thick * thick), calm ? 60 * thick : 0);
  return { width, height, ink };
}

// Takes away specks that are too small to be a line. With `short`, crowds of short strokes, like
// gravel, grass and fur, become pale. A single short one stays dark: it may be an eye.
function clean(ink: Uint8Array, width: number, height: number, least: number, short = 0) {
  const crowd = short ? new Float32Array(ink.length) : undefined;
  const strokes: Int32Array[] = [];
  const seen = new Uint8Array(ink.length);
  const queue = new Int32Array(ink.length);
  for (let start = 0; start < ink.length; start++) {
    if (seen[start] || ink[start] < 40) continue;
    let [head, tail] = [0, 0];
    let [left, right] = [width, 0];
    queue[tail++] = start;
    seen[start] = 1;
    while (head < tail) {
      const i = queue[head++];
      const x = i % width;
      if (x < left) left = x;
      if (x > right) right = x;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const j = i + dy * width + dx;
          if (x + dx < 0 || x + dx >= width || j < 0 || j >= ink.length || seen[j] || ink[j] < 40) continue;
          seen[j] = 1;
          queue[tail++] = j;
        }
    }
    if (tail < least) for (let k = 0; k < tail; k++) ink[queue[k]] = 0;
    else if (crowd) {
      const tall = Math.floor(Math.max(queue[tail - 1], queue[tail >> 1]) / width) - Math.floor(start / width);
      if (Math.max(right - left, tall) < short) {
        strokes.push(queue.slice(0, tail));
        crowd[queue[tail >> 1]] = 1;
      }
    }
  }
  for (let i = 0; i < ink.length; i++) if (ink[i] < 40) ink[i] = 0;
  if (crowd) {
    const near = blur(crowd, width, height, short * 0.75);
    const most = 0.42 / (short * short);
    for (const stroke of strokes) if (near[stroke[stroke.length >> 1]] > most) for (const i of stroke) ink[i] *= 0.3;
  }
}

// The lines as a see-through picture (PNG), to lay over the colours. Sixteen strengths of black.
export function inkPicture({ width, height, ink }: Ink) {
  const line = 1 + ((width + 1) >> 1);
  const rows = new Uint8Array(line * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) rows[y * line + 1 + (x >> 1)] |= (ink[y * width + x] >> 4) << (x & 1 ? 0 : 4);
  const parts: Uint8Array[] = [Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10)];
  parts.push(chunk('IHDR', [...four(width), ...four(height), 4, 3, 0, 0, 0]));
  parts.push(chunk('PLTE', Array.from({ length: 16 }, () => [30, 20, 22]).flat()));
  parts.push(chunk('tRNS', Array.from({ length: 16 }, (_, i) => i * 17)));
  parts.push(chunk('IDAT', stored(rows)));
  parts.push(chunk('IEND', []));
  let text = '';
  for (const part of parts) for (let i = 0; i < part.length; i += 4096) text += String.fromCharCode(...part.subarray(i, i + 4096));
  return `data:image/png;base64,${btoa(text)}`;
}

const four = (value: number) => [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
let table: Uint32Array | undefined;
function check(data: Uint8Array, from: number) {
  table ??= Uint32Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c;
  });
  let sum = 0xffffffff;
  for (let i = from; i < data.length - 4; i++) sum = table[(sum ^ data[i]) & 255] ^ (sum >>> 8);
  return (sum ^ 0xffffffff) >>> 0;
}
function chunk(name: string, data: ArrayLike<number>) {
  const out = new Uint8Array(data.length + 12);
  out.set(four(data.length));
  for (let i = 0; i < 4; i++) out[4 + i] = name.charCodeAt(i);
  out.set(data, 8);
  out.set(four(check(out, 4)), out.length - 4);
  return out;
}
// The simplest kind of zip: nothing is packed, only wrapped.
function stored(data: Uint8Array) {
  const most = 65535;
  const blocks = Math.ceil(data.length / most);
  const out = new Uint8Array(data.length + blocks * 5 + 6);
  out.set([0x78, 0x01]);
  let at = 2;
  let [a, b] = [1, 0];
  for (let i = 0; i < blocks; i++) {
    const part = data.subarray(i * most, (i + 1) * most);
    out.set([i === blocks - 1 ? 1 : 0, part.length & 255, part.length >> 8, ~part.length & 255, (~part.length >> 8) & 255], at);
    out.set(part, at + 5);
    at += part.length + 5;
    for (let k = 0; k < part.length; k++) {
      a = (a + part[k]) % 65521;
      b = (b + a) % 65521;
    }
  }
  out.set(four(((b << 16) | a) >>> 0), at);
  return out;
}
