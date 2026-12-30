// Finds the animal in a photo and the edges in it, away from the page so that stays smooth. Used for
// the colouring book. Nothing leaves the device.
// In:  {id, model: 'animal' | 'edges', data: Float32Array, dims}
// Out: {id, data: Float32Array} or {id, why}
// The engine is ONNX Runtime Web. The preview already has it for the animal identifier.
let engine;
const open = {};
function start() {
  for (const folder of ['lib/', '../identify/lib/']) {
    try {
      importScripts(folder + 'ort.wasm.min.js');
      ort.env.logLevel = 'error';
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = new URL(folder, location.href).href;
      return ort;
    } catch {
      // Not in this folder.
    }
  }
  throw new Error('no engine');
}
async function model(name) {
  engine ??= start();
  const answer = await fetch(name + '.onnx', { cache: 'force-cache' });
  if (!answer.ok) throw new Error('download');
  return engine.InferenceSession.create(new Uint8Array(await answer.arrayBuffer()), { executionProviders: ['wasm'] });
}
let queue = Promise.resolve();
onmessage = ({ data: { id, model: name, data, dims } }) => {
  queue = queue.then(async () => {
    try {
      open[name] ??= model(name);
      const session = await open[name];
      const result = await session.run({ image: new engine.Tensor('float32', data, dims) });
      const out = result[session.outputNames[0]];
      postMessage({ id, data: new Float32Array(out.data) });
      out.dispose?.();
    } catch (problem) {
      delete open[name];
      postMessage({ id, why: String(problem?.message ?? problem) });
    }
  });
};
