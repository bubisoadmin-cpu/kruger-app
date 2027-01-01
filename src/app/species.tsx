// One animal or bird, like a page in an encyclopedia: photo, how to know it, facts, footprint,
// what it could be mistaken for, and your sightings.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';

import { AlikeList } from '@/components/alike-list';
import { SideBySide, SignButton } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { SpeciesPhotos } from '@/components/species-photos';
import { TopBar } from '@/components/top-bar';
import { Track } from '@/components/track';
import { alikeOf } from '@/constants/alike';
import { FACTS } from '@/constants/facts';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { trackOf } from '@/constants/tracks';
import { useLayout } from '@/hooks/use-layout';
import { startSighting } from '@/lib/log-photo';
import { setTick, useSeen, useTicked } from '@/lib/life-list';
import { ago, sightings } from '@/lib/sightings';

export default function SpeciesScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { insets, wide, gutter } = useLayout();
  const species = getSpecies(id);
  const seen = useSeen().has(id ?? '');
  const ticked = useTicked(id ?? '');
  const mine = sightings.use().filter((item) => item.species === id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/field-guide'));
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.y);
  });

  if (!species) {
    return (
      <View style={[styles.screen, { padding: gutter, paddingTop: insets.top + Spacing.lg, gap: Spacing.lg }]}>
        <Text style={styles.text}>That animal isn’t in the Field Guide.</Text>
        <SignButton label="Go back" onPress={back} />
      </View>
    );
  }
  const alike = alikeOf(species.id);
  const facts = FACTS[species.id];
  const track = trackOf(species.id);
  const bird = species.kind === 'bird';
  // The key starts the next animal at its first photo.
  const photo = <SpeciesPhotos key={`photos ${species.id}`} species={species} style={wide ? styles.photoWide : styles.photo} />;

  return (
    <View style={[styles.screen, wide && styles.columns]}>
      <Dusk />
      <TopBar home="/field-guide" most={9999} scroll={scroll} from={wide ? 1e6 : 250} />
      {wide ? photo : null}
      {/* The key starts the next animal at the top of its page. */}
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} key={species.id} style={styles.scroll} contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xl }}>
        {wide ? null : photo}
        <View style={[styles.content, { paddingHorizontal: gutter }, wide && styles.contentWide]}>
          <Text accessibilityRole="header" style={styles.name}>
            {species.name}
          </Text>
          <Text style={styles.latin}>{species.latin}</Text>
          <Text style={styles.clue}>{species.clue}</Text>
          {species.size ? <Size cm={species.size} /> : null}

          <View style={styles.buttons}><SideBySide>
            <SignButton icon="camera" label="Add a sighting" onPress={() => startSighting(species.id)} />
            {mine.length ? null : (
              <SignButton
                quiet
                icon={seen ? 'checkmark-circle' : 'ellipse-outline'}
                label={seen ? 'Seen' : 'I’ve seen it before'}
                onPress={() => setTick(species.id, !ticked)}
              />
            )}
          </SideBySide></View>

          {facts ? (
            <View style={styles.facts}>
              <Fact icon="restaurant" label="Eats" text={facts.eats} />
              <Fact icon="leaf" label="Habitat" text={facts.home} />
              <Fact icon="barbell" label="Weighs" text={facts.weight} />
              <Fact icon="hourglass" label="Lives for" text={facts.age} />
              <Fact icon={bird ? 'egg' : 'heart'} label={bird ? 'Eggs' : 'Babies'} text={facts.young} />
              <Fact icon="bulb" label="Good to know" text={facts.more} />
            </View>
          ) : null}

          <View style={styles.block}>
            <Text accessibilityRole="header" style={styles.heading}>
              Footprint
            </Text>
            <View style={styles.track}>
              <Track kind={track.kind} />
              <Text style={[styles.text, styles.trackText]}>{track.look}</Text>
            </View>
          </View>

          <View style={styles.block}>
            <Text accessibilityRole="header" style={styles.heading}>
              Could also be mistaken for
            </Text>
            {alike.length ? <AlikeList list={alike} /> : <Text style={styles.text}>Nothing else in Kruger looks much like it.</Text>}
          </View>

          {mine.length ? (
            <View style={styles.block}>
              <Text accessibilityRole="header" style={styles.heading}>
                Your sightings
              </Text>
              {mine.slice(0, 10).map((item) => (
                <Pressable key={item.id} accessibilityRole="link" onPress={() => router.push({ pathname: '/sighting', params: { id: item.id } })} style={({ pressed }) => [styles.mine, pressed && { opacity: 0.7 }]}>
                  <Text style={[styles.text, styles.mineText]}>
                    {ago(item.at)}
                    {item.place ? `, ${item.place}` : ''}
                  </Text>
                  <Ionicons name="chevron-forward" size={20} color={Colors.sign} />
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      </Animated.ScrollView>
    </View>
  );
}

type IconName = React.ComponentProps<typeof Ionicons>['name'];
// Leaves the line out when we found no good source for that fact.
function Fact({ icon, label, text }: { icon: IconName; label: string; text?: string }) {
  if (!text) return null;
  return (
    <View style={styles.fact}>
      <Ionicons name={icon} size={20} color={Colors.sign} style={styles.factIcon} />
      <View style={{ flex: 1 }}>
        <Text style={styles.factLabel}>{label}</Text>
        <Text style={styles.factText}>{text}</Text>
      </View>
    </View>
  );
}

// Shows the length next to a bird people know wherever they come from.
const KNOWN = [
  { name: 'a house sparrow', cm: 15 },
  { name: 'a pigeon', cm: 33 },
  { name: 'a crow', cm: 47 },
  { name: 'a goose', cm: 85 },
];
function Size({ cm }: { cm: number }) {
  const known = KNOWN.reduce((a, b) => (Math.abs(Math.log(cm / b.cm)) < Math.abs(Math.log(cm / a.cm)) ? b : a));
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
  mine: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  mineText: { flex: 1 },
  screen: { flex: 1, backgroundColor: Colors.ground },
  columns: { flexDirection: 'row' },
  photo: { width: '100%', aspectRatio: 1.2 },
  photoWide: { flex: 1.1, height: '100%' },
  scroll: { flex: 1 },
  content: { paddingTop: Spacing.lg },
  contentWide: { maxWidth: 680 },
  name: { fontFamily: Fonts.display, fontSize: 38, lineHeight: 41, letterSpacing: -1.2, color: Colors.text },
  latin: { marginTop: 4, fontFamily: Fonts.italic, fontSize: 17, lineHeight: 23, color: Colors.textSoft },
  clue: { marginTop: Spacing.md, fontFamily: Fonts.body, fontSize: 19, lineHeight: 28, color: Colors.text },
  size: { marginTop: Spacing.sm, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: Spacing.lg },
  block: { marginTop: 36, gap: 6 },
  heading: { marginBottom: 6, fontFamily: Fonts.bold, fontSize: 21, letterSpacing: -0.4, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 24, color: Colors.textSoft },
  facts: { marginTop: 22 },
  fact: { flexDirection: 'row', gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  factIcon: { width: 24, marginTop: 2, textAlign: 'center' },
  factLabel: { fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  factText: { fontFamily: Fonts.medium, fontSize: 17, lineHeight: 24, color: Colors.text },
  track: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  trackText: { flex: 1, color: Colors.text, fontSize: 17 },
});
