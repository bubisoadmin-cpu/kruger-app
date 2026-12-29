// The tab layout: six tabs, with our own floating glass bar instead of the standard one.
// The "(tabs)" folder name is in brackets so it doesn't appear in web addresses
// (the Map tab lives at /map, not /tabs/map).
// The names, icons and order of the buttons are in src/components/tab-bar.tsx.
import { Tabs } from 'expo-router';
import { useEffect, useState } from 'react';

import { TabBar } from '@/components/tab-bar';

export default function TabLayout() {
  // Once the first tab is showing, quietly get the others ready, so tapping one is instant.
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWarm(true), 700);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Tabs backBehavior="history" tabBar={() => <TabBar />} screenOptions={{ headerShown: false, lazy: !warm }}>
      <Tabs.Screen name="map" options={{ title: 'Map' }} />
      <Tabs.Screen name="sightings" options={{ title: 'Sightings' }} />
      <Tabs.Screen name="bingo" options={{ title: 'Safari bingo' }} />
      <Tabs.Screen name="plan" options={{ title: 'Plan a drive' }} />
      <Tabs.Screen name="create" options={{ title: 'Create' }} />
      <Tabs.Screen name="birds" options={{ title: 'Birds' }} />
      <Tabs.Screen name="memories" options={{ title: 'Trips' }} />
    </Tabs>
  );
}
