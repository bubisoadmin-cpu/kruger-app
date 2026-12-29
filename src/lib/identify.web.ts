// The web version of identify.ts, for the version of the app that runs inside Claude. There, Claude
// itself looks at the photo. For when there is no connection, a much weaker identifier can be
// downloaded (87 MB, from the folder "identify" next to the page) that runs on the phone itself.
import { getSpecies, SPECIES } from '@/constants/species';
import { readBlob } from '@/lib/blobs';
import { inClaude } from '@/lib/disk';
import type { Answer, Guess, Loading, Square, Trouble } from '@/lib/identify';

type Known = { id: string; name: string; sci: string; tested: boolean; danger?: boolean; neverLog?: boolean; appId?: string };
type Labels = { species: Known[]; limits: Record<'sure' | 'likely' | 'other' | 'danger' | 'hint', number> };

const SIZE = 256;
let labels: Labels | undefined;
let worker: Worker | undefined;
let starting: Promise<void> | undefined;
let ready = false;
let onLoading: (loading: Loading) => void = () => {};
let asked = 0;
const waiting = new Map<number, { done: (chances: number[]) => void; failed: (problem: Error) => void }>();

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
        if (data.t === 'seen') one?.done(data.p);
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

// The last photo stays open, so looking at it again is quick. It goes through an <img>, which is
// the surest way to get phone photos the right way up.
let open: { uri: string; picture: Promise<HTMLImageElement> } | undefined;
async function openPicture(uri: string) {
  const image = new Image();
  try {
    image.src = uri;
    await image.decode();
    paint(image, [0, 0, 8], 8).getContext('2d')!.getImageData(0, 0, 1, 1); // may we read its colours?
    return image;
  } catch {
    // Some pages may only read pictures that are written out in full.
    const blob = await readBlob(uri);
    image.src = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    await image.decode();
    return image;
  }
}
function pictureOf(uri: string) {
  if (open?.uri !== uri) open = { uri, picture: openPicture(uri) };
  return open.picture;
}

function paint(from: CanvasImageSource, [x, y, side]: [number, number, number], size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(from, x, y, side, side, 0, 0, size, size);
  return canvas;
}

// The identifier that works without a connection. It knows fewer animals and is wrong more often.
export async function identifyOffline(uri: string, { x, y, wide }: Square): Promise<Answer> {
  const picture = await pictureOf(uri);
  const side = Math.min(wide * picture.naturalWidth, picture.naturalWidth, picture.naturalHeight);
  const left = Math.max(0, Math.min(picture.naturalWidth - side, x * picture.naturalWidth - side / 2));
  const top = Math.max(0, Math.min(picture.naturalHeight - side, y * picture.naturalHeight - side / 2));
  // Made smaller in steps, so small details fade evenly.
  let size = Math.max(SIZE, Math.round(Math.min(side, 2048)));
  let canvas = paint(picture, [left, top, side], size);
  while (size > SIZE) {
    const next = Math.max(SIZE, size >> 1);
    canvas = paint(canvas, [0, 0, size], next);
    size = next;
  }
  const px = canvas.getContext('2d')!.getImageData(0, 0, SIZE, SIZE).data;
  if (!worker || !ready) throw new Error('not ready');
  const id = ++asked;
  const chances = await new Promise<number[]>((done, failed) => {
    waiting.set(id, { done, failed });
    worker!.postMessage({ t: 'look', id, px });
  });
  return answerFor(labels!, chances);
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

// A part of the photo, given in parts of its width and height, at most 1568 points across.
function part(picture: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const [pw, ph] = [picture.naturalWidth * w, picture.naturalHeight * h];
  const scale = Math.min(1, 1568 / Math.max(pw, ph));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(pw * scale));
  canvas.height = Math.max(1, Math.round(ph * scale));
  const pen = canvas.getContext('2d')!;
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(picture, picture.naturalWidth * x, picture.naturalHeight * y, pw, ph, 0, 0, canvas.width, canvas.height);
  return jpeg(canvas);
}

const question = (images: string) => `You are an expert field guide in the Kruger National Park, South Africa. Someone took a photo there with a phone and asks which wild animal it is.

The images: ${images} They all show the same scene. The animal can be far away, half hidden behind grass or branches, badly lit, blurred or seen from behind, so search the whole picture before you decide there is none.

Work it out from what you can really see: shape, size next to its surroundings, coat or feather pattern, head, ears, horns, bill, legs, tail. Compare it with the species in Kruger that look most like it, and prefer species that live there over ones that don't. If the photo shows a screen, a print, a toy or a zoo, name the animal it shows.

These are the ids of the animals in the app:
${SPECIES.map((one) => `${one.id} (${one.latin})`).join(', ')}

Reply with only this JSON:
{"subject": "animal" | "snake" | "spider" | "scorpion" | "person" | "none", "guesses": [{"id": string or null, "name": string, "latin": string, "chance": number}]}

- subject: "animal" for mammals, birds, other reptiles, frogs and insects. "none" when there is no animal at all.
- guesses: the most likely species first, at most 3, and only ones that are really possible. Leave it empty unless the subject is "animal".
- id: copied exactly from the list, or null when the species isn't on it.
- name: the common name used in South Africa. latin: the scientific name.
- chance: from 0 to 1, how sure you are of that species. Together at most 1. Use more than 0.8 only when you can see features that rule out the others. When the photo fits two species equally well, say so with equal chances.`;

