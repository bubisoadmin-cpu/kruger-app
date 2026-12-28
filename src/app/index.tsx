// The home screen: first light in the park, and a glass tile for each part of the app.
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SignButton } from '@/components/buttons';
import { Figure } from '@/components/figure';
import { Glass } from '@/components/glass';
import { Scene } from '@/components/scene';
import { Figures, type FigureName } from '@/constants/art';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';

type Tile = { href: Href; figure: FigureName; title: string; text: string };

const TILES: Tile[] = [
  { href: '/map', figure: 'marker', title: 'Map', text: 'Every road, offline' },
  { href: '/sightings', figure: 'leopard', title: 'Sightings', text: 'Log it in three taps' },
  { href: '/plan', figure: 'truck', title: 'Plan a drive', text: 'Back before the gates close' },
  { href: '/birds', figure: 'hornbill', title: 'Birds', text: 'Your Kruger bird book' },
];

export default function HomeScreen() {
  const { wide, width, gutter } = useLayout();
  const tileWidth = wide ? undefined : (width - gutter * 2 - 14) / 2;

  return (
    <Scene
      scene="home"
      title="Kruger Sightings"
      intro="Plan a calm drive, log what you see, and be back before the gates close."
      action={<SignButton label="Take a look around" onPress={() => router.push('/map')} />}>
      <View style={styles.tiles}>
        {TILES.map((tile) => (
          <Pressable
            key={tile.title}
            accessibilityRole="link"
            onPress={() => router.push(tile.href)}
            style={({ pressed }) => [
              wide ? styles.tileWide : { width: tileWidth },
              pressed && styles.pressed,
            ]}>
            <Glass style={styles.tile}>
              {/* The figure stands a little proud of the glass. */}
              <Image source={Figures[tile.figure].still} style={styles.still} contentFit="contain" />
              <Text style={styles.tileTitle}>{tile.title}</Text>
              <Text style={styles.tileText}>{tile.text}</Text>
            </Glass>
          </Pressable>
        ))}
      </View>

      <Pressable
        accessibilityRole="link"
        onPress={() => router.push('/create')}
        style={({ pressed }) => [styles.create, pressed && styles.pressed]}>
        <Glass style={styles.createTile}>
          <View style={styles.createWords}>
            <Text style={styles.createTitle}>Keep the trip</Text>
            <Text style={styles.tileText}>
              Turn your photos and sightings into a hardcover book, a jigsaw or a painting.
            </Text>
          </View>
          <Image source={Figures.book.still} style={styles.book} contentFit="contain" />
        </Glass>
      </Pressable>

      <View style={styles.elephant}>
        <Figure name="elephant" size={wide ? 420 : Math.min(330, width - gutter * 2)} />
        <Text style={styles.hint}>Drag the elephant to turn it</Text>
      </View>

      <Text style={styles.promise}>
        Keep to the speed limit, give animals space, and never share where you saw a rhino or
        pangolin.
      </Text>
    </Scene>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 44, paddingTop: 30 },
  tileWide: { flex: 1, minWidth: 200 },
  tile: { flex: 1, padding: 18, paddingTop: 104 },
  still: { position: 'absolute', top: -46, left: 0, right: 0, height: 158 },
  tileTitle: { fontFamily: Fonts.bold, fontSize: 21, letterSpacing: -0.4, color: Colors.text },
  tileText: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
  pressed: { transform: [{ scale: 0.98 }] },
  create: { marginTop: 44 },
  createTile: { flexDirection: 'row', alignItems: 'center', padding: Spacing.lg, minHeight: 148 },
  createWords: { flex: 1, gap: Spacing.xs, paddingRight: 128, maxWidth: 620 },
  createTitle: { fontFamily: Fonts.display, fontSize: 28, letterSpacing: -0.8, color: Colors.text },
  book: { position: 'absolute', right: 0, top: -26, width: 156, height: 186 },
  elephant: { alignItems: 'center', marginTop: Spacing.lg },
  hint: { fontFamily: Fonts.medium, fontSize: 15, color: Colors.textSoft, marginTop: -18 },
  promise: {
    marginTop: 40,
    alignSelf: 'center',
    maxWidth: 460,
    textAlign: 'center',
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.textSoft,
  },
});
