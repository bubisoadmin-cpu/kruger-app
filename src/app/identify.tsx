// "Which animal is it?", with a photo just taken, or one to choose.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Identifier } from '@/components/identifier';
import { freshPhoto } from '@/lib/log-photo';

export default function IdentifyScreen() {
  const { live } = useLocalSearchParams<{ live?: string }>();
  const [photo] = useState(() => (live ? freshPhoto() : undefined));
  return <Identifier photo={photo} live={Boolean(photo)} onClose={() => (router.canGoBack() ? router.back() : router.replace('/field-guide'))} />;
}
