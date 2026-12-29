// Packs the web version of the app so it runs as a page inside Claude.
//   npx expo export --platform web --output-dir dist
//   node scripts/build-claude-preview.mjs dist claude-preview
// Claude shows pages in a locked-down frame with its own web address, so this script:
//  - gives the app a stand-in address bar, which starts on the home screen
//  - points every script and picture at a plain "files" folder next to the page
//  - puts the lettering and icons inside the scripts, since the frame may block font files
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, extname, join, relative } from 'node:path';

const [from = 'dist', to = 'claude-preview'] = process.argv.slice(2);
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );

rmSync(to, { recursive: true, force: true });
mkdirSync(join(to, 'files'), { recursive: true });

const urls = new Map(); // address in the web build -> address in the preview
const scripts = [];
// The example pictures for paint by number, whose colours the app has to read. The frame only
// allows that for pictures inside the scripts.
const examples = readFileSync('src/app/start.tsx', 'utf8').match(/EXAMPLES = \[(.*?)\]/s)[1].match(/[a-z-]+/g);
for (const file of walk(from)) {
  const url = '/' + relative(from, file);
  const name = basename(file);
  if (name.endsWith('.js')) {
    scripts.push(file);
    urls.set(url, 'files/' + name);
  } else if (/Overpass|Ionicons/.test(name) && name.endsWith('.ttf')) {
    urls.set(url, 'data:font/ttf;base64,' + readFileSync(file).toString('base64'));
  } else if (url.includes('/species/') && examples.includes(name.split('.')[0])) {
    urls.set(url, 'data:image/webp;base64,' + readFileSync(file).toString('base64'));
  } else if (/\/assets\/assets\//.test(url)) {
    // lion.<long code>.webp becomes lion.webp, so only new pictures are new files.
    const plain = name.split('.')[0] + extname(name);
    const short = [...urls.values()].includes('files/' + plain) ? `${urls.size}-${plain}` : plain;
    urls.set(url, 'files/' + short);
    copyFileSync(file, join(to, 'files', short));
  }
}

function rewrite(text) {
  for (const [old, next] of urls) text = text.replaceAll(old, next);
  return text.replaceAll('window.location', 'window.__address');
}
for (const file of scripts) {
  writeFileSync(join(to, 'files', basename(file)), rewrite(readFileSync(file, 'utf8')));
}

const addressBar = `<script>
{
  // A stand-in for the address bar and the Back button, kept inside the page.
  const place = new URL('https://app.invalid/');
  const stack = [{ state: null, href: place.href }];
  let at = 0;
  window.__address = {
    get href() { return place.href }, get pathname() { return place.pathname },
    get search() { return place.search }, get hash() { return place.hash },
    get origin() { return place.origin }, get host() { return place.host },
    get hostname() { return place.hostname }, get protocol() { return place.protocol },
    get port() { return place.port }, reload() {}, assign() {}, replace() {},
    toString() { return place.href },
  };
  const go = (step) => {
    if (!step || !stack[at + step]) return;
    at += step;
    place.href = stack[at].href;
    setTimeout(() => dispatchEvent(new PopStateEvent('popstate', { state: stack[at].state })));
  };
  const set = (state, url) => {
    if (url != null) place.href = new URL(url, place.href).href;
    stack[at] = { state, href: place.href };
  };
  const fake = {
    get state() { return stack[at].state }, get length() { return stack.length },
    pushState(state, _, url) { stack.length = ++at; set(state, url) },
    replaceState(state, _, url) { set(state, url) },
    go, back: () => go(-1), forward: () => go(1),
  };
  for (const key of Object.keys(fake)) {
    const { get, value } = Object.getOwnPropertyDescriptor(fake, key);
    Object.defineProperty(history, key, get ? { get, configurable: true } : { value, configurable: true });
  }
}
</script>`;

const about =
  'A working preview of Kruger Sightings, a Kruger National Park wildlife app. Satellite park map with road numbers, sightings log, safari bingo, bird book, drive planner, accounts and settings, photo album, jigsaw and paint by number. Safari app prototype. What you log here is only kept while the page is open.';

const page = readFileSync(join(from, 'index.html'), 'utf8')
  .replace(/<link rel="(preload|icon)"[^>]*>/g, '')
  .replace(/<style[^>]*expo-generated-fonts[^>]*>.*?<\/style>/gs, '')
  .replace(/<title[^>]*>.*?<\/title>/g, '')
  .replace(
    '<head>',
    `<head><title>Kruger Sightings preview</title><meta name="claude:search" content="${about}"><style>html,body{background:#15101c}</style>${addressBar}`,
  );
writeFileSync(join(to, 'index.html'), rewrite(page));
console.log(`Preview ready in ${to}: ${walk(to).length} files`);
