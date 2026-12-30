// The web version of photo-files.ts: photos are kept in the browser's own database.
import { Asset } from 'expo-asset';
import { useEffect, useState } from 'react';

import { SAMPLE_PHOTOS } from '@/constants/samples';
import { readBlob } from '@/lib/blobs';
import { claudeAssets, disk, inClaude } from '@/lib/disk.web';
import { shrink } from '@/lib/shrink';
import { newId } from '@/lib/store';

const memory = new Map<string, string>(); // photo name -> address the page can show
const blobs = new Map<string, Blob>();

let opening: Promise<IDBDatabase | null> | undefined;
function database() {
  opening ??= new Promise((resolve) => {
    try {
      const request = indexedDB.open('kruger-photos', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('photos');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null); // blocked: photos last until the page is closed
    }
  });
  return opening;
}

async function table(mode: IDBTransactionMode) {
  return (await database())?.transaction('photos', mode).objectStore('photos');
}

// Inside Claude, a second copy goes to the page's own store: photo name -> its id there.
let copies: Promise<Record<string, string>> | undefined;
const allCopies = () => (copies ??= disk.getItem('~photos').then((text) => JSON.parse(text ?? '{}')));
let queue: Promise<unknown> = Promise.resolve();
function changeCopies(change: (list: Record<string, string>) => Promise<void>) {
  if (!inClaude()) return;
  queue = queue
    .then(async () => {
      const list = await allCopies();
      await change(list);
      await disk.setItem('~photos', JSON.stringify(list));
    })
    .catch(() => {});
}

async function load(name: string) {
  if (blobs.has(name)) return blobs.get(name);
  const photos = await table('readonly');
  if (!photos) return undefined;
  return new Promise<Blob | undefined>((resolve) => {
    const request = photos.get(name);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(undefined);
  });
}

export async function keepPhoto(uri: string) {
  const small = await shrink(uri);
  const blob = await readBlob(small.uri);
  const name = `${newId()}.jpg`;
  blobs.set(name, blob);
  memory.set(name, URL.createObjectURL(blob));
  (await table('readwrite'))?.put(blob, name);
  changeCopies(async (list) => {
    const stored = await (await claudeAssets())?.upload(blob);
    if (stored) list[name] = stored.id;
  });
  return { name, width: small.width, height: small.height };
}

// The photos of the sample trips come with the app.
const sampleUri = (name: string) => Asset.fromModule(SAMPLE_PHOTOS[name].source).uri;

export async function photoUri(name: string) {
  if (SAMPLE_PHOTOS[name]) return sampleUri(name);
  if (!memory.has(name)) {
    const blob = await load(name);
    const copy = blob || !inClaude() ? undefined : (await allCopies())[name];
    if (blob) memory.set(name, URL.createObjectURL(blob));
    else if (copy) memory.set(name, `/_blob/${copy}`);
  }
  return memory.get(name) ?? '';
}

export function usePhotoUri(name: string | undefined) {
  const [uri, setUri] = useState<string>();
  useEffect(() => {
    let current = true;
    if (name && !SAMPLE_PHOTOS[name]) photoUri(name).then((found) => current && setUri(found));
    return () => {
      current = false;
    };
  }, [name]);
  if (name && SAMPLE_PHOTOS[name]) return sampleUri(name);
  return name ? (memory.get(name) ?? uri) : undefined;
}

export async function base64Of(uri: string) {
  const blob = await readBlob(uri);
  return new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.readAsDataURL(blob);
  });
}

export async function dropPhoto(name: string) {
  if (SAMPLE_PHOTOS[name]) return;
  const uri = memory.get(name);
  if (uri) URL.revokeObjectURL(uri);
  memory.delete(name);
  blobs.delete(name);
  (await table('readwrite'))?.delete(name);
  changeCopies(async (list) => {
    if (list[name]) await (await claudeAssets())?.delete(list[name]);
    delete list[name];
  });
}
