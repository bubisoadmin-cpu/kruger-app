// The web version of identify.ts, for the version of the app that runs inside Claude. There, Claude
// itself looks at the photo. For when there is no connection, a much weaker identifier can be
// downloaded (54 MB, from the folder "identify" next to the page) that runs on the phone itself.
import { alikeOf } from '@/constants/alike';
import { getSpecies, SPECIES } from '@/constants/species';
import { openPicture } from '@/lib/blobs';
import { inClaude } from '@/lib/disk';
import type { Answer, Guess, Loading, Square, Trouble } from '@/lib/identify';

type Known = { id: string; group?: string; name: string; sci: string; tested: boolean; danger?: boolean; neverLog?: boolean; appId?: string };
type Labels = { species: Known[]; limits: Record<'sure' | 'sureBird' | 'likely' | 'other' | 'danger' | 'hint', number> };

const SIZE = 256;
let labels: Labels | undefined;
let worker: Worker | undefined;
let starting: Promise<void> | undefined;
let ready = false;
let onLoading: (loading: Loading) => void = () => {};
let asked = 0;
const waiting = new Map<number, { done: (seen: Seen) => void; failed: (problem: Error) => void }>();

export const canIdentify = () => inClaude();
export const isIdentifierReady = () => ready;

function stop() {
  worker?.terminate();
  worker = undefined;
  starting = undefined;
  ready = false;
  for (const one of waiting.values()) one.failed(new Error('stopped'));
  waiting.clear();
}

export function startIdentifier(tellLoading: (loading: Loading) => void) {
  onLoading = tellLoading;
  starting ??= (async () => {
    const answer = await fetch('identify/labels.json');
    if (!answer.ok) throw new Error('download');
    labels = await answer.json();
    await new Promise<void>((done, failed) => {
      worker = new Worker('identify/worker.js');
      worker.onerror = () => failed(new Error('start'));
      worker.onmessage = ({ data }) => {
        if (data.t === 'load') onLoading({ got: data.got, all: data.all });
        if (data.t === 'ready') {
          ready = true;
          done();
        }
        const one = waiting.get(data.id);
        waiting.delete(data.id);
        if (data.t === 'seen') one?.done({ p: data.p, heat: data.heat });
        if (data.t === 'fail') (one ? one.failed : failed)(new Error(data.why));
      };
      worker.postMessage({ t: 'start' });
    });
  })().catch((problem) => {
    stop();
    throw problem;
  });
  return starting;
}

// The last photo stays open, so looking at it again is quick.
let open: { uri: string; picture: Promise<HTMLImageElement> } | undefined;
function pictureOf(uri: string) {
  if (open?.uri !== uri) open = { uri, picture: openPicture(uri) };
  return open.picture;
}

type Area = { x: number; y: number; w: number; h: number }; // in the photo's own pixels

// The part of the photo inside the person's square, or all of it.
function areaOf(picture: HTMLImageElement, square: Square | undefined): Area {
  const [pw, ph] = [picture.naturalWidth, picture.naturalHeight];
  if (!square) return { x: 0, y: 0, w: pw, h: ph };
  const side = Math.min(square.wide * pw, pw, ph);
  return { x: Math.max(0, Math.min(pw - side, square.x * pw - side / 2)), y: Math.max(0, Math.min(ph - side, square.y * ph - side / 2)), w: side, h: side };
}

// An area as 256 x 256 points, made smaller in steps so small details fade evenly.
function small(picture: HTMLImageElement, area: Area) {
  const sheet = (from: CanvasImageSource, { x, y, w, h }: Area, wide: number, high: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = wide;
    canvas.height = high;
    const pen = canvas.getContext('2d', { willReadFrequently: true })!;
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(from, x, y, w, h, 0, 0, wide, high);
    return canvas;
  };
  let w = Math.max(SIZE, Math.min(2048, Math.round(area.w)));
  let h = Math.max(SIZE, Math.min(2048, Math.round(area.h)));
  let canvas = sheet(picture, area, w, h);
  while (w > SIZE || h > SIZE) {
    const [wide, high] = [Math.max(SIZE, w >> 1), Math.max(SIZE, h >> 1)];
    canvas = sheet(canvas, { x: 0, y: 0, w, h }, wide, high);
    [w, h] = [wide, high];
  }
  return canvas.getContext('2d')!.getImageData(0, 0, SIZE, SIZE).data;
}

