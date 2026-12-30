// Makes the PDF of a trip book on the phone and opens the share sheet, to save, send or print it.
import { GochiHand_400Regular } from '@expo-google-fonts/gochi-hand/400Regular';
import { Overpass_900Black } from '@expo-google-fonts/overpass/900Black';
import { Shrikhand_400Regular } from '@expo-google-fonts/shrikhand/400Regular';
import { Asset } from 'expo-asset';
import * as Print from 'expo-print';
import { shareAsync } from 'expo-sharing';

import { svgOf, type Page } from '@/lib/book/draw';
import { addressOf, keyOf, picturesOn } from '@/lib/book/pictures';
import { base64Of } from '@/lib/photo-files';
import { shrink } from '@/lib/shrink';

const SIDE = 595; // 21 cm

async function lettering() {
  const faces = await Promise.all(
    Object.entries({ GochiHand_400Regular, Overpass_900Black, Shrikhand_400Regular }).map(async ([name, source]) => {
      const asset = await Asset.fromModule(source).downloadAsync();
      return `@font-face{font-family:${name};src:url(data:font/ttf;base64,${await base64Of(asset.localUri!)})}`;
    }),
  );
  return faces.join('');
}

export async function saveBook(pages: Page[], title: string, onProgress: (done: number) => void) {
  const inside = new Map<string, string>();
  const sections: string[] = [];
  for (const [i, page] of pages.entries()) {
    onProgress(i + 1);
    for (const item of picturesOn(page)) {
      if (inside.has(keyOf(item))) continue;
      const uri = await addressOf(item, true);
      if (item.kind === 'ink') {
        inside.set(keyOf(item), uri);
        continue;
      }
      const photo = item.kind === 'photo';
      const small = photo ? (await shrink(uri, 1300, 0.74)).uri : uri;
      inside.set(keyOf(item), `data:image/${photo ? 'jpeg' : 'webp'};base64,${await base64Of(small)}`);
    }
    sections.push(`<section>${svgOf(page, (item) => inside.get(keyOf(item)), `p${i}-`)}</section>`);
    // The cover photo comes back once; every other photo is used on one page only.
    for (const item of picturesOn(page)) if (item.kind !== 'sticker') inside.delete(keyOf(item));
  }
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${await lettering()}@page{size:${SIDE}px ${SIDE}px;margin:0}*{margin:0;padding:0}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}section{width:${SIDE}px;height:${SIDE}px;overflow:hidden;page-break-after:always;break-after:page}section:last-child{page-break-after:auto;break-after:auto}svg{display:block}</style></head><body>${sections.join('')}</body></html>`;
  const { uri } = await Print.printToFileAsync({ html, width: SIDE, height: SIDE, margins: { top: 0, right: 0, bottom: 0, left: 0 } });
  await shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf', dialogTitle: title });
}
