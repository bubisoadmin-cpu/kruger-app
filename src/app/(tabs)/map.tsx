import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function MapScreen() {
  return (
    <PlaceholderScreen
      icon="map-outline"
      title="Map"
      description="An offline map of Kruger that works with no signal."
      plannedFeatures={[
        'Road numbers (H and S roads), camps, gates and waterholes',
        'Recent sightings, filtered by species and age',
        'Your own trail for the day',
        'Rhino and pangolin are never shown',
      ]}
    />
  );
}
