// The buttons people can put on their Home screen.
import { router } from 'expo-router';

import type { IconName } from '@/components/page';
import { startSighting } from '@/lib/log-photo';
import type { Shortcut } from '@/lib/settings';

export const SHORTCUT: Record<Shortcut, { icon: IconName; label: string; open: () => void }> = {
  sighting: { icon: 'camera', label: 'Add a sighting', open: () => startSighting() },
  identify: { icon: 'sparkles', label: 'What animal is it?', open: () => router.push('/identify') },
  plan: { icon: 'car-sport', label: 'Plan a drive', open: () => router.navigate('/plan') },
  bingo: { icon: 'grid', label: 'Safari bingo', open: () => router.navigate('/bingo') },
  guide: { icon: 'book', label: 'Field Guide', open: () => router.navigate('/field-guide') },
  sightings: { icon: 'binoculars', label: 'Sightings', open: () => router.navigate('/sightings') },
  map: { icon: 'map', label: 'Map', open: () => router.navigate('/map') },
  trips: { icon: 'images', label: 'Your trips', open: () => router.navigate('/memories') },
  crossword: { icon: 'create', label: 'Crossword', open: () => router.push('/crossword') },
  quiz: { icon: 'help-circle', label: 'Daily quiz', open: () => router.push('/quiz') },
  stays: { icon: 'bed', label: 'Stays', open: () => router.navigate('/stays') },
  community: { icon: 'people', label: 'Community', open: () => router.navigate('/community') },
  report: { icon: 'megaphone', label: 'Report a driver', open: () => router.push('/report-driver') },
};
