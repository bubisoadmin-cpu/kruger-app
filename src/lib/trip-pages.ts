// Turns a trip into printable pages (A4, sideways): a cover, then pages for each day.
import { getSpecies } from '@/constants/species';
import { far } from '@/lib/units';
import { rowsOf, type AlbumDay, type AlbumPhoto, type Trip } from '@/lib/trips';

const WIDTH = 842;
const HEIGHT = 595;
const MARGIN = 40;

const safe = (text: string) =>
  text.replace(/[&<>"]/g, (letter) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[letter]!);

export const factsOf = (day: AlbumDay) => {
  const counts = new Map<string, number>();
  for (const { species, count } of day.sightings) counts.set(species, Math.max(count, counts.get(species) ?? 0));
  const seen = [...counts].map(([id, count]) => `${getSpecies(id)?.name ?? id}${count > 1 ? ` ×${count}` : ''}`);
  const km = day.trails.reduce((sum, trail) => sum + trail.km, 0);
  return { seen, km };
};

// A day with nothing on it gets no page.
export const isBlank = (day: AlbumDay) => !day.photos.length && !day.sightings.length && !day.trails.length && !day.note;

// Six photos to a page at most, in rows that fill the width and fit the height.
export function photoPages(photos: AlbumPhoto[]) {
  const pages: AlbumPhoto[][] = [];
  for (let i = 0; i < photos.length; ) {
    const left = photos.length - i;
    const take = left <= 6 ? left : left < 9 ? Math.ceil(left / 2) : 6;
    pages.push(photos.slice(i, i + take));
    i += take;
  }
  return pages;
}

export function layout(photos: AlbumPhoto[], width: number, height: number) {
  // Try different row heights and keep the one that fills the page best.
  let best = rowsOf(photos, width, height, 10);
  let bestFill = -1;
  for (let ideal = 90; ideal <= height; ideal += 10) {
    const rows = rowsOf(photos, width, ideal, 10);
    const words = rows.filter((row) => row.photos.some((photo) => photo.caption)).length * 18;
    const total = rows.reduce((sum, row) => sum + row.height, 0) + 10 * (rows.length - 1) + words;
    const scale = Math.min(1, height / total);
    const fill = rows.reduce(
      (sum, row) => sum + row.height * scale * row.photos.reduce((w, p) => w + (p.width / p.height) * row.height * scale, 0),
      0,
    );
    if (fill > bestFill) {
      bestFill = fill;
      best = rows.map((row) => ({ ...row, height: row.height * scale }));
    }
  }
  return best;
}

export function tripHtml(from: Trip, days: AlbumDay[], pictures: Map<string, string>) {
  const picture = (name: string) => pictures.get(name) ?? '';
  const photosHtml = (photos: AlbumPhoto[], width: number, height: number) =>
    layout(photos, width, height)
      .map(
        (row) =>
          `<div class="row">${row.photos
            .map((photo) => {
              const w = (photo.width / photo.height) * row.height;
              return `<figure style="width:${w.toFixed(1)}px"><img src="${picture(photo.name)}" style="width:${w.toFixed(1)}px;height:${row.height.toFixed(1)}px">${
                photo.caption ? `<figcaption>${safe(photo.caption)}</figcaption>` : ''
              }</figure>`;
            })
            .join('')}</div>`,
      )
      .join('');

  const cover = from.cover ?? from.photos[0]?.name;
  const pages = [
    `<section class="cover">${cover ? `<img src="${picture(cover)}">` : ''}<div class="shade"></div><h1>${safe(from.title)}</h1></section>`,
  ];
  for (const day of days) {
    if (isBlank(day)) continue;
    const { seen, km } = factsOf(day);
    const words = `<div class="words">${day.number ? `<p class="day">Day ${day.number}</p>` : ''}<h2>${safe(day.date)}</h2>${
      day.note ? `<p class="note">${safe(day.note).replace(/\n/g, '<br>')}</p>` : ''
    }${seen.length ? `<p class="facts">We saw: ${safe(seen.join(', '))}.</p>` : ''}${km ? `<p class="facts">We drove ${far(km)}.</p>` : ''}</div>`;
    const [first, ...rest] = day.photos;
    // The day opens with its first photo, next to the words.
    let opening = '';
    if (first) {
      const w = Math.min(440, ((HEIGHT - MARGIN * 2) * first.width) / first.height);
      opening = `<figure style="width:${w}px"><img src="${picture(first.name)}" style="width:${w}px;height:${(w * first.height) / first.width}px">${
        first.caption ? `<figcaption>${safe(first.caption)}</figcaption>` : ''
      }</figure>`;
    }
    pages.push(`<section class="open">${words}${opening}</section>`);
    for (const group of photoPages(rest))
      pages.push(`<section class="photos">${photosHtml(group, WIDTH - MARGIN * 2, HEIGHT - MARGIN * 2)}</section>`);
  }

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${safe(from.title)}</title><style>
@page{size:${WIDTH}px ${HEIGHT}px;margin:0}*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,"Helvetica Neue",Roboto,Arial,sans-serif;color:#1A1420;-webkit-print-color-adjust:exact;print-color-adjust:exact}
section{position:relative;width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden;background:#FBF6EA;page-break-after:always;break-after:page}
section:last-child{page-break-after:auto;break-after:auto}
.cover img{width:100%;height:100%;object-fit:cover}.shade{position:absolute;inset:0;background:linear-gradient(transparent 45%,rgba(10,8,8,.75))}
.cover h1{position:absolute;left:48px;right:48px;bottom:44px;color:#fff;font-size:58px;line-height:1.02;letter-spacing:-2px;font-weight:900}
.open{display:flex;align-items:center;justify-content:center;gap:36px;padding:${MARGIN}px}.words{flex:1}.day{font-size:15px;color:#6A5F58}
h2{font-size:32px;line-height:1.1;letter-spacing:-1px;margin-top:4px}.note{margin-top:18px;font-size:16px;line-height:1.5;font-style:italic}.facts{margin-top:14px;font-size:13px;line-height:1.5;color:#6A5F58}
.photos{display:flex;flex-direction:column;justify-content:center;gap:10px;padding:${MARGIN}px}.row{display:flex;justify-content:center;gap:10px}
figure img{display:block;object-fit:cover}figcaption{font-size:11px;line-height:14px;padding-top:4px;color:#6A5F58;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
</style></head><body>${pages.join('')}</body></html>`;
}

export const PAGE = { width: WIDTH, height: HEIGHT };
