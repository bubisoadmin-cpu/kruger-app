// The web version of photo-files.ts: photos are kept in the browser's own database.
import { useEffect, useState } from 'react';

import { readBlob } from '@/lib/blobs';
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
  return { name, width: small.width, height: small.height };
}

export async function photoUri(name: string) {
  if (!memory.has(name)) {
    const blob = await load(name);
    if (blob) memory.set(name, URL.createObjectURL(blob));
  }
  return memory.get(name) ?? '';
}

export function usePhotoUri(name: string | undefined) {
  const [uri, setUri] = useState<string>();
  useEffect(() => {
    let current = true;
    if (name) photoUri(name).then((found) => current && setUri(found));
    return () => {
      current = false;
    };
  }, [name]);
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
  const uri = memory.get(name);
  if (uri) URL.revokeObjectURL(uri);
  memory.delete(name);
  blobs.delete(name);
  (await table('readwrite'))?.delete(name);
}
