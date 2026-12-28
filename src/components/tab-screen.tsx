// The layout shared by Map, Sightings, Plan a drive and Birds:
// a scene, a title, a 3D figure to turn, and a pane of glass listing what is being built.
import { router } from 'expo-router';

import { RoundButton } from '@/components/buttons';
import { FeatureList, type Feature } from '@/components/feature-list';
import { Figure } from '@/components/figure';
import { Scene } from '@/components/scene';
import type { FigureName, SceneName } from '@/constants/art';
import { useLayout } from '@/hooks/use-layout';

type Props = {
  scene: SceneName;
  figure: FigureName;
  title: string;
  intro: string;
  features: Feature[];
};

export function TabScreen({ scene, figure, title, intro, features }: Props) {
  const { wide, width, height } = useLayout();
  const size = wide ? Math.min(460, height * 0.52) : Math.min(290, width * 0.74, height * 0.34);
  return (
    <Scene
      scene={scene}
      title={title}
      intro={intro}
      corner={<RoundButton icon="home-outline" label="Home" onPress={() => router.dismissTo('/')} />}
      figure={<Figure name={figure} size={size} standing />}>
      <FeatureList heading="What we’re building here" features={features} />
    </Scene>
  );
}
