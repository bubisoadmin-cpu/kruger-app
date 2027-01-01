// Who took each photo. The photo licence asks for this, so keep it easy to find.
import { Image } from 'expo-image';
import { openURL } from 'expo-linking';
import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { TopBar, useTop } from '@/components/top-bar';
import { DRAWING_CREDITS } from '@/constants/drawing-credits';
import { FIGURES } from '@/constants/figures';
import { Heroes, Photos, Scenes, type Photo } from '@/constants/photos';
import { SAMPLE_PHOTOS } from '@/constants/samples';
import { getSpecies, SPECIES } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useDrawingPictures } from '@/hooks/use-drawing-pictures';
import { useLayout } from '@/hooks/use-layout';
import { useMorePhotos } from '@/hooks/use-species-photos';
import { isPacked, type Source } from '@/lib/unpack';

type Credit = Omit<Photo, 'source'> & { source?: Source; drawing?: string };
const ALL: Credit[] = [
  ...Heroes.map(({ tall, label, by, id }) => ({ source: tall, label, by, id })),
  ...Object.values(Scenes).map(({ tall, ...rest }) => ({ ...rest, source: tall })),
  ...Object.values(Photos),
  ...Object.entries(FIGURES).flatMap(([id, { source, by, photoId }]) => (by && photoId ? [{ source, label: `${getSpecies(id)?.name} on the map`, by, id: photoId }] : [])),
  ...SPECIES.map((species) => ({ source: species.photo, label: species.name, by: species.by, id: species.photoId })),
  { source: require('@/assets/drawings/roller-photo.webp'), label: 'Drawing of the roller', by: 'Alan Manson', id: 334125393 },
  ...Object.entries(DRAWING_CREDITS).map(([id, credit]) => ({ drawing: id, label: `Photo behind the drawing: ${getSpecies(id)?.name}`, ...credit })),
  ...Object.values(SAMPLE_PHOTOS).map(({ source, by, id }) => ({ source, label: 'Sample trips', by, id })),
];

export default function CreditsScreen() {
  const { insets, gutter } = useLayout();
  const top = useTop();
  const drawings = useDrawingPictures(true);
  const more = useMorePhotos();
  const all = useMemo(
    () => [...ALL, ...Object.entries(more ?? {}).flatMap(([id, photos]) => photos.map(({ photo, by, photoId }): Credit => ({ source: isPacked(photo) ? undefined : photo, label: `${getSpecies(id)?.name}, another photo`, by, id: photoId })))],
    [more],
  );
  return (
    <View style={styles.screen}>
    <TopBar most={680} home="/settings" />
    <FlatList
      data={all}
      extraData={drawings}
      keyExtractor={(photo, index) => `${photo.id}-${index}`}
      initialNumToRender={12}
      contentContainerStyle={{
        paddingTop: top,
        paddingBottom: insets.bottom + Spacing.xl,
        paddingHorizontal: gutter,
      }}
      ListHeaderComponent={
      <View style={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          Credits
        </Text>
        <Text style={styles.text}>
          Thank you to the people who took these photos in and around Kruger and shared them on
          iNaturalist. We cropped them, adjusted their size, added a strip of plain sky to one, cut the animals on
          the map out of them, and made the jigsaw and
          paint-by-number pictures from two of them.
        </Text>
        <Pressable
          accessibilityRole="link"
          onPress={() => openURL('https://creativecommons.org/licenses/by/4.0/')}>
          <Text style={styles.link}>Used under the CC BY 4.0 licence, and a few under CC0</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.heading}>
          The map
        </Text>
        <Text style={styles.text}>
          Roads, camps and waterholes: © OpenStreetMap contributors and Overture Maps Foundation,
          shared under the Open Database Licence. Satellite picture: contains modified Copernicus
          Sentinel data 2026. How likely an animal is on each road comes from visitors’ records on
          iNaturalist.
        </Text>
        <Pressable accessibilityRole="link" onPress={() => openURL('https://www.openstreetmap.org/copyright')}>
          <Text style={styles.link}>About OpenStreetMap’s licence</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.heading}>
          The facts
        </Text>
        <Text style={styles.text}>
          What each animal eats, where it lives, its weight, age and young were checked against
          reference sites. The main ones are Wikipedia, Animal Diversity Web, Birds of the World,
          The Peregrine Fund, The Owl Pages, BirdLife, SANBI, krugerpark.co.za and the fact sheets of
          zoos. Where they differ we show the whole range. A fact with no good source is left out.
        </Text>
        <Text accessibilityRole="header" style={styles.heading}>
          The colouring books
        </Text>
        <Text style={styles.text}>
          The animals were drawn for this app over photos of the people named below, with the drawing programme Stable
          Diffusion XL, and then made into clean lines. The clouds, trees, grass and water are our own.
        </Text>
        <Text accessibilityRole="header" style={styles.heading}>
          The badges
        </Text>
        <Text style={styles.text}>
          The medals are our own. The small picture in the middle of each comes from Material Design Icons by Pictogrammers,
          used under the Apache 2.0 licence.
        </Text>
        <Text accessibilityRole="header" style={styles.heading}>
          The footprints
        </Text>
        <Text style={styles.text}>
          Our own drawings. They show the shape of the foot, not its size. Animals with the same kind
          of foot share a drawing.
        </Text>
      </View>
      }
      renderItem={({ item: photo }) => (
          <Pressable
            accessibilityRole={photo.id ? 'link' : undefined}
            disabled={!photo.id}
            onPress={() => openURL(`https://www.inaturalist.org/photos/${photo.id}`)}
            style={[styles.content, styles.row]}>
            <Image source={photo.drawing ? drawings[photo.drawing] : photo.source} style={styles.thumb} contentFit="cover" />
            <View style={styles.words}>
              <Text style={styles.name}>{photo.label}</Text>
              <Text style={styles.by}>{photo.by}</Text>
            </View>
          </Pressable>
      )}
    />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ground },
  content: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  corner: { flexDirection: 'row', marginBottom: Spacing.lg },
  title: { fontFamily: Fonts.display, fontSize: 42, letterSpacing: -1.3, color: Colors.text },
  text: { marginTop: Spacing.sm, fontFamily: Fonts.body, fontSize: 17, lineHeight: 25, color: Colors.textSoft },
  link: { paddingVertical: Spacing.md, fontFamily: Fonts.medium, fontSize: 16, color: Colors.sign },
  heading: { marginTop: Spacing.md, fontFamily: Fonts.bold, fontSize: 22, lineHeight: 28, color: Colors.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.hairline,
  },
  thumb: { width: 72, height: 54, borderRadius: 10 },
  words: { flex: 1 },
  name: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, color: Colors.text },
  by: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
});
