// The three parts of Wildlife, side by side at the top of each.
import { router, usePathname, type Href } from 'expo-router';

import { Switcher } from '@/components/switcher';

const PARTS = [
  { id: '/bingo', label: 'Bingo' },
  { id: '/field-guide', label: 'Field Guide' },
  { id: '/sightings', label: 'Sightings' },
];

export const WildlifeSwitch = () => <Switcher options={PARTS} on={usePathname()} onChange={(id) => router.navigate(id as Href)} />;
