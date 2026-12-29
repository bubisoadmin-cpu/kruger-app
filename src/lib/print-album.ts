// Makes a PDF of the album on the phone and opens the share sheet, to save, send or print it.
import * as Print from 'expo-print';
import { shareAsync } from 'expo-sharing';

import { PAGE } from '@/lib/album-pages';

export async function printAlbum(html: string, title: string) {
  const { uri } = await Print.printToFileAsync({
    html,
    ...PAGE,
    margins: { top: 0, right: 0, bottom: 0, left: 0 },
  });
  await shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf', dialogTitle: title });
}
