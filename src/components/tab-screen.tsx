// The layout shared by Map, Sightings, Plan a drive and Birds:
// a full-screen photo, a title, some photos to swipe through, and a pane of glass
// listing what is being built.
import { router } from 'expo-router';

import { RoundButton } from '@/components/buttons';
import { FeatureList, type Feature } from '@/components/feature-list';
import { PhotoStrip } from '@/components/photo-strip';
import { Scene } from '@/components/scene';
import type { PhotoName, SceneName } from '@/constants/photos';

type Props = {
  scene: SceneName;
  title: string;
  intro: string;
  features: Feature[];
  titleOnTop?: boolean;
  strip?: { heading: string; photos: PhotoName[] };
};

export function TabScreen({ scene, title, intro, features, titleOnTop, strip }: Props) {
  return (
    <Scene
      scene={scene}
      title={title}
      intro={intro}
      titleOnTop={titleOnTop}
      corner={<RoundButton icon="home-outline" label="Home" onPress={() => router.dismissTo('/')} />}>
      <FeatureList heading="What we’re building here" features={features} />
      {strip ? <PhotoStrip {...strip} /> : null}
    </Scene>
  );
}
