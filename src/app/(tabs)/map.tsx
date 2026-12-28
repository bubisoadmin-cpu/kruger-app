import { TabScreen } from '@/components/tab-screen';

export default function MapScreen() {
  return (
    <TabScreen
      scene="map"
      figure="marker"
      title="Map"
      intro="Every road number in Kruger, with or without signal."
      features={[
        {
          icon: 'trail-sign-outline',
          title: 'Roads, camps and gates',
          text: 'H and S road numbers, waterholes and rest camps, saved on your phone.',
        },
        {
          icon: 'eye-outline',
          title: 'Recent sightings',
          text: 'Filter by animal and by how long ago it was seen.',
        },
        {
          icon: 'footsteps-outline',
          title: 'Your trail',
          text: 'The roads you drove today, drawn as you go.',
        },
        {
          icon: 'shield-checkmark-outline',
          title: 'Rhino and pangolin stay hidden',
          text: 'Their locations never appear, to keep them safe from poachers.',
        },
      ]}
    />
  );
}
