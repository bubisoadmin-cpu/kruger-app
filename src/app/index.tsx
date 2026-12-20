// The home screen: the first thing people see when they open the app.
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Spacing } from '@/constants/theme';

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.kicker}>Kruger National Park</Text>
        <Text style={styles.title}>Kruger Sightings</Text>
        <Text style={styles.subtitle}>
          Plan, don&apos;t chase. Log what you see, plan a calm drive back before the gates close,
          and keep a record of your trip.
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Coming in the first version</Text>
          <Text style={styles.item}>• An offline map with road numbers, camps and gates</Text>
          <Text style={styles.item}>• Quick sighting logging, even with no signal</Text>
          <Text style={styles.item}>• A gate-time countdown and a drive planner</Text>
          <Text style={styles.item}>• Photo jigsaws and a Kruger bird book</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/map')}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Text style={styles.buttonText}>Open the app</Text>
        </Pressable>

        <Text style={styles.note}>
          Please drive within the speed limits and never share rhino or pangolin locations.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: {
    padding: Spacing.lg,
    gap: Spacing.md,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  kicker: {
    marginTop: Spacing.lg,
    color: Colors.accent,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  title: { fontSize: 34, fontWeight: '700', color: Colors.primary },
  subtitle: { fontSize: 17, lineHeight: 24, color: Colors.text },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: Colors.text },
  item: { fontSize: 15, lineHeight: 22, color: Colors.textMuted },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  pressed: { opacity: 0.8 },
  buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
  note: { fontSize: 13, color: Colors.textMuted, textAlign: 'center' },
});
