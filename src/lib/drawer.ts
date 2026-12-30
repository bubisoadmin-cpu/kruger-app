// Runs the two small models behind the colouring book on the phone: "animal" finds the animal in a
// photo, "edges" finds the edges. drawer.web.ts is the version for web pages.
import { Asset } from 'expo-asset';
import { NativeModules } from 'react-native';
import type { InferenceSession } from 'onnxruntime-react-native';

export type Model = 'animal' | 'edges';
export type Drawer = (model: Model, data: Float32Array, dims: number[]) => Promise<Float32Array>;

/* eslint-disable @typescript-eslint/no-require-imports -- files, not code */
const FILES: Record<Model, () => number> = {
  animal: () => require('../../public/draw/animal.onnx'),
  edges: () => require('../../public/draw/edges.onnx'),
};
/* eslint-enable @typescript-eslint/no-require-imports */

// Expo Go doesn't have the engine, only the app's own build does.
export const canDraw = () => Boolean(NativeModules.Onnxruntime);

const opening: Partial<Record<Model, Promise<InferenceSession>>> = {};
async function open(model: Model) {
  // Loaded here and not at the top, because without the engine this line fails.
  const { InferenceSession } = await import('onnxruntime-react-native');
  const [file] = await Asset.loadAsync(FILES[model]());
  return InferenceSession.create(file.localUri!, { executionProviders: ['cpu'] });
}

export const draw: Drawer = async (model, data, dims) => {
  opening[model] ??= open(model).catch((problem) => {
    delete opening[model];
    throw problem;
  });
  const session = await opening[model];
  const { Tensor } = await import('onnxruntime-react-native');
  const result = await session.run({ image: new Tensor('float32', data, dims) });
  return result[session.outputNames[0]].data as Float32Array;
};
