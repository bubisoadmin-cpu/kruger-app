import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function BirdsScreen() {
  return (
    <PlaceholderScreen
      icon="leaf-outline"
      title="Birds"
      description="A Kruger bird book, tied to your sightings and life list."
      plannedFeatures={[
        'About 150 of the most-seen Kruger birds to start',
        'Photos, size, look-alikes, habitat and best months',
        'Tick birds off your bird life list',
        'Add target birds, like the Southern Ground Hornbill, to a drive',
      ]}
    />
  );
}