type Seen = { p: number[]; heat: number[] };
function ask(px: Uint8ClampedArray) {
  if (!worker || !ready) throw new Error('not ready');
  const id = ++asked;
  return new Promise<Seen>((done, failed) => {
    waiting.set(id, { done, failed });
    worker!.postMessage({ t: 'look', id, px });
  });
}

// `heat` says for 16 x 16 pieces of the area how much each looks like an animal. This gives the
// part around the warmest patch, always inside the area.
const CELLS = 16;
export function spotOf(heat: number[], area: Area): Area {
  const warm = heat.map((value) => 1 / (1 + Math.exp(-value)));
  const within = (value: number) => Math.min(CELLS - 1, Math.max(0, value));
  const at = (y: number, x: number) => warm[within(y) * CELLS + within(x)];
  const even = warm.map((_, i) => {
    const [y, x] = [Math.floor(i / CELLS), i % CELLS];
    return (2 * at(y, x) + at(y, x + 1) + at(y, x - 1) + at(y + 1, x) + at(y - 1, x)) / 6;
  });
  const top = even.indexOf(Math.max(...even));
  const seen = new Set([top]);
  const next = [top];
  let [left, right, high, low] = [CELLS, 0, CELLS, 0];
  while (next.length) {
    const i = next.pop()!;
    const [y, x] = [Math.floor(i / CELLS), i % CELLS];
    [left, right, high, low] = [Math.min(left, x), Math.max(right, x + 1), Math.min(high, y), Math.max(low, y + 1)];
    for (const [v, u] of [[y, x + 1], [y, x - 1], [y + 1, x], [y - 1, x]]) {
      const j = v * CELLS + u;
      if (v < 0 || v >= CELLS || u < 0 || u >= CELLS || seen.has(j) || even[j] < even[top] * 0.45) continue;
      seen.add(j);
      next.push(j);
    }
  }
  const side = Math.max(((right - left) / CELLS) * area.w, ((low - high) / CELLS) * area.h, 0.16 * Math.min(area.w, area.h)) * 1.3;
  const [w, h] = [Math.min(side, area.w), Math.min(side, area.h)];
  const x = area.x + ((left + right) / 2 / CELLS) * area.w - w / 2;
  const y = area.y + ((high + low) / 2 / CELLS) * area.h - h / 2;
  return { x: Math.min(Math.max(x, area.x), area.x + area.w - w), y: Math.min(Math.max(y, area.y), area.y + area.h - h), w, h };
}

// The identifier that works without a connection. It looks twice: at the whole photo (or the part
// the person zoomed in on), then closer at the spot where it saw an animal.
export async function identifyOffline(uri: string, square?: Square): Promise<Answer> {
  const picture = await pictureOf(uri);
  const area = areaOf(picture, square);
  const first = await ask(small(picture, area));
  const spot = spotOf(first.heat, area);
  const share = (spot.w * spot.h) / (area.w * area.h);
  if (share > 0.8) return answerFor(labels!, first.p); // the animal already fills it
  const second = await ask(small(picture, spot));
  // The smaller the animal, the more the closer look counts.
  const weight = 0.5 + 0.4 * Math.min(1, (0.8 - share) / 0.55);
  return answerFor(labels!, first.p.map((chance, i) => (1 - weight) * chance + weight * second.p[i]));
}

// ---- Asking Claude ----

