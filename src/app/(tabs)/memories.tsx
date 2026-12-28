// Trip memories: how your trip becomes a memory album and, later, a printed hardcover book.
// For now this explains the idea and shows one example album page made from made-up data.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { RoundButton } from '@/components/buttons';
import { FeatureList } from '@/components/feature-list';
import { Figure } from '@/components/figure';
import { Scene } from '@/components/scene';
import { Scenes } from '@/constants/art';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';

// Made-up example data, only to show what a page could look like.
const EXAMPLE_SPECIES = ['Leopard', 'Elephant ×14', 'Giraffe ×2', 'Southern ground hornbill'];

export default function MemoriesScreen() {
  const { wide, width, height } = useLayout();
  const size = wide ? Math.min(460, height * 0.52) : Math.min(260, width * 0.68, height * 0.3);

  return (
    <Scene
      scene="create"
      title="Trip memories"
      intro="An album that builds itself while you drive."
      corner={
        <RoundButton
          icon="chevron-back"
          label="Back to Create"
          onPress={() => router.navigate('/create')}
        />
      }
      figure={<Figure name="book" size={size} />}>
      <View style={[styles.page, wide && styles.pageWide]}>
        <View style={wide ? styles.photosWide : null}>
          <Image source={Scenes.sightings} style={styles.photo} contentFit="cover" />
          <View style={styles.smallPhotos}>
            <Image source={Scenes.birds} style={styles.small} contentFit="cover" />
            <Image source={Scenes.map} style={styles.small} contentFit="cover" />
          </View>
        </View>
        <View style={styles.story}>
          <Text style={styles.day}>Day 2, Tuesday 14 April</Text>
          <Text style={styles.route}>Lower Sabie to Skukuza</Text>
          <Text style={styles.note}>
            “Two giraffes and a family of elephants at the same waterhole. Nobody in the car said a
            word for ten minutes.”
          </Text>
          <View style={styles.species}>
            {EXAMPLE_SPECIES.map((species) => (
              <Text key={species} style={styles.chip}>
                {species}
              </Text>
            ))}
          </View>
          <Text style={styles.facts}>
            Roads H4-1, S30 and S128. Left at 05:32, back at camp by 17:41.
          </Text>
        </View>
      </View>
      <Text style={styles.caption}>An example page. Yours will use your own trip and photos.</Text>

      <FeatureList
        heading="How it will work"
        features={[
          {
            icon: 'sparkles-outline',
            title: 'It collects as you drive',
            text: 'Sightings, photos, your route and new birds for your life list.',
          },
          {
            icon: 'images-outline',
            title: 'Each day becomes a page',
            text: 'A map of the roads you drove, your best photos and what you saw.',
          },
          {
            icon: 'create-outline',
            title: 'You make it yours',
            text: 'Add captions, move pages and pick a cover. Private unless you share it.',
          },
          {
            icon: 'book-outline',
            title: 'Print it as a hardcover',
            text: 'Delivered by a print partner, still to be chosen. Rhino and pangolin locations are never printed.',
          },
        ]}
      />
    </Scene>
  );
}

const styles = StyleSheet.create({
  page: {
    backgroundColor: Colors.paper,
    borderRadius: 6,
    padding: 14,
    transform: [{ rotate: '-1.2deg' }],
    boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
  },
  pageWide: { flexDirection: 'row', gap: 40, padding: 28 },
  photosWide: { flex: 1.15 },
  photo: { width: '100%', aspectRatio: 1.45, borderRadius: 2 },
  smallPhotos: { flexDirection: 'row', gap: 8, marginTop: 8 },
  small: { flex: 1, aspectRatio: 1.35, borderRadius: 2 },
  story: { flex: 1, justifyContent: 'center', padding: 10, paddingTop: 22 },
  day: { fontFamily: Fonts.medium, fontSize: 15, color: Colors.paperSoft },
  route: {
    fontFamily: Fonts.display,
    fontSize: 30,
    lineHeight: 33,
    letterSpacing: -1,
    color: Colors.ink,
  },
  note: {
    marginTop: Spacing.md,
    fontFamily: Fonts.italic,
    fontSize: 18,
    lineHeight: 26,
    color: Colors.ink,
  },
  species: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: Spacing.md },
  chip: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.ink,
    backgroundColor: '#EFE2C4',
    borderRadius: 8,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingTop: 7,
    paddingBottom: 4,
  },
  facts: {
    marginTop: Spacing.md,
    fontFamily: Fonts.body,
    fontSize: 15,
    lineHeight: 21,
    color: Colors.paperSoft,
  },
  caption: {
    marginVertical: Spacing.lg,
    textAlign: 'center',
    fontFamily: Fonts.medium,
    fontSize: 15,
    color: Colors.textSoft,
  },
});
