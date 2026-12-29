// The home screen: a leopard, and a photo tile for each part of the app.
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SignButton } from '@/components/buttons';
import { Glass } from '@/components/glass';
import { PhotoStrip } from '@/components/photo-strip';
import { Scene } from '@/components/scene';
import { Photos, type PhotoName } from '@/constants/photos';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';

type Tile = { href: Href; photo: PhotoName; title: string; text: string };

const TILES: Tile[] = [
  { href: '/map', photo: 'skukuza', title: 'Map', text: 'Every road, offline' },
  { href: '/sightings', photo: 'lion', title: 'Sightings', text: 'Log it in three taps' },
  { href: '/plan', photo: 'giraffe', title: 'Plan a drive', text: 'Home on time' },
  { href: '/birds', photo: 'hornbill', title: 'Birds', text: 'Tick off each one' },
];

export default function HomeScreen() {
  const { wide, width, gutter } = useLayout();
  const tileWidth = wide ? undefined : (width - gutter * 2 - 12) / 2;

  useEffect(() => {
    // Get the next screen ready while this one is being looked at, so it opens at once.
    const timer = setTimeout(() => router.prefetch('/map'), 900);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Scene
      scene="home"
      tall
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
              styles.tile,
              wide ? styles.tileWide : { width: tileWidth },
              pressed && styles.pressed,
            ]}>
            <Image
              source={Photos[tile.photo].source}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
            <Glass radius={18} style={styles.caption}>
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
        <Image source={Photos.elephants.source} style={StyleSheet.absoluteFill} contentFit="cover" />
        <Glass radius={18} style={styles.caption}>
          <Text style={styles.createTitle}>Keep the trip</Text>
          <Text style={styles.tileText}>
            Turn your photos and sightings into a hardcover book, a jigsaw or a painting.
          </Text>
        </Glass>
      </Pressable>

      <PhotoStrip
        heading="Who you might meet"
        photos={['cheetah', 'wilddog', 'zebra', 'elephant', 'kudu', 'fisheagle', 'drinking', 'roller']}
      />

      <Text style={styles.promise}>
        Keep to the speed limit, give animals space, and never share where you saw a rhino or
        pangolin.
      </Text>
      <Pressable accessibilityRole="link" onPress={() => router.push('/credits')} hitSlop={8}>
        <Text style={styles.credits}>Photo and map credits</Text>
      </Pressable>
    </Scene>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    height: 212,
    borderRadius: 26,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    padding: 8,
    backgroundColor: Colors.night,
  },
  tileWide: { flex: 1, height: 264 },
  caption: { paddingHorizontal: 12, paddingTop: 11, paddingBottom: 8 },
  tileTitle: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 24, letterSpacing: -0.3, color: Colors.text },
  tileText: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  pressed: { transform: [{ scale: 0.98 }] },
  create: {
    marginTop: 12,
    height: 300,
    borderRadius: 26,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    padding: 8,
    backgroundColor: Colors.night,
  },
  createTitle: { fontFamily: Fonts.display, fontSize: 26, lineHeight: 31, letterSpacing: -0.8, color: Colors.text },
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
  credits: {
    marginTop: Spacing.md,
    textAlign: 'center',
    fontFamily: Fonts.medium,
    fontSize: 15,
    color: Colors.sign,
  },
});
