import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function SightingsScreen() {
  return (
    <PlaceholderScreen
      icon="binoculars-outline"
      title="Sightings"
      description="Log what you see in three taps, and browse what others have seen."
      plannedFeatures={[
        'Log a sighting with species chips, a count and a photo',
        'Type it the quick way: "2 lions S114, 3km from H3"',
        'Saved offline and sent when you have signal again',
        'A feed with species and age filters',
        'Your personal life list and trip recap',
      ]}
    />
  );
}
