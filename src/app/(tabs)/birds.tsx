import { TabScreen } from '@/components/tab-screen';

export default function BirdsScreen() {
  return (
    <TabScreen
      scene="birds"
      title="Birds"
      intro="A Kruger bird book that remembers which ones you’ve seen."
      strip={{
        heading: 'Birds to look for',
        photos: ['hornbill', 'fisheagle', 'bateleur', 'roller'],
      }}
      features={[
        {
          icon: 'book-outline',
          title: '150 birds to start',
          text: 'The ones you are most likely to see, with photos, size and habitat.',
        },
        {
          icon: 'git-compare-outline',
          title: 'Look-alikes',
          text: 'Side by side, with the detail that tells them apart.',
        },
        {
          icon: 'checkmark-done-outline',
          title: 'Bird life list',
          text: 'Log a bird once and it is ticked off everywhere.',
        },
        {
          icon: 'locate-outline',
          title: 'Birds to look for',
          text: 'Add one, like the ground hornbill, to your next planned drive.',
        },
      ]}
    />
  );
}
