// Reports about people breaking the park's rules. They are kept on this phone, for this account only,
// and work with no signal. They never go to the Community, and they earn no points: nobody should
// gain anything by reporting someone.
// The app can't send a report to SANParks by itself yet, so `told` is only filled in when you say so.
import * as Sharing from 'expo-sharing';
import { Platform, Share } from 'react-native';

import { BROKEN_RULES, type BrokenRule } from '@/constants/park-reports';
import { readBlob } from '@/lib/blobs';
import { dateText } from '@/lib/dates';
import { dropPhoto, photoUri } from '@/lib/photo-files';
import { shrink } from '@/lib/shrink';
import { clock } from '@/lib/sightings';
import { createStore, newId } from '@/lib/store';

export type Report = {
  id: string;
  at: number; // when it happened
  rules: BrokenRule[];
  plate: string;
  car: string;
  place: string;
  latitude?: number;
  longitude?: number;
  photos: string[];
  note: string;
  told?: number; // when you told SANParks
};

export const reports = createStore<Report[]>('park-reports', []);

export function saveReport(report: Omit<Report, 'id'> & { id?: string }) {
  const id = report.id ?? newId();
  reports.set((old) => (old.some((one) => one.id === id) ? old.map((one) => (one.id === id ? { ...report, id } : one)) : [{ ...report, id }, ...old]));
  return id;
}
export const markTold = (id: string, told?: number) => reports.set((old) => old.map((one) => (one.id === id ? { ...one, told } : one)));

// Takes one away. Gives back how to undo it, and how to tidy up after it.
export function dropReport(id: string) {
  const before = reports.get();
  const gone = before.find((one) => one.id === id);
  reports.set(before.filter((one) => one.id !== id));
  return {
    undo: () => gone && reports.set((now) => [...now, gone].sort((a, b) => b.at - a.at)),
    otherwise: () => gone?.photos.forEach((name) => dropPhoto(name)),
  };
}

export const rulesText = (report: Pick<Report, 'rules'>) => BROKEN_RULES.filter((rule) => report.rules.includes(rule.id)).map((rule, index) => (index ? rule.text[0].toLowerCase() + rule.text.slice(1) : rule.text)).join(', ');
export const whenOf = (at: number) => `${dateText(at, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${clock(at)}`;
export const gpsOf = ({ latitude, longitude }: Report) => (latitude === undefined || longitude === undefined ? '' : `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);

export function reportText(report: Report) {
  const gps = gpsOf(report);
  return [
    'Report: rules broken in the Kruger National Park',
    `What: ${rulesText(report)}`,
    `When: ${whenOf(report.at)}`,
    `Where: ${[report.place, gps && `GPS ${gps}`].filter(Boolean).join('. ') || 'not known'}`,
    `Number plate: ${report.plate || 'not seen'}`,
    report.car ? `Vehicle: ${report.car}` : '',
    report.note ? `Note: ${report.note}` : '',
    report.photos.length ? `Photos: ${report.photos.length}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

// The photos as files, made ready before you press Share: browsers only allow sharing right after a press.
export async function photoFiles(report: Report): Promise<File[]> {
  if (Platform.OS !== 'web') return [];
  const files = await Promise.all(
    report.photos.map(async (name, index) => {
      const blob = await readBlob((await shrink(await photoUri(name))).uri); // some pages may show a photo, but not fetch it
      return new File([blob], `photo-${index + 1}.jpg`, { type: 'image/jpeg' });
    }),
  ).catch(() => []);
  return files;
}

// In the real app a phone shares one photo at a time, next to the words.
export const sharePhoto = async (name: string) => Sharing.shareAsync(await photoUri(name), { mimeType: 'image/jpeg' }).catch(() => {});

// Opens the phone's own share menu. Says what came of it, as far as the phone tells us.
export async function shareReport(report: Report, files: File[]): Promise<'opened' | 'copied' | 'closed' | 'failed'> {
  const text = reportText(report);
  if (Platform.OS !== 'web') {
    const done = await Share.share({ message: text }).catch(() => undefined);
    return !done ? 'failed' : done.action === Share.dismissedAction ? 'closed' : 'opened';
  }
  try {
    if (navigator.share) {
      await navigator.share(files.length && navigator.canShare?.({ files }) ? { text, files } : { text });
      return 'opened';
    }
  } catch (error) {
    if ((error as Error).name === 'AbortError') return 'closed';
  }
  return copyReport(report);
}
async function copyReport(report: Report) {
  try {
    await navigator.clipboard.writeText(reportText(report));
    return 'copied' as const;
  } catch {
    return 'failed' as const;
  }
}
