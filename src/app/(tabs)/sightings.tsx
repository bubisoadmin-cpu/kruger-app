import { TabScreen } from '@/components/tab-screen';

export default function SightingsScreen() {
  return (
    <TabScreen
      scene="sightings"
      figure="leopard"
      title="Sightings"
      intro="Log what you see in three taps, then get back to watching."
      features={[
        {
          icon: 'flash-outline',
          title: 'Quick logging',
          text: 'Tap the animal, the number and a photo. Or type “2 lions S114, 3km from H3”.',
        },
        {
          icon: 'cloud-offline-outline',
          title: 'Works with no signal',
          text: 'Sightings wait on your phone and send themselves later.',
        },
        {
          icon: 'list-outline',
          title: 'Live feed',
          text: 'What others have seen, by animal and by time.',
        },
        {
          icon: 'ribbon-outline',
          title: 'Your life list',
          text: 'Every species you have ever logged, kept for good.',
        },
      ]}
    />
  );
}