type Sample = {
  json(input: string, options: { images: Blob[]; modelTier?: 'default' | 'complex'; signal?: AbortSignal }): Promise<unknown>;
  limits(): Promise<{ images?: { maxCount: number } }>;
};
const claude = () => (window as { claude?: { use(name: string): Promise<Sample | null> } }).claude;

const trouble = (code: Trouble) => Object.assign(new Error(code), { code });

const jpeg = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((done, failed) => canvas.toBlob((blob) => (blob ? done(blob) : failed(new Error('photo'))), 'image/jpeg', 0.9));

// A part of the photo, given in parts of its width and height, at most 1568 points across. A tiny
// part is made bigger, because Claude sees more in a larger picture.
function part(picture: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const [pw, ph] = [picture.naturalWidth * w, picture.naturalHeight * h];
  const scale = Math.min(1568 / Math.max(pw, ph), Math.max(1, Math.min(4, 1000 / Math.max(pw, ph))));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(pw * scale));
  canvas.height = Math.max(1, Math.round(ph * scale));
  const pen = canvas.getContext('2d')!;
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(picture, picture.naturalWidth * x, picture.naturalHeight * y, pw, ph, 0, 0, canvas.width, canvas.height);
  return jpeg(canvas);
}

const question = (images: string, hints = '') => `You are an expert field guide and birder in the Kruger National Park, South Africa. Someone took a photo there with a phone and asks which wild animal it is.

The images: ${images} They all show the same scene.

Phone photos from a car are often poor: the animal can be far away and tiny, blurred, a dark shape against the sky, half hidden behind grass or branches, seen from behind, or cut off so that only a part of it shows. That is normal. Search the whole picture for it, then work from whatever can be seen:
- Only a patch of coat: the pattern alone often settles it. Broken rings with a darker middle are a leopard, single solid round spots a cheetah, larger solid spots that run into bars at the neck a serval, blurry dark spots on rough sandy fur a spotted hyena, ragged blotches of black, tan and white a wild dog, brown patches with pale lines between them a giraffe, bold stripes with faint brown ones between them a plains zebra, thin white lines down a grey-brown side a kudu.
- Only a part: an ear, tail, horn, hoof, foot, bill or eye. Ask which animals in Kruger have one like it.
- Birds deserve the most care. Go through them one by one: the size next to a branch or the grass, how it sits or flies, the length and shape of the bill, the colour of the bill, face, eye and legs, whether the legs are bare or feathered, the breast (plain, streaked, barred or spotted), the wings from above and below, and the length, shape and bands of the tail. In a poor photo, shape and posture say more than colour, because shade and backlight change colours. Young birds and females can look very different from the male in a book. For a bird of prey, look first at the head and legs, then the breast, then the bands under the wings and tail.
- A few feathers: use their pattern, such as fine white spots on dark for a guineafowl.
- Very close up, nothing shows how big the animal is, so think of small and large species alike, and use grass, twigs or bark next to it as a ruler. Plain fur or plain feathers alone rarely settle it: then keep the chances low and name species that really differ.

Compare it with the species in Kruger that look most like it, and prefer species that live there over ones that don't. If the photo shows a screen, a print, a toy or a zoo, name the animal it shows.${hints}

These are the ids of the animals in the app:
${SPECIES.map((one) => `${one.id} (${one.latin})`).join(', ')}

Reply with only this JSON, with the keys in this order:
{"seen": string, "subject": "animal" | "snake" | "spider" | "scorpion" | "person" | "none", "box": [left, top, width, height] or null, "guesses": [{"id": string or null, "name": string, "latin": string, "chance": number}]}

- seen: first write down what you can really see that helps, in one or two short, plain sentences for a visitor, at most 200 characters. For example: "Broken rings with a darker middle on short golden fur. Only a leopard has those." Don't mention the images or this question.
- subject: "animal" for mammals, birds, other reptiles, frogs and insects, also when only a part or a blurred shape of one shows. "none" only when you have searched everywhere and there is no part of an animal at all.
- box: where the animal is in the first image, as parts of its width and height from 0 to 1. Null when there is none.
- guesses: the most likely species first, at most 3, and only ones that are really possible. When the photo can't settle it, still give your most likely answer first and what else it could be after it. Never list the same species twice. Leave it empty unless the subject is "animal".
- id: copied exactly from the list, or null when the species isn't on it.
- name: the common name used in South Africa. latin: the scientific name.
- chance: from 0 to 1, how sure you are of that species. Together at most 1. Use more than 0.8 only when you can see something that rules out the others: one clear leopard ring is enough, a brown blur in a tree is not. When the photo fits two species equally well, say so with equal chances.`;

