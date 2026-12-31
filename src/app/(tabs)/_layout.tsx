// The tab layout: the tabs, with our own bar instead of the standard one.
// The "(tabs)" folder name is in brackets so it doesn't appear in web addresses
// (the Map tab lives at /map, not /tabs/map).
// The names, icons and order of the buttons are in src/components/tab-bar.tsx.
import { Tabs } from 'expo-router';
import { useEffect, useState } from 'react';
import { Easing } from 'react-native';

import { TabBar } from '@/components/tab-bar';
import { Colors } from '@/constants/theme';
import { useSettings } from '@/lib/settings';

// From one tab to the next: a short, soft fade.
const SOFT = { animation: 'timing', config: { duration: 200, easing: Easing.out(Easing.quad) } } as const;

export default function TabLayout() {
  // Once the first tab is showing, quietly get the others ready, so tapping one is instant.
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWarm(true), 700);
    return () => clearTimeout(timer);
  }, []);

  // Times and distances are on every screen: when they change, start the tabs afresh.
  const { halfDays, miles } = useSettings();

  return (
    <Tabs key={`${halfDays} ${miles}`} backBehavior="history" tabBar={() => <TabBar />} screenOptions={{ headerShown: false, lazy: !warm, animation: 'fade', transitionSpec: SOFT, sceneStyle: { backgroundColor: Colors.night } }}>
      <Tabs.Screen name="map" options={{ title: 'Map' }} />
      <Tabs.Screen name="sightings" options={{ title: 'Sightings' }} />
      <Tabs.Screen name="bingo" options={{ title: 'Safari bingo' }} />
      <Tabs.Screen name="plan" options={{ title: 'Plan a drive' }} />
      <Tabs.Screen name="activities" options={{ title: 'Activities' }} />
      <Tabs.Screen name="field-guide" options={{ title: 'Field Guide' }} />
      <Tabs.Screen name="memories" options={{ title: 'Trips' }} />
      <Tabs.Screen name="community" options={{ title: 'Community' }} />
      <Tabs.Screen name="stays" options={{ title: 'Stays' }} />
    </Tabs>
  );
}
