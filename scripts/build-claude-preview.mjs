// Packs the web version of the app so it runs as a page inside Claude.
//   npx expo export --platform web --output-dir dist
//   node scripts/build-claude-preview.mjs dist claude-preview
// Claude shows pages in a locked-down frame with its own web address, so this script:
//  - gives the app a stand-in address bar, which starts on the home screen
//  - points every script and picture at a plain "files" folder next to the page
//  - puts the lettering and icons inside the scripts, since the frame may block font files
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, extname, join, relative } from 'node:path';

const [from = 'dist', to = 'claude-preview'] = process.argv.slice(2);
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );

rmSync(to, { recursive: true, force: true });
mkdirSync(join(to, 'files'), { recursive: true });

// Only the letters and icons the app uses, which makes the page open much faster. Needs fonttools
// (pip install fonttools brotli). Without it the whole font goes in, which also works.
const code = walk('src').filter((file) => /\.tsx?$/.test(file)).map((file) => readFileSync(file, 'utf8')).join('\n');
const glyphs = JSON.parse(readFileSync('node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json', 'utf8'));
const words = new Set(code.match(/[a-z][a-z0-9-]*/g));
const icons = Object.keys(glyphs).filter((name) => words.has(name)).map((name) => glyphs[name].toString(16));
function lettering(file, name) {
  const small = join(to, 'font.woff2');
  try {
    execFileSync('pyftsubset', [file, `--unicodes=${name.includes('Ionicons') ? icons.join() : 'U+0000-017F,U+2000-206F,U+20A0-20BF,U+2100-2122,U+2190-2193,U+2212,U+2248,U+00D7'}`, `--layout-features=${name.includes('Overpass') ? 'kern,liga,mark,mkmk,ccmp,locl,calt,tnum' : '*'}`, '--no-hinting', '--flavor=woff2', `--output-file=${small}`]);
    const text = 'data:font/woff2;base64,' + readFileSync(small).toString('base64');
    rmSync(small);
    return text;
  } catch {
    console.log(`Whole font used: ${name}`);
    return 'data:font/ttf;base64,' + readFileSync(file).toString('base64');
  }
}

const urls = new Map(); // address in the web build -> address in the preview
const scripts = [];
// A page may hold 512 files at most, so the drawings of the colouring books travel fourteen to a script.
const drawn = readdirSync('assets/drawings').filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -5));
const drawings = [];
// The same goes for the extra photos of the animals. See src/lib/unpack.web.ts for how they come out.
const extra = [];
// The example pictures for paint by number, whose colours the app has to read. The frame only
// allows that for pictures inside a script, so they get one of their own, loaded when first needed.
const examples = readFileSync('src/app/start.tsx', 'utf8').match(/EXAMPLES = \[(.*?)\]/s)[1].match(/[a-z-]+/g);
const pictures = {};
for (const file of walk(from)) {
  const url = '/' + relative(from, file);
  const name = basename(file);
  if (name.endsWith('.js')) {
    if (drawn.includes(name.replace(/-[0-9a-f]{32}\.js$/, ''))) {
      drawings.push([url, file]);
      continue;
    }
    scripts.push(file);
    urls.set(url, 'files/' + name);
  } else if (/Overpass|Ionicons|GochiHand|Ranchers|Marcellus|EBGaramond/.test(name) && name.endsWith('.ttf')) {
    urls.set(url, lettering(file, name));
  } else if (url.includes('/stickers/') || url.includes('/drawings/small/')) {
    urls.set(url, 'data:image/webp;base64,' + readFileSync(file).toString('base64'));
  } else if (url.includes('/species-more/')) {
    extra.push([url, file]);
  } else if (/\/assets\/assets\//.test(url)) {
    if (url.includes('/species/') && examples.includes(name.split('.')[0])) pictures[name.split('.')[0]] = 'data:image/webp;base64,' + readFileSync(file).toString('base64');
    // lion.<long code>.webp becomes lion.webp, so only new pictures are new files.
    const plain = name.split('.')[0] + extname(name);
    const short = [...urls.values()].includes('files/' + plain) ? `${urls.size}-${plain}` : plain;
    urls.set(url, 'files/' + short);
    copyFileSync(file, join(to, 'files', short));
  }
}

const PACKS = 46;
extra.sort(([a], [b]) => a.localeCompare(b));
const idOf = (file) => basename(file).replace(/-\d\..*$/, '');
const animals = [...Map.groupBy(extra, ([, file]) => idOf(file)).values()];
const perPack = Math.ceil(animals.length / PACKS);
for (let i = 0; i < animals.length; i += perPack) {
  const some = animals.slice(i, i + perPack).flat().map(([url, file]) => [url, readFileSync(file)]);
  const all = Buffer.concat(some.map(([, photo]) => photo));
  const name = `files/more-${createHash('md5').update(all).digest('hex').slice(0, 8)}.bin`;
  writeFileSync(join(to, name), all);
  let start = 0;
  for (const [url, photo] of some) {
    urls.set(url, `pack:${name}:${start}:${photo.length}`);
    start += photo.length;
  }
}

