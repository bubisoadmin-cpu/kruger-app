// One animal or bird: photo, how to know it, what it is easily mixed up with, and your sightings.
import { Image } from 'expo-image';
import { openURL } from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { RoundButton, SignButton } from '@/components/buttons';
import { getSpecies, type Species } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { setTick, useSeen, useTicked } from '@/lib/life-list';
import { ago, sightings } from '@/lib/sightings';

export default function SpeciesScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { insets, wide, gutter, height } = useLayout();
  const species = getSpecies(id);
  const seen = useSeen().has(id ?? '');
  const ticked = useTicked(id ?? '');
  const mine = sightings.use().filter((item) => item.species === id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/birds'));

  if (!species) {
    return (
      <View style={[styles.screen, { padding: gutter, paddingTop: insets.top + Spacing.lg, gap: Spacing.lg }]}>
        <Text style={styles.text}>That animal isn’t in the book.</Text>
        <SignButton label="Go back" onPress={back} />
      </View>
    );
  }
  const like = getSpecies(species.like);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xl }}>
      <View style={wide ? styles.columns : null}>
        <Image
          source={species.photo}
          style={wide ? [styles.photoWide, { height }] : styles.photo}
          contentFit="cover"
          transition={100}
        />
        <View style={[styles.content, { paddingHorizontal: gutter }, wide && styles.contentWide]}>
          <Text accessibilityRole="header" style={styles.name}>
            {species.name}
          </Text>
          <Text style={styles.latin}>{species.latin}</Text>
          <Text style={styles.clue}>{species.clue}</Text>
          {species.size ? <Size cm={species.size} /> : null}

          <View style={styles.buttons}>
            <SignButton icon="add" label="Log a sighting" onPress={() => router.push({ pathname: '/log', params: { species: species.id } })} />
            {mine.length ? null : (
              <SignButton
                quiet
                icon={seen ? 'checkmark-circle' : 'ellipse-outline'}
                label={seen ? 'Seen' : 'I’ve seen it before'}
                onPress={() => setTick(species.id, !ticked)}
              />
            )}
          </View>

          {like ? (
            <View style={styles.block}>
              <Text accessibilityRole="header" style={styles.heading}>
                Easily mixed up with
              </Text>
              <View style={styles.pair}>
                <Half species={species} />
                <Half species={like} link />
              </View>
            </View>
          ) : null}

          {mine.length ? (
            <View style={styles.block}>
              <Text accessibilityRole="header" style={styles.heading}>
                Your sightings
              </Text>
              {mine.slice(0, 10).map((item) => (
                <Text key={item.id} style={styles.text}>
                  {ago(item.at)}
                  {item.place ? `, ${item.place}` : ''}
                </Text>
              ))}
            </View>
          ) : null}

          <Pressable accessibilityRole="link" onPress={() => openURL(`https://www.inaturalist.org/photos/${species.photoId}`)}>
            <Text style={styles.credit}>Photo: {species.by}, iNaturalist. Cropped.</Text>
          </Pressable>
        </View>
      </View>
      <View style={[styles.back, { top: insets.top + Spacing.md, left: gutter }]}>
        <RoundButton icon="chevron-back" label="Back" onPress={back} />
      </View>
    </ScrollView>
  );
}

function Half({ species, link }: { species: Species; link?: boolean }) {
  return (
    <Pressable
      disabled={!link}
      accessibilityRole={link ? 'link' : undefined}
      onPress={() => router.push({ pathname: '/species', params: { id: species.id } })}
      style={styles.half}>
      <Image source={species.photo} style={styles.halfPhoto} contentFit="cover" />
      <Text style={[styles.halfName, link && { color: Colors.sign }]}>{species.name}</Text>
      <Text style={styles.halfText}>{species.clue}</Text>
    </Pressable>
  );
}

// Shows the length next to a bird everyone in South Africa knows.
function Size({ cm }: { cm: number }) {
  const known = cm < 24 ? { name: 'a house sparrow', cm: 15 } : cm < 75 ? { name: 'a hadeda', cm: 76 } : { name: 'a hadeda', cm: 76 };
  const times = cm / known.cm;
  const words =
    times > 0.85 && times < 1.18
      ? `about as long as ${known.name}`
      : times < 0.4
        ? `about a third the length of ${known.name}`
        : times < 0.6
          ? `about half the length of ${known.name}`
          : times < 1
            ? `a bit shorter than ${known.name}`
            : times < 1.4
              ? `a bit longer than ${known.name}`
              : `${times.toFixed(1).replace('.0', '')} times the length of ${known.name}`;
  return (
    <Text style={styles.size}>
      {cm} cm, {words}
    </Text>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#1B1518' },
  columns: { flexDirection: 'row' },
  photo: { width: '100%', aspectRatio: 1 },
  photoWide: { flex: 1.1 },
  content: { paddingTop: Spacing.lg },
  contentWide: { flex: 1, justifyContent: 'center', maxWidth: 680 },
  back: { position: 'absolute' },
  name: { fontFamily: Fonts.display, fontSize: 38, lineHeight: 41, letterSpacing: -1.2, color: Colors.text },
  latin: { marginTop: 4, fontFamily: Fonts.italic, fontSize: 17, lineHeight: 23, color: Colors.textSoft },
  clue: { marginTop: Spacing.md, fontFamily: Fonts.body, fontSize: 19, lineHeight: 28, color: Colors.text },
  size: { marginTop: Spacing.sm, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: Spacing.lg },
  block: { marginTop: 36, gap: 6 },
  heading: { marginBottom: 6, fontFamily: Fonts.bold, fontSize: 21, letterSpacing: -0.4, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 24, color: Colors.textSoft },
  pair: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  halfPhoto: { width: '100%', aspectRatio: 1, borderRadius: 18 },
  halfName: { marginTop: 10, fontFamily: Fonts.bold, fontSize: 16, lineHeight: 20, color: Colors.text },
  halfText: { marginTop: 4, fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
  credit: { marginTop: 36, fontFamily: Fonts.body, fontSize: 14, lineHeight: 20, color: Colors.textSoft },
});
