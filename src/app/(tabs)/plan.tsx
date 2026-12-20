import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function PlanScreen() {
  return (
    <PlaceholderScreen
      icon="navigate-outline"
      title="Plan a drive"
      description="Tell us which animals you hope to see and how long you have. We suggest a calm loop that gets you back before the gates close."
      plannedFeatures={[
        'Gate-time countdown from where you are',
        'Pick species and a time window',
        'See the likeliest road sections and a suggested loop',
        'Travel times at or under the 50 km/h (tar) and 40 km/h (gravel) limits',
        'Plans raise your odds; they can never promise a sighting',
      ]}
    />
  );
}