for (let i = 0; i < drawings.length; i += 14) {
  const some = drawings.slice(i, i + 14);
  const text = some.map(([, file]) => readFileSync(file, 'utf8')).join('\n;');
  const name = `files/drawings-${createHash('md5').update(text).digest('hex').slice(0, 8)}.js`;
  writeFileSync(join(to, name), text);
  for (const [url] of some) urls.set(url, name);
}

const exampleText = `window.__examples=${JSON.stringify(pictures)}`;
const exampleFile = `files/examples-${createHash('md5').update(exampleText).digest('hex').slice(0, 8)}.js`;
writeFileSync(join(to, exampleFile), exampleText);

// The drawing worker for the colouring book, with its two models. Its engine is in identify/lib.
mkdirSync(join(to, 'draw'));
for (const name of ['worker.js', 'animal.onnx', 'edges.onnx']) copyFileSync(join(from, 'draw', name), join(to, 'draw', name));

function rewrite(text) {
  for (const [old, next] of urls) text = text.replaceAll(old, next);
  return text.replaceAll('window.location', 'window.__address');
}
for (const file of scripts) {
  writeFileSync(join(to, 'files', basename(file)), rewrite(readFileSync(file, 'utf8')));
}

const addressBar = `<script>
{
  let loading;
  window.examplePicture = (id) => {
    if (!${JSON.stringify(examples)}.includes(id)) return Promise.resolve();
    loading ??= new Promise((ok, no) => {
      const script = document.createElement('script');
      script.onload = ok;
      script.onerror = () => { loading = undefined; no(new Error('Picture not loaded')) };
      script.src = '${exampleFile}';
      document.head.append(script);
    });
    return loading.then(() => window.__examples[id]);
  };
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

// What you see while the app starts: its picture and name, which then fade away.
const mark = readFileSync('scripts/opening.webp').toString('base64');
const opening = `<div id="opening" role="img" aria-label="Kruger Sightings"><img alt="" src="data:image/webp;base64,${mark}"><b>Kruger Sightings</b></div>
<style>#opening{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;background:#141012;color:#fff;font:800 30px/1.1 Overpass_900Black,system-ui,sans-serif;letter-spacing:-.8px;transition:opacity .35s}#opening img{width:132px;height:132px;border-radius:32px}#opening.gone{opacity:0;pointer-events:none}</style>
<script>{const box=document.getElementById('opening'),from=performance.now();const go=()=>setTimeout(()=>{box.classList.add('gone');setTimeout(()=>box.remove(),400)},Math.max(0,900-(performance.now()-from)));addEventListener('app-ready',go,{once:true})}</script>`;

const about =
  'A working preview of Kruger Sightings, a Kruger National Park wildlife app. Satellite park map with road numbers, sightings log, safari bingo, bird book, drive planner with playback, accounts and settings, trips with photos sorted by day, jigsaw and paint by number, and an animal identifier for photos. Safari app prototype.';

// The app's own code is one big file. In four pieces of the same size a phone can read them side by
// side, which opens the app quicker. Every line is a part that stands on its own; the last ones start it.
const PIECES = 4;
function inPieces(html) {
  return html.replace(/<script ([^>]*)src="(files\/(entry-\w+)\.js)"[^>]*><\/script>/, (_, rest, file, name) => {
    const lines = readFileSync(join(to, file), 'utf8').split('\n');
    const size = lines.reduce((sum, line) => sum + line.length, 0) / PIECES;
    const pieces = [[]];
    let length = 0;
    for (const line of lines) {
      if (length > size && line.startsWith('__d(')) {
        pieces.push([]);
        length = 0;
      }
      pieces.at(-1).push(line);
      length += line.length;
    }
    rmSync(join(to, file));
    return pieces
      .map((piece, i) => {
        writeFileSync(join(to, `files/${name}-${i + 1}.js`), piece.join('\n'));
        return `<script ${rest}src="files/${name}-${i + 1}.js"></script>`;
      })
      .join('');
  });
}

const page = readFileSync(join(from, 'index.html'), 'utf8')
  .replace(/<link rel="(preload|icon)"[^>]*>/g, '')
  .replace(/<style[^>]*expo-generated-fonts[^>]*>.*?<\/style>/gs, '')
  .replace(/<title[^>]*>.*?<\/title>/g, '')
  .replace(
    '<head>',
    `<head><title>Kruger Sightings preview</title><meta name="claude:search" content="${about}"><style>html,body{background:#15101c}</style>${addressBar}`,
  );
writeFileSync(join(to, 'index.html'), inPieces(rewrite(page)).replace(/<body[^>]*>/, (body) => body + opening));
console.log(`Preview ready in ${to}: ${walk(to).length} files`);
