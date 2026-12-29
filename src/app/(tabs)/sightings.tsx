import { TabScreen } from '@/components/tab-screen';

export default function SightingsScreen() {
  return (
    <TabScreen
      scene="sightings"
      title="Sightings"
      intro="Log what you see in three taps, then get back to watching."
      strip={{
        heading: 'Animals to look for',
        photos: ['lion', 'elephants', 'cheetah', 'wilddog', 'zebra', 'giraffe', 'kudu', 'leopard'],
      }}
      features={[
        {
          icon: 'flash-outline',
          title: 'Quick logging',
          text: 'Tap the animal, the number and a photo. Or type “2 lions S114, 3km from H3”.',
        },
        {
          icon: 'cloud-offline-outline',
          title: 'Works with no signal',
          text: 'What you log is saved on your phone, and sent by itself when signal returns.',
        },
        {
          icon: 'list-outline',
          title: 'Live feed',
          text: 'What others have seen, saved each time you have signal and marked with how old it is.',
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
