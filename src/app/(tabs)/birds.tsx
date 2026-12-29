import { router } from 'expo-router';

import { RoundButton } from '@/components/buttons';
import { Scene } from '@/components/scene';
import { SpeciesGrid } from '@/components/species-grid';
import { BIRDS } from '@/constants/species';
import { useSeen } from '@/lib/life-list';

export default function BirdsScreen() {
  const seen = useSeen();
  const count = BIRDS.filter((species) => seen.has(species.id)).length;
  return (
    <Scene
      scene="birds"
      short
      title="Birds"
      intro={
        count
          ? `You’ve seen ${count} of these ${BIRDS.length}.`
          : `${BIRDS.length} of Kruger’s birds. Tap one to learn how to spot it.`
      }
      corner={<RoundButton icon="home-outline" label="Home" onPress={() => router.dismissTo('/')} />}>
      <SpeciesGrid list={BIRDS} search="Search birds" />
    </Scene>
  );
}