const DANGEROUS = new Set('lion leopard cheetah wild-dog spotted-hyena elephant buffalo hippo chacma-baboon honey-badger nile-crocodile warthog'.split(' '));
const PROTECTED = /ceratotherium|diceros|smutsia|manis|rhino|pangolin/i;
const RESCUE = 'Please don’t share where or when you saw it. That helps keep rhinos and pangolins safe from poachers.';
const byLatin = new Map(SPECIES.map((one) => [one.latin.toLowerCase(), one]));

// What Claude said, checked: only real chances, only ids the app knows.
export function readReply(reply: unknown): Answer {
  const { subject, guesses: said } = (reply ?? {}) as { subject?: string; guesses?: Record<string, unknown>[] };
  if (!subject) throw new Error('No answer');
  if (subject === 'snake') return { kind: 'care', head: 'This looks like a snake', text: GUESS_ONLY, care: 'Treat it as dangerous. Stay well back and don’t touch it.', guesses: [] };
  if (subject === 'spider' || subject === 'scorpion')
    return { kind: 'care', head: `This looks like a ${subject}`, text: GUESS_ONLY, care: 'Treat it as dangerous. Don’t touch it.', guesses: [] };
  if (subject === 'person') return { kind: 'none', head: 'I don’t see a wild animal here', guesses: [] };

  const guesses: Guess[] = [];
  for (const one of Array.isArray(said) ? said : []) {
    const latin = String(one.latin ?? '').slice(0, 60);
    const name = String(one.name ?? '').slice(0, 60);
    const known = getSpecies(String(one.id ?? '')) ?? byLatin.get(latin.toLowerCase());
    const chance = Math.max(0, Math.min(1, Number(one.chance) || 0));
    const never = PROTECTED.test(`${latin} ${name}`);
    const key = known?.id ?? (latin || name);
    if (!key || chance < 0.03 || guesses.some((guess) => guess.key === key)) continue;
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
  if (best >= 0.8) return { kind: 'sure', head: 'Quite sure', care, guesses };
  if (best >= 0.45) return { kind: 'likely', head: 'Probably', care, guesses };
  return { kind: 'unsure', head: 'I’m not sure', text: 'It could be one of these.', care, guesses };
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
    const first = readReply(
      await sample.json(question(room > 1 ? `the first is the whole photo, ${second}` : 'the whole photo.'), { images: room > 1 ? [whole, near] : [whole], signal }),
    );
    if (first.kind === 'sure' || first.kind === 'care') return first;
    // In doubt: one more look, by the most capable Claude, at the photo in four larger pieces too.
    onCloser?.();
    const corners = room > 4 ? await Promise.all([part(picture, 0, 0, 0.55, 0.55), part(picture, 0.45, 0, 0.55, 0.55), part(picture, 0, 0.45, 0.55, 0.55), part(picture, 0.45, 0.45, 0.55, 0.55)]) : [];
    const images = [whole, ...(room > 1 ? [near] : []), ...corners].slice(0, room);
    const words = [room > 1 ? `the first is the whole photo, ${second}` : 'the whole photo.', images.length > 2 ? 'The others are its four corners, closer up.' : ''].join(' ');
    return await sample.json(question(words), { images, modelTier: 'complex', signal }).then(readReply).catch((problem) => {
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
  const guesses: Guess[] = top.map(({ one, chance }) => ({ name: one.name, latin: one.sci, chance, key: one.appId ?? one.id, id: one.neverLog ? undefined : one.appId, never: one.neverLog }));

  // One that couldn't be tested on any photo is never more than "probably".
  if (best >= limits.sure && top[0].one.tested) return { kind: 'sure', head: 'Quite sure', care, guesses: guesses.slice(0, 1) };
  if (other + none > best && other + none >= limits.other && best < limits.hint)
    return none > other
      ? { kind: 'none', head: 'I don’t see an animal here', text: 'If there is one, zoom in on it.', care, guesses: [] }
      : { kind: 'other', head: 'I don’t know this one', text: 'It may be an animal that isn’t on my list, so I would rather not guess.', care, guesses: [] };
  if (best >= limits.likely) return { kind: 'likely', head: 'Probably', care, guesses };
  return { kind: 'unsure', head: 'I’m not sure', text: guesses.length ? 'It could be one of these.' : 'I have no good guess.', care, guesses };
}
