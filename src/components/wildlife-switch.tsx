// The three parts of Wildlife, side by side at the top of each.
import { router, usePathname, type Href } from 'expo-router';

import { Switcher } from '@/components/switcher';

const PARTS = [
  { id: '/field-guide', label: 'Field Guide' },
  { id: '/sightings', label: 'Sightings' },
  { id: '/bingo', label: 'Bingo' },
];

export const WildlifeSwitch = () => <Switcher options={PARTS} on={usePathname()} onChange={(id) => router.navigate(id as Href)} />;