// For the second look: how the app's own guide tells the likely ones and their look-alikes apart.
function hintsFor(guesses: Guess[]) {
  const tells = new Map<string, string>();
  for (const guess of guesses) {
    const known = getSpecies(guess.id);
    if (known) tells.set(known.name, known.clue);
  }
  for (const guess of guesses)
    for (const one of alikeOf(guess.key)) {
      const known = getSpecies(one.id);
      const [name, tell] = [known?.name ?? one.name, known?.clue ?? one.tell];
      if (name && tell && !tells.has(name)) tells.set(name, tell);
    }
  if (!tells.size) return '';
  return `\n\nA first quick look wasn't sure and thought of ${guesses.map((one) => one.name).join(', ')}. It may be wrong. How to tell these and their look-alikes apart:\n${[...tells].map(([name, tell]) => `- ${name}: ${tell}`).join('\n')}`;
}

const DANGEROUS = new Set('lion leopard cheetah wild-dog spotted-hyena elephant buffalo hippo chacma-baboon honey-badger nile-crocodile warthog'.split(' '));
const PROTECTED = /ceratotherium|diceros|smutsia|manis|rhino|pangolin/i;
const RESCUE = 'Please don’t share where or when you saw it. That helps keep rhinos and pangolins safe from poachers.';
const byLatin = new Map(SPECIES.map((one) => [one.latin.toLowerCase(), one]));

// What Claude said, checked: only real chances, only ids the app knows.
export function readReply(reply: unknown): Answer {
  const { subject, seen, guesses: said } = (reply ?? {}) as { subject?: string; seen?: unknown; guesses?: Record<string, unknown>[] };
  const why = typeof seen === 'string' && seen.trim() ? seen.trim().slice(0, 260) : undefined;
  if (!subject) throw new Error('No answer');
  if (subject === 'snake') return { kind: 'care', head: 'This looks like a snake', text: GUESS_ONLY, care: 'Treat it as dangerous. Stay well back and don’t touch it.', guesses: [] };
  if (subject === 'spider' || subject === 'scorpion')
    return { kind: 'care', head: `This looks like a ${subject}`, text: GUESS_ONLY, care: 'Treat it as dangerous. Don’t touch it.', guesses: [] };
  if (subject === 'person') return { kind: 'none', head: 'I don’t see a wild animal here', guesses: [] };

  const guesses: Guess[] = [];
  for (const one of Array.isArray(said) ? said : []) {
    const latin = String(one.latin ?? '').slice(0, 60);
    const name = String(one.name ?? '').slice(0, 60);
    const kind = latin.toLowerCase().split(' ').slice(0, 2).join(' '); // without the subspecies
    const known = getSpecies(String(one.id ?? '')) ?? byLatin.get(kind);
    const chance = Math.max(0, Math.min(1, Number(one.chance) || 0));
    const never = PROTECTED.test(`${latin} ${name}`);
    const key = known?.id ?? (kind || name);
    // Never the same animal twice, whatever it is called.
    const same = (guess: Guess) => guess.key === key || guess.name.toLowerCase() === (known?.name ?? name).toLowerCase();
    if (!key || !(known || name) || chance < 0.03 || guesses.some(same)) continue;
    guesses.push({ key, chance, name: known?.name ?? name, latin: known?.latin ?? latin, id: never ? undefined : known?.id, never });
  }
  guesses.sort((a, b) => b.chance - a.chance).splice(3);
  if (!guesses.length) return { kind: 'none', head: 'I don’t see an animal here', text: 'If there is one, zoom in on it and look again.', guesses: [] };

  const likely = guesses.filter(({ chance }, index) => !index || chance >= 0.15);
  const care =
    [likely.some((one) => DANGEROUS.has(one.key) || one.never) && 'Dangerous animal. Keep well back and stay in your car.', likely.some((one) => one.never) && RESCUE]
      .filter(Boolean)
      .join(' ') || undefined;
  const best = guesses[0].chance;
  if (best >= 0.8) return { kind: 'sure', head: 'Quite sure', why, care, guesses };
  if (best >= 0.45) return { kind: 'likely', head: 'Probably', why, care, guesses };
  return { kind: 'unsure', head: 'My best guess', text: 'This photo can’t settle it, so look at the others below too.', why, care, guesses };
}

