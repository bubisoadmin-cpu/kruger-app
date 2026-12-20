import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function CreateScreen() {
  return (
    <PlaceholderScreen
      icon="extension-puzzle-outline"
      title="Create"
      description="Turn your own Kruger photos into something to play with or keep."
      plannedFeatures={[
        'Photo jigsaw: 24 to 500 pieces, from your own photos',
        'Later: colour by number and paint by number',
        'Later: art styles and a trip poster of your route',
      ]}
    />
  );
}
