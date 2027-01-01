// Opens the camera or the photo library. Sightings and bingo only take a photo from the camera, made
// there and then, so nobody can log an old one. Trips, jigsaws and paintings may use the library.
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { tell } from '@/components/message';
import { dateInJpeg } from '@/lib/exif';
import { holdFile } from '@/lib/blobs';

const FRESH = 10 * 60000;

// A photo taken just now. In a browser this must be called straight from the press of a button,
// before waiting for anything, or the browser won't open the camera.
// `strict`: only a photo of this moment will do. Other photos may be a little older.
export async function takePhoto(strict = true): Promise<string | undefined> {
  if (Platform.OS === 'web') return takeOnWeb(strict);
  const { granted } = await ImagePicker.requestCameraPermissionsAsync();
  if (!granted) {
    tell('The camera is switched off for this app', `${strict ? 'A sighting needs a photo taken there and then. ' : ''}You can allow the camera in your phone’s Settings.`);
    return;
  }
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
  return result.canceled ? undefined : result.assets[0].uri;
}

let giveUp = () => {};
function openCamera() {
  giveUp(); // the last one was closed without telling us
  return new Promise<File | undefined>((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.setAttribute('capture', 'environment'); // the camera, not the library
    input.style.display = 'none';
    const done = (file?: File) => {
      input.remove();
      resolve(file);
    };
    giveUp = () => done();
    input.addEventListener('change', () => done(input.files?.[0]));
    input.addEventListener('cancel', () => done());
    document.body.append(input);
    input.click();
  });
}

async function takeOnWeb(strict: boolean) {
  if (strict && !window.matchMedia('(any-pointer: coarse)').matches) {
    tell('Use your phone for this', 'A sighting needs a photo taken there and then, so open the app on your phone.');
    return;
  }
  const file = await openCamera();
  if (!file) return;
  if (!strict) return holdFile(file);
  // Some phones offer the library next to the camera. An old photo gives itself away by its date.
  const now = Date.now();
  const start = await file.slice(0, 131072).arrayBuffer().catch(() => undefined);
  const taken = dateTaken(start && { DateTimeOriginal: dateInJpeg(start) });
  if (now - file.lastModified > FRESH || (taken && Math.abs(now - taken) > FRESH)) {
    tell('That’s an older photo', 'A sighting needs a photo taken there and then, so please use the camera.');
    return;
  }
  return holdFile(file);
}

export async function choosePhoto(): Promise<string | undefined> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  if (result.canceled) return undefined;
  const { uri, file } = result.assets[0];
  return file ? holdFile(file) : uri;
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