// Where Claude saw the animal, with some room around it. Nothing when it fills the photo anyway.
export function boxOf(reply: unknown) {
  const box = (reply as { box?: unknown } | null)?.box;
  if (!Array.isArray(box) || box.length !== 4) return undefined;
  const [left, top, wide, high] = box.map(Number);
  if (![left, top, wide, high].every((one) => one >= 0 && one <= 1) || !wide || !high) return undefined;
  const [w, h] = [Math.min(1, Math.max(0.1, wide * 1.5)), Math.min(1, Math.max(0.1, high * 1.5))];
  if (w * h > 0.7) return undefined;
  const inside = (middle: number, size: number) => Math.max(0, Math.min(1 - size, middle - size / 2));
  return { x: inside(left + wide / 2, w), y: inside(top + high / 2, h), w, h };
}

export async function identify(uri: string, square: Square | undefined, { signal, onCloser }: { signal?: AbortSignal; onCloser?: () => void } = {}): Promise<Answer> {
  if (navigator.onLine === false) throw trouble('offline');
  const sample = await claude()?.use('sample').catch(() => null);
  const room = (await sample?.limits().catch(() => undefined))?.images?.maxCount;
  if (!sample || !room) throw trouble('unavailable');
  const picture = await pictureOf(uri);
  const whole = await part(picture, 0, 0, 1, 1);

  let near: Blob;
  if (square) {
    const high = (square.wide * picture.naturalWidth) / picture.naturalHeight;
    const left = Math.max(0, Math.min(1 - square.wide, square.x - square.wide / 2));
    near = await part(picture, left, Math.max(0, Math.min(1 - high, square.y - high / 2)), square.wide, Math.min(1, high));
  } else near = await part(picture, 0.22, 0.22, 0.56, 0.56);
  const second = square ? 'the second is the part the person zoomed in on, so the animal is there.' : 'the second is its middle part, closer up.';

  try {
    const words = room > 1 ? `the first is the whole photo, ${second}` : 'the whole photo.';
    const reply = await sample.json(question(words), { images: room > 1 ? [whole, near] : [whole], signal });
    const first = readReply(reply);
    if (first.kind === 'sure' || first.kind === 'care') return first;
    // In doubt: one more look, by the most capable Claude, much closer at the spot where the animal
    // is. When nobody knows where that is, at the four corners.
    onCloser?.();
    const spot = square ? undefined : boxOf(reply);
    const closer: Blob[] = [];
    if (spot) closer.push(await part(picture, spot.x, spot.y, spot.w, spot.h));
    else if (!square && room > 4) for (const [x, y] of [[0, 0], [0.45, 0], [0, 0.45], [0.45, 0.45]]) closer.push(await part(picture, x, y, 0.55, 0.55));
    const images = [whole, ...(room > 1 ? [near] : []), ...closer].slice(0, room);
    const shown = images.length > 2 ? (spot ? ' The third is the spot where the animal seems to be, enlarged.' : ' The others are its four corners, closer up.') : '';
    return await sample
      .json(question(words + shown, hintsFor(first.guesses)), { images, modelTier: 'complex', signal })
      .then(readReply)
      // Nothing seen the second time, but something the first: that is still the best guess.
      .then((last) => (last.kind === 'none' && first.guesses.length ? first : last))
      .catch((problem) => {
        if ((problem as { code?: string })?.code === 'cancelled') throw problem;
        return first;
      });
  } catch (problem) {
    const code = (problem as { code?: string })?.code;
    if (code === 'rate_limited') throw trouble('busy');
    if (code === 'not_granted') throw trouble('refused');
    if (['sampling_disabled', 'not_declared', 'images_unavailable', 'capability_disabled', 'capability_removed', 'session_expired'].includes(code ?? '')) throw trouble('unavailable');
    throw trouble('failed');
  }
}

