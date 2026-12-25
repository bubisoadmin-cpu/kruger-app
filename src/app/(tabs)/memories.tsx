// Trip memories: how your trip becomes a memory album and, later, a printed hardcover book.
// For now this explains the idea and shows one example album page made from made-up data.
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

type Step = {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  text: string;
};

const STEPS: Step[] = [
  {
    icon: 'sparkles-outline',
    title: '1. Memories collect by themselves',
    text: 'While you drive, the app saves your sightings, photos, route, new species for your life list and the times you left and got back.',
  },
  {
    icon: 'images-outline',
    title: '2. Each day becomes an album page',
    text: 'A map of the roads you drove, your best photos, the animals and birds you saw, and room for your own notes.',
  },
  {
    icon: 'create-outline',
    title: '3. Make it yours',
    text: 'Reorder pages, add captions, pick a cover photo and a title for the trip. Your album is private unless you share it.',
  },
  {
    icon: 'book-outline',
    title: '4. Print a hardcover book',
    text: 'Order your album as a printed hardcover photo book, delivered in South Africa or abroad.',
  },
];

// Made-up example data, only to show what a page could look like.
const EXAMPLE_SPECIES = ['Leopard', 'Elephant ×14', 'Wild dog ×6', 'Southern Ground Hornbill'];

export default function MemoriesScreen() {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <Text style={styles.title}>Trip memories</Text>
      <Text style={styles.intro}>
        Your Kruger trip, kept: a memory album that builds itself as you drive, which you can print
        as a hardcover book.
      </Text>

      {STEPS.map((step) => (
        <View key={step.title} style={styles.step}>
          <Ionicons name={step.icon} size={24} color={Colors.primary} />
          <View style={styles.stepBody}>
            <Text style={styles.stepTitle}>{step.title}</Text>
            <Text style={styles.stepText}>{step.text}</Text>
          </View>
        </View>
      ))}

      <Text style={styles.sectionTitle}>Example album page</Text>
      <View style={styles.page}>
        <Text style={styles.pageKicker}>Day 2 · Tuesday 14 April</Text>
        <Text style={styles.pageTitle}>Lower Sabie to Skukuza</Text>

        <View style={styles.photoRow}>
          <View style={[styles.photo, styles.photoLarge]}>
            <Ionicons name="image-outline" size={32} color={Colors.textMuted} />
            <Text style={styles.photoLabel}>Your best photo</Text>
          </View>
          <View style={styles.photoColumn}>
            <View style={styles.photo}>
              <Ionicons name="image-outline" size={22} color={Colors.textMuted} />
            </View>
            <View style={styles.photo}>
              <Ionicons name="map-outline" size={22} color={Colors.textMuted} />
              <Text style={styles.photoLabel}>Route map</Text>
            </View>
          </View>
        </View>

        <Text style={styles.pageLine}>Roads: H4-1, S30, S128</Text>
        <View style={styles.chips}>
          {EXAMPLE_SPECIES.map((species) => (
            <Text key={species} style={styles.chip}>
              {species}
            </Text>
          ))}
        </View>
        <Text style={styles.pageNote}>
          “The leopard crossed right in front of us just after the Sabie bridge.”
        </Text>
        <Text style={styles.pageFooter}>Out 05:32 · Back at camp 17:41 · 3 new life-list birds</Text>
      </View>
      <Text style={styles.caption}>Example only: the real pages will use your own trip.</Text>

      <View style={styles.notice}>
        <Text style={styles.noticeTitle}>Good to know</Text>
        <Text style={styles.noticeText}>
          • Rhino and pangolin locations are never printed on map pages.
        </Text>
        <Text style={styles.noticeText}>
          • Printed books will come through a print-on-demand partner. None has been chosen yet.
        </Text>
      </View>

      <Text style={styles.badge}>Coming soon</Text>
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
  title: { fontSize: 26, fontWeight: '700', color: Colors.primary },
  intro: { fontSize: 16, lineHeight: 23, color: Colors.text },
  step: {
    flexDirection: 'row',
    gap: Spacing.md,
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  stepBody: { flex: 1, gap: Spacing.xs },
  stepTitle: { fontSize: 16, fontWeight: '600', color: Colors.text },
  stepText: { fontSize: 14, lineHeight: 20, color: Colors.textMuted },
  sectionTitle: { marginTop: Spacing.sm, fontSize: 18, fontWeight: '600', color: Colors.text },
  page: {
    backgroundColor: '#FFFDF8',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
    // A soft shadow so it looks like a page lying on the table.
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  pageKicker: {
    fontSize: 12,
    color: Colors.accent,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  pageTitle: { fontSize: 22, fontWeight: '700', color: Colors.text },
  photoRow: { flexDirection: 'row', gap: Spacing.sm, height: 180 },
  photoColumn: { flex: 1, gap: Spacing.sm },
  photo: {
    flex: 1,
    backgroundColor: Colors.background,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  photoLarge: { flex: 2 },
  photoLabel: { fontSize: 12, color: Colors.textMuted },
  pageLine: { fontSize: 14, color: Colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  chip: {
    fontSize: 13,
    color: Colors.primary,
    backgroundColor: Colors.background,
    borderRadius: 999,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    overflow: 'hidden',
  },
  pageNote: { fontSize: 15, fontStyle: 'italic', lineHeight: 21, color: Colors.text },
  pageFooter: { fontSize: 12, color: Colors.textMuted },
  caption: { fontSize: 13, color: Colors.textMuted, textAlign: 'center' },
  notice: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  noticeTitle: { fontSize: 16, fontWeight: '600', color: Colors.text },
  noticeText: { fontSize: 14, lineHeight: 20, color: Colors.textMuted },
  badge: {
    color: Colors.accent,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    textAlign: 'center',
  },
});
