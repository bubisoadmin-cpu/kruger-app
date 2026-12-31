// The Field Guide: every animal and bird in one place, with a search, and help when you don't know
// which one you saw.
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { TopCorner } from '@/components/avatar';
import { Chip } from '@/components/buttons';
import { Line } from '@/components/page';
import { Scene } from '@/components/scene';
import { SpeciesGrid } from '@/components/species-grid';
import { BIRDS, MAMMALS, SPECIES } from '@/constants/species';
import { WildlifeSwitch } from '@/components/wildlife-switch';
import { buzz } from '@/lib/buzz';
import { canIdentify } from '@/lib/identify';
import { useSeen } from '@/lib/life-list';
import { useSettings } from '@/lib/settings';

const KINDS = [
  { kind: 'all', label: 'All', list: [...MAMMALS, ...BIRDS], search: 'Search every animal and bird' },
  { kind: 'animals', label: 'Animals', list: MAMMALS, search: 'Search animals' },
  { kind: 'birds', label: 'Birds', list: BIRDS, search: 'Search birds' },
];

export default function FieldGuideScreen() {
  const params = useLocalSearchParams<{ kind?: string }>();
  const { guide } = useSettings();
  const chosen = KINDS.find((one) => one.kind === (params.kind ?? guide)) ?? KINDS[0];
  const seen = useSeen();
  const count = useMemo(() => SPECIES.filter((species) => seen.has(species.id)).length, [seen]);

  return (
    <Scene
      scene="birds"
      tiny
      top={<WildlifeSwitch />}
      title="Field Guide"
      intro={count ? `You’ve seen ${count} of ${SPECIES.length}.` : `${SPECIES.length} animals and birds of Kruger.`}
      corner={<TopCorner />}>
      {canIdentify() ? <Line icon="sparkles" title="Not sure what it is?" onPress={() => router.push('/identify')} /> : null}
      <SpeciesGrid key={chosen.kind} list={chosen.list} search={chosen.search}>
        {KINDS.map((one) => (
          <Chip key={one.kind} label={one.label} on={one === chosen} onPress={() => (buzz(), router.setParams({ kind: one.kind }))} />
        ))}
      </SpeciesGrid>
    </Scene>
  );
}
