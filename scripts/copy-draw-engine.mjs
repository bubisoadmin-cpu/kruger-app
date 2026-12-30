// Runs after "npm install": puts the engine of the colouring book where the web version finds it.
import { copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('public/draw/lib', { recursive: true });
for (const name of ['ort.wasm.min.js', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm'])
  copyFileSync(`node_modules/onnxruntime-web/dist/${name}`, `public/draw/lib/${name}`);
