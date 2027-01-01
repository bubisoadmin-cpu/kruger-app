// The tab layout: the tabs, with our own bar instead of the standard one.
// The "(tabs)" folder name is in brackets so it doesn't appear in web addresses
// (the Map tab lives at /map, not /tabs/map).
// The names, icons and order of the buttons are in src/components/tab-bar.tsx.
import { Tabs } from 'expo-router';
import { startTransition, useEffect, useState } from 'react';
import { Easing } from 'react-native';

import { rest } from '@/components/rest';
import { TabBar } from '@/components/tab-bar';
import { Colors } from '@/constants/theme';
import { useSettings } from '@/lib/settings';
import { whenQuiet } from '@/lib/quiet';

// From one tab to the next: a short, soft fade.
const SOFT = { animation: 'timing', config: { duration: 200, easing: Easing.out(Easing.quad) } } as const;

const OPTIONS = { headerShown: false, animation: 'fade', transitionSpec: SOFT, sceneStyle: { backgroundColor: Colors.night } } as const;
const BAR = () => <TabBar />;

// In the order we get them ready: the ones in the bar first. The last two wait
// until you open them, as they have many big photos to fetch.
const TABS = [
  { name: 'index', title: 'Home' },
  { name: 'map', title: 'Map' },
  { name: 'bingo', title: 'Safari bingo' },
  { name: 'community', title: 'Community' },
  { name: 'stays', title: 'Stays' },
  { name: 'plan', title: 'Plan a drive' },
  { name: 'field-guide', title: 'Field Guide' },
  { name: 'activities', title: 'Activities' },
  { name: 'sightings', title: 'Sightings' },
  { name: 'memories', title: 'Trips' },
];

export default function TabLayout() {
  // While you look at the first tab, quietly get the others ready, so tapping one is instant. One at a
  // time and only in quiet moments, so nothing you do has to wait for it.
  const [warm, setWarm] = useState(0);
  useEffect(() => {
    if (warm === TABS.length - 2) return;
    return whenQuiet(() => startTransition(() => setWarm(warm + 1)), warm ? 60 : 500);
  }, [warm]);

  // Times and distances are on every screen: when they change, start the tabs afresh.
  const { halfDays, miles } = useSettings();

  return (
    <Tabs key={`${halfDays} ${miles}`} backBehavior="history" tabBar={BAR} screenLayout={rest} screenOptions={OPTIONS}>
      {TABS.map(({ name, title }, i) => (
        <Tabs.Screen key={name} name={name} options={{ title, lazy: i >= warm }} />
      ))}
    </Tabs>
  );
}
