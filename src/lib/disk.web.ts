// The web version of disk.ts. It uses the browser's own storage. The preview inside Claude also
// gets a private store that belongs to the page, so things last even if the browser forgets them.
import type { Disk } from '@/lib/disk';

type Snapshot = { id: string; data(): Record<string, unknown> | undefined };
type Doc = { set(data: Record<string, unknown>): Promise<void>; delete(): Promise<void> };
type Database = { collection(path: string): { doc(id: string): Doc; get(): Promise<{ docs: Snapshot[] }> } };
type Assets = { upload(blob: Blob): Promise<{ id: string; url: string }>; delete(id: string): Promise<void> };
type Downloads = { save(file: { filename: string; data: Blob }): Promise<unknown> };
type Host = { use(name: string): Promise<unknown> };

const host = () => (typeof window === 'undefined' ? undefined : (window as { claude?: Host }).claude);
const reach = <T>(name: string) =>
  (host()?.use(name) ?? Promise.resolve(null)).then((found) => found as T | null).catch(() => null);
export const inClaude = () => Boolean(host()?.use);
export const claudeAssets = () => reach<Assets>('assets');
export const claudeDownloads = () => reach<Downloads>('downloads');

const kept = new Map<string, string>(); // everything, for as long as the page is open
let times: Record<string, number> = {}; // when each thing was last saved, so the newest copy wins
let cloud: { collection: ReturnType<Database['collection']>; parts: Map<string, string[]> } | undefined;
let local = false;

function tryLocal(action: () => void) {
  if (!local) return;
  try {
    action();
  } catch {
    // Full: the other copy still has it.
  }
}

const CHUNK = 80000; // the page's store takes at most 256 KB at a time
const idOf = (key: string) => key.replace('/', '~');

// One write at a time for each thing, and only the latest version of it.
const waiting = new Set<string>();
const busy = new Set<string>();
async function upload(key: string) {
  if (!cloud || busy.has(key)) return;
  busy.add(key);
  while (waiting.delete(key)) {
    const { collection, parts } = cloud;
    const at = times[key];
    const text = kept.get(key);
    const old = parts.get(key) ?? [];
    try {
      if (text === undefined) await collection.doc(idOf(key)).set({ key, at, gone: true });
      else if (text.length <= CHUNK) await collection.doc(idOf(key)).set({ key, at, text });
      else {
        const ids: string[] = [];
        for (let i = 0; i < text.length; i += CHUNK) {
          const id = `${idOf(key)}~${at}~${ids.length}`;
          await collection.doc(id).set({ part: text.slice(i, i + CHUNK) });
          ids.push(id);
        }
        await collection.doc(idOf(key)).set({ key, at, ids });
        parts.set(key, ids);
      }
      if (text === undefined || text.length <= CHUNK) parts.delete(key);
      for (const id of old) await collection.doc(id).delete();
    } catch {
      // No connection or no room. The browser's copy stays, and the next change tries again.
    }
  }
  busy.delete(key);
}

const timers = new Map<string, ReturnType<typeof setTimeout>>();
function changed(key: string, text: string | undefined) {
  if (text === undefined) kept.delete(key);
  else kept.set(key, text);
  times[key] = Date.now();
  tryLocal(() => {
    if (text === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, text);
    localStorage.setItem('~times', JSON.stringify(times));
  });
  if (!cloud) return;
  waiting.add(key);
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => upload(key), 500));
}

async function openCloud() {
  const [database, user] = await Promise.all([reach<Database>('db'), reach<{ id(): Promise<string | null> }>('user')]);
  const id = await user?.id();
  if (!database || !id) return undefined;
  const collection = database.collection(`data/users/${id}`);
  const { docs } = await collection.get();
  return { collection, docs };
}

function readCloud(found: NonNullable<Awaited<ReturnType<typeof openCloud>>>) {
  const bodies = new Map(found.docs.map((doc) => [doc.id, doc.data() ?? {}]));
  const parts = new Map<string, string[]>();
  const newer: string[] = Object.keys(times);
  for (const body of bodies.values()) {
    const { key, at, text, ids, gone } = body as { key?: string; at: number; text?: string; ids?: string[]; gone?: boolean };
    if (!key) continue;
    if (ids) parts.set(key, ids);
    if (at <= (times[key] ?? 0)) {
      if (at === times[key]) newer.splice(newer.indexOf(key), 1);
      continue;
    }
    const whole = ids ? ids.map((id) => bodies.get(id)?.part as string | undefined) : [text];
    if (!gone && whole.some((part) => part === undefined)) continue; // half saved: keep what we have
    times[key] = at;
    if (gone) kept.delete(key);
    else kept.set(key, whole.join(''));
    if (newer.includes(key)) newer.splice(newer.indexOf(key), 1);
    tryLocal(() => (gone ? localStorage.removeItem(key) : localStorage.setItem(key, whole.join(''))));
  }
  tryLocal(() => localStorage.setItem('~times', JSON.stringify(times)));
  cloud = { collection: found.collection, parts };
  for (const key of newer) {
    waiting.add(key);
    upload(key);
  }
}

const late: (() => void)[] = [];
export const onLateCopy = (listener: () => void) => {
  late.push(listener);
};

export const diskReady: Promise<void> = (async () => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('~test', '1');
    localStorage.removeItem('~test');
    local = true;
    times = JSON.parse(localStorage.getItem('~times') ?? '{}');
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)!;
      if (key !== '~times') kept.set(key, localStorage.getItem(key)!);
    }
  } catch {
    // This page may not use the browser's storage.
  }
  if (!inClaude()) return;
  // Been here before in this browser? Then start with what it remembers, and don't wait long.
  let started = false;
  const opening = openCloud()
    .catch(() => undefined)
    .then((found) => {
      if (!found) return;
      readCloud(found);
      if (started) late.forEach((listener) => listener());
    });
  await Promise.race([opening, new Promise((resolve) => setTimeout(resolve, kept.size ? 1200 : 10000))]);
  started = true;
})();

// Closing the page: send what is still waiting.
if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) for (const key of [...waiting]) upload(key);
  });


export const disk: Disk = {
  getItem: async (key) => {
    await diskReady;
    return kept.get(key) ?? null;
  },
  setItem: async (key, text) => {
    await diskReady;
    changed(key, text);
  },
  removeItem: async (key) => {
    await diskReady;
    changed(key, undefined);
  },
};