const GUESS_ONLY = 'I can’t tell which kind.';

// Turns the chances into what the person is told. After the known animals come five more:
// snake, spider, scorpion, some other animal, and no animal at all.
export function answerFor({ species, limits }: Labels, chances: number[]): Answer {
  const [snake, spider, scorpion, other, none] = chances.slice(species.length);
  const top = species
    .map((one, index) => ({ one, chance: chances[index] }))
    .sort((a, b) => b.chance - a.chance)
    .slice(0, 3)
    .filter(({ chance }, index) => chance >= (index ? 0.05 : 0.02));
  const best = top[0]?.chance ?? 0;
  // Never names the kind of snake, spider or scorpion, and never calls anything safe.
  if (snake >= limits.danger && snake >= spider && snake >= scorpion)
    return { kind: 'care', head: 'This looks like a snake', text: GUESS_ONLY, care: 'Treat it as dangerous. Stay well back and don’t touch it.', guesses: [] };
  if (spider + scorpion >= limits.danger)
    return { kind: 'care', head: scorpion > spider ? 'This looks like a scorpion' : 'This looks like a spider', text: GUESS_ONLY, care: 'Treat it as dangerous. Don’t touch it.', guesses: [] };

  const likelyOne = (test: (one: Known) => boolean | undefined) => top.some(({ one, chance }, index) => test(one) && (index === 0 || chance >= 0.15));
  const care =
    [
      likelyOne((one) => one.danger) && 'Dangerous animal. Keep well back and stay in your car.',
      snake + spider + scorpion >= 0.15 && 'It could also be a snake, spider or scorpion. Stay well back.',
      likelyOne((one) => one.neverLog) && 'Please don’t share where or when you saw it. That helps keep rhinos safe from poachers.',
    ]
      .filter(Boolean)
      .join(' ') || undefined;
  const guesses: Guess[] = top.map(({ one, chance }) => ({ name: getSpecies(one.appId)?.name ?? one.name, latin: one.sci, chance, key: one.appId ?? one.id, id: one.neverLog ? undefined : one.appId, never: one.neverLog }));

  // One that couldn't be tested on any photo is never more than "probably".
  if (best >= (top[0]?.one.group === 'bird' ? limits.sureBird : limits.sure) && top[0].one.tested) return { kind: 'sure', head: 'Quite sure', care, guesses: guesses.slice(0, 1) };
  if (other + none > best && other + none >= limits.other && best < limits.hint)
    return none > other
      ? { kind: 'none', head: 'I don’t see an animal here', text: 'If there is one, zoom in on it.', care, guesses: [] }
      : { kind: 'other', head: 'I don’t know this one', text: 'It may be an animal that isn’t on my list, so I would rather not guess.', care, guesses: [] };
  if (best >= limits.likely) return { kind: 'likely', head: 'Probably', care, guesses };
  return { kind: 'unsure', head: 'I’m not sure', text: guesses.length ? 'This is my best guess. Look at the others below too.' : 'I have no good guess.', care, guesses };
}
