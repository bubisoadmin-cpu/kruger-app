// The preview inside Claude may hold 512 files at most, so the extra photos of a few animals travel
// in one script there. Their address then says which script, and which photo in it.
export type Source = number | { uri: string };
const addressOf = (source: Source) => (typeof source === 'object' ? source.uri : typeof source === 'string' ? (source as string) : '');
export const isPacked = (source: Source) => addressOf(source).startsWith('pack:');

const packs = () => (window as { __more?: Record<string, string[]> }).__more ?? {};
const files = new Map<string, Promise<void>>();
const open = (name: string) => {
  let file = files.get(name);
  if (!file) {
    file = new Promise((ok, no) => {
      const script = document.createElement('script');
      script.onload = () => ok();
      script.onerror = () => {
        script.remove();
        files.delete(name);
        no(new Error('Photos not loaded'));
      };
      script.src = name;
      document.head.append(script);
    });
    files.set(name, file);
  }
  return file;
};
export async function unpack(source: Source): Promise<Source> {
  const address = addressOf(source);
  if (!address.startsWith('pack:')) return source;
  const [, name, at] = address.split(':');
  await open(name);
  return { uri: `data:image/webp;base64,${packs()[name][Number(at)]}` };
}
