// The web version of drawer.ts. The models run in a worker (public/draw/worker.js), which closes
// again after a minute without work.
import { inClaude } from '@/lib/disk';
import type { Drawer } from '@/lib/drawer';

export const canDraw = () => typeof Worker !== 'undefined';

// Two at a time, on a device that has room for it.
const COUNT = typeof navigator !== 'undefined' && (navigator.hardwareConcurrency ?? 2) >= 4 ? 2 : 1;
type Job = { done: (data: Float32Array) => void; failed: (problem: Error) => void };
type Hand = { worker: Worker; jobs: Map<number, Job> };
let hands: Hand[] = [];
let asked = 0;
let rest: ReturnType<typeof setTimeout> | undefined;

function stop(why = 'stopped') {
  for (const { worker, jobs } of hands) {
    worker.terminate();
    for (const job of jobs.values()) job.failed(new Error(why));
  }
  hands = [];
}

function hire(): Hand {
  const worker = new Worker(inClaude() ? 'draw/worker.js' : '/draw/worker.js');
  const hand: Hand = { worker, jobs: new Map() };
  worker.onerror = () => stop('start');
  worker.onmessage = ({ data: answer }) => {
    const job = hand.jobs.get(answer.id);
    hand.jobs.delete(answer.id);
    if (answer.why) job?.failed(new Error(answer.why));
    else job?.done(answer.data);
    if (hands.every((one) => !one.jobs.size)) rest = setTimeout(stop, 60000);
  };
  hands.push(hand);
  return hand;
}

export const draw: Drawer = (model, data, dims) =>
  new Promise((done, failed) => {
    clearTimeout(rest);
    const free = hands.find((one) => !one.jobs.size);
    const hand = free ?? (hands.length < COUNT ? hire() : hands.reduce((a, b) => (b.jobs.size < a.jobs.size ? b : a)));
    const id = ++asked;
    hand.jobs.set(id, { done, failed });
    hand.worker.postMessage({ id, model, data, dims }, [data.buffer]);
  });
