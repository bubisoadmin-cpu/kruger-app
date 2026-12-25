// The Create tab: a menu of things you can make from your trip.
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { FeatureCard } from '@/components/feature-card';
import { Colors, Spacing } from '@/constants/theme';

export default function CreateScreen() {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <Text style={styles.intro}>
        Turn your Kruger trip and your own photos into something to keep, play with or print.
      </Text>

      <FeatureCard
        icon="book-outline"
        title="Trip memories and photo book"
        description="Your sightings, photos and routes become a memory album, which you can later print as a hardcover book."
        badge="Coming soon"
        onPress={() => router.push('/memories')}
      />
      <FeatureCard
        icon="extension-puzzle-outline"
        title="Photo jigsaw"
        description="Turn one of your photos into a jigsaw of 24 to 500 pieces."
        badge="Coming soon"
      />
      <FeatureCard
        icon="color-palette-outline"
        title="Colour and paint by number"
        description="Turn a photo into a numbered outline to colour in on screen."
        badge="Later"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  container: {
    padding: Spacing.lg,
    gap: Spacing.md,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  intro: { fontSize: 16, lineHeight: 23, color: Colors.text },
});
