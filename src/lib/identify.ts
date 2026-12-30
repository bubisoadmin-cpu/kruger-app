// The animal identifier: looks at a photo and says what it might be. In the version of the app that
// runs inside Claude, Claude looks at the photo (identify.web.ts). In the app itself an identifier
// that comes with the app does it on the phone, with no connection. Its two files are private and
// not in this project: see "The animal identifier" in README.md. Without them it is switched off.
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
// eslint-disable-next-line import/no-unresolved -- found by metro.config.js
import labelsFile from 'identifier-labels';
// eslint-disable-next-line import/no-unresolved -- found by metro.config.js
import modelFile from 'identifier-model';
import jpeg from 'jpeg-js';
import { NativeModules } from 'react-native';
import type { InferenceSession } from 'onnxruntime-react-native';

import { answerFor, areaOf, twoLooks, type Area, type Labels, type Look } from '@/lib/identify-look';

export type Guess = { name: string; latin: string; chance: number; key: string; id?: string; never?: boolean }; // `id` is the animal's id in this app
export type Answer = {
  kind: 'sure' | 'likely' | 'unsure' | 'care' | 'none' | 'other';
  head: string;
  text?: string;
  why?: string; // what it saw that tells this animal apart
  care?: string; // a warning, always shown when there is one
  guesses: Guess[];
};
// The square of the photo to look at: its middle and its width, as parts of the photo's width and height.
export type Square = { x: number; y: number; wide: number };
export type Loading = { got: number; all: number };
// Why Claude couldn't look at the photo.
export type Trouble = 'offline' | 'unavailable' | 'refused' | 'busy' | 'failed';

const labels = labelsFile as unknown as Labels;
const SIZE = 256;

// Expo Go doesn't have the engine, only the app's own build does.
export const canIdentify = () => typeof modelFile === 'number' && Boolean(labels.species) && Boolean(NativeModules.Onnxruntime);
export const onPhone = true;
export const isIdentifierReady = canIdentify;

let opening: Promise<InferenceSession> | undefined;
function open() {
  opening ??= (async () => {
    // Loaded here and not at the top, because without the engine this line fails.
    const { InferenceSession } = await import('onnxruntime-react-native');
    const [model] = await Asset.loadAsync(modelFile as number);
    return InferenceSession.create(model.localUri!, { executionProviders: ['cpu'] });
  })().catch((problem) => {
    opening = undefined;
    throw problem;
  });
  return opening;
}

// Opens it early, so the first photo doesn't wait for it.
export async function startIdentifier(_onLoading?: (loading: Loading) => void): Promise<void> {
  await open();
}

// A part of the photo as 256 x 256 points: red, then green, then blue, each from -1 to 1.
async function points(uri: string, area: Area) {
  const work = ImageManipulator.manipulate(uri);
  let [w, h] = [Math.max(1, Math.floor(area.w)), Math.max(1, Math.floor(area.h))];
  work.crop({ originX: Math.floor(area.x), originY: Math.floor(area.y), width: w, height: h });
  // Smaller in halves: one big step leaves jagged edges on some phones.
  while (w >> 1 > SIZE || h >> 1 > SIZE) {
    [w, h] = [Math.max(SIZE, w >> 1), Math.max(SIZE, h >> 1)];
    work.resize({ width: w, height: h });
  }
  work.resize({ width: SIZE, height: SIZE });
  const small = await work.renderAsync();
  const saved = await small.saveAsync({ format: SaveFormat.JPEG, compress: 1 });
  small.release();
  work.release();
  const file = new File(saved.uri);
  const { data } = jpeg.decode(await file.bytes(), { useTArray: true, formatAsRGBA: true });
  file.delete(); // the small copy isn't kept
  const all = SIZE * SIZE;
  const out = new Float32Array(3 * all);
  for (let i = 0; i < all; i++) for (let c = 0; c < 3; c++) out[c * all + i] = data[i * 4 + c] / 127.5 - 1;
  return out;
}

export async function identify(uri: string, square?: Square, { signal }: { signal?: AbortSignal; onCloser?: () => void } = {}): Promise<Answer> {
  const engine = await open();
  const { Tensor } = await import('onnxruntime-react-native');
  const work = ImageManipulator.manipulate(uri);
  const photo = await work.renderAsync(); // the right way up
  const area = areaOf(photo.width, photo.height, square);
  photo.release();
  work.release();
  const look = async (part: Area): Promise<Look> => {
    if (signal?.aborted) throw new Error('stopped');
    const seen = await engine.run({ image: new Tensor('float32', await points(uri, part), [1, 3, SIZE, SIZE]) });
    return { p: Array.from(seen.prob.data as Float32Array), heat: Array.from(seen.heat.data as Float32Array) };
  };
  return answerFor(labels, await twoLooks(area, look));
}

export const identifyOffline = (uri: string, square?: Square) => identify(uri, square);
