// The web version of identify.ts. The identifier's files sit in a folder called "identify" next
// to the page. They are only there in the version that runs inside Claude. The photo is looked at
// on the phone itself and is never sent anywhere.
import { readPicture } from '@/lib/blobs';
import { inClaude } from '@/lib/disk';
import type { Answer, Guess, Loading, Square } from '@/lib/identify';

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

// The last photo stays open, so moving it a little gives a new answer quickly.
let open: { uri: string; picture: Promise<ImageBitmap> } | undefined;
function pictureOf(uri: string) {
  if (open?.uri !== uri) {
    open?.picture.then((old) => old.close()).catch(() => {});
    open = { uri, picture: readPicture(uri) };
  }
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

export async function identify(uri: string, { x, y, wide }: Square): Promise<Answer> {
  const picture = await pictureOf(uri);
  const side = Math.min(wide * picture.width, picture.width, picture.height);
  const left = Math.max(0, Math.min(picture.width - side, x * picture.width - side / 2));
  const top = Math.max(0, Math.min(picture.height - side, y * picture.height - side / 2));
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
