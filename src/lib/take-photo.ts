// Opens the camera or the photo library.
import * as ImagePicker from 'expo-image-picker';

import { tell } from '@/components/message';
import { dateInJpeg } from '@/lib/exif';

export async function takePhoto(): Promise<string | undefined> {
  const { granted } = await ImagePicker.requestCameraPermissionsAsync();
  if (!granted) {
    tell('The camera is switched off for this app', 'You can allow it in your phone’s Settings, or choose a photo instead.');
    return;
  }
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
  return result.canceled ? undefined : result.assets[0].uri;
}

export async function choosePhoto(): Promise<string | undefined> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  return result.canceled ? undefined : result.assets[0].uri;
}

export type Chosen = { uri: string; at?: number; file?: string };

// Phones write the date a photo was taken inside the photo, like "2026:04:14 06:12:33".
function dateTaken(exif: Record<string, unknown> | null | undefined) {
  const text = String(exif?.DateTimeOriginal ?? exif?.DateTimeDigitized ?? exif?.DateTime ?? '');
  const parts = text.match(/^(\d{4})\D(\d{2})\D(\d{2})\D(\d{2})\D(\d{2})(?:\D(\d{2}))?/);
  if (!parts) return undefined;
  const [year, month, day, hour, minute, second] = parts.slice(1).map((part) => Number(part ?? 0));
  return new Date(year, month - 1, day, hour, minute, second).getTime();
}

// Choose as many photos as you like in one go.
export async function chooseManyPhotos(): Promise<Chosen[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: 0, // no limit
    orderedSelection: true,
    exif: true,
    quality: 1,
  });
  if (result.canceled) return [];
  return Promise.all(
    result.assets.map(async (asset) => {
      // On the web, look inside the file itself. The date is always near the start.
      const start = asset.file ? await asset.file.slice(0, 131072).arrayBuffer().catch(() => undefined) : undefined;
      const exif = asset.exif ?? (start && { DateTimeOriginal: dateInJpeg(start) });
      return {
        uri: asset.uri,
        file: asset.fileName ?? undefined,
        at: dateTaken(exif) ?? (asset.file?.lastModified || undefined),
      };
    }),
  );
}
