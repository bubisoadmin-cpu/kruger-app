// The preview inside Claude may hold 512 files at most, so the extra photos of a few animals travel
// in one file there. Their address then says which file, where the photo starts and how long it is.
export type Source = number | { uri: string };
const addressOf = (source: Source) => (typeof source === 'object' ? source.uri : typeof source === 'string' ? (source as string) : '');
export const isPacked = (source: Source) => addressOf(source).startsWith('pack:');

const files = new Map<string, Promise<ArrayBuffer>>();
const open = (name: string) => {
  let file = files.get(name);
  if (!file) {
    file = fetch(name).then((answer) => (answer.ok ? answer.arrayBuffer() : Promise.reject(new Error('Photos not loaded'))));
    files.set(name, file);
    file.catch(() => files.delete(name));
  }
  return file;
};
const ready = new Map<string, { uri: string }>();
export async function unpack(source: Source): Promise<Source> {
  const address = addressOf(source);
  if (!address.startsWith('pack:')) return source;
  const old = ready.get(address);
  if (old) return old;
  const [, name, start, length] = address.split(':');
  const all = await open(name);
  const photo = { uri: URL.createObjectURL(new Blob([new Uint8Array(all, Number(start), Number(length))], { type: 'image/webp' })) };
  ready.set(address, photo);
  return photo;
}
