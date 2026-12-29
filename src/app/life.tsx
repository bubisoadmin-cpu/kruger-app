// The animals in the app, and which ones you have seen.
import { router } from 'expo-router';

import { RoundButton } from '@/components/buttons';
import { Scene } from '@/components/scene';
import { SpeciesGrid } from '@/components/species-grid';
import { MAMMALS } from '@/constants/species';
import { useSeen } from '@/lib/life-list';

export default function LifeListScreen() {
  const seen = useSeen();
  const count = MAMMALS.filter((species) => seen.has(species.id)).length;
  return (
    <Scene
      scene="sightings"
      short
      title="Animals"
      intro={`You’ve seen ${count} of these ${MAMMALS.length}.`}
      corner={
        <RoundButton
          icon="chevron-back"
          label="Back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/sightings'))}
        />
      }>
      <SpeciesGrid list={MAMMALS} search="Search animals" />
    </Scene>
  );
}
