// The home screen: a leopard, and a photo tile for each part of the app.
import { Image } from 'expo-image';
import { router, useIsFocused, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MeButton } from '@/components/avatar';
import { SignButton } from '@/components/buttons';
import { Glass } from '@/components/glass';
import { PhotoStrip } from '@/components/photo-strip';
import { Scene } from '@/components/scene';
import { Photos, type PhotoName } from '@/constants/photos';
import { Colors, Fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { welcomed } from '@/lib/settings';

type Tile = { href: Href; photo: PhotoName; title: string; text: string };

const TILES: Tile[] = [
  { href: '/map', photo: 'skukuza', title: 'Map', text: 'Find the way, offline' },
  { href: '/sightings', photo: 'lion', title: 'Sightings', text: 'What you’ve seen' },
  { href: '/plan', photo: 'giraffe', title: 'Plan a drive', text: 'What to see, where' },
  { href: '/birds', photo: 'hornbill', title: 'Birds', text: 'Which one is it?' },
];

export default function HomeScreen() {
  const { wide, width, gutter } = useLayout();
  const tileWidth = wide ? undefined : (width - gutter * 2 - 12) / 2;

  // The very first time: say hello.
  const isFocused = useIsFocused();
  useEffect(() => {
    let here = isFocused;
    welcomed.settled().then(() => {
      if (here && !welcomed.get()) router.replace('/welcome');
    });
    return () => {
      here = false;
    };
  }, [isFocused]);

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
      intro="Find your way, remember what you see, and be back before the gates close."
      corner={<View style={styles.corner}><MeButton /></View>}
      cornerAlways
      action={
        <View style={styles.actions}>
          <SignButton wide={!wide} icon="search" label="Where do you want to go?" onPress={() => router.push('/search')} />
          <SignButton wide={!wide} quiet icon="help-circle-outline" label="First time in Kruger?" onPress={() => router.push('/guide')} />
        </View>
      }>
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

      <View style={wide ? styles.pair : null}>
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push('/bingo')}
        style={({ pressed }) => [styles.create, wide && styles.half, pressed && styles.pressed]}>
        <Image source={Photos.zebra.source} style={StyleSheet.absoluteFill} contentFit="cover" />
        <Glass radius={18} style={styles.caption}>
          <Text style={styles.createTitle}>Safari bingo</Text>
          <Text style={styles.tileText}>36 animals, a new board every day. Who in the car wins?</Text>
        </Glass>
      </Pressable>
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push('/create')}
        style={({ pressed }) => [styles.create, wide && styles.half, pressed && styles.pressed]}>
        <Image source={Photos.elephants.source} style={StyleSheet.absoluteFill} contentFit="cover" />
        <Glass radius={18} style={styles.caption}>
          <Text style={styles.createTitle}>Keep the trip</Text>
          <Text style={styles.tileText}>
            Turn your photos and sightings into an album, a jigsaw or a painting.
          </Text>
        </Glass>
      </Pressable>
      </View>

      <PhotoStrip
        heading="Who you might meet"
        photos={['cheetah', 'wilddog', 'zebra', 'elephant', 'kudu', 'fisheagle', 'drinking', 'roller']}
      />

      <Text style={styles.promise}>
        Keep to the speed limit, give animals space, and never share where you saw a rhino or
        pangolin.
      </Text>
    </Scene>
  );
}

const styles = StyleSheet.create({
  actions: { flex: 1, gap: 10, alignItems: 'flex-start' },
  corner: { flex: 1, alignItems: 'flex-end' },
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
  pair: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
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
});
