// The Activities tab: plan a drive, play, and make books of your photos.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TopCorner } from '@/components/avatar';
import { BookCard, ColouringBookCard } from '@/components/book/book-card';
import { RoundButton } from '@/components/buttons';
import { Glass } from '@/components/glass';
import { ask } from '@/components/message';
import { OwnPhoto } from '@/components/photo';
import { Scene } from '@/components/scene';
import { Photos } from '@/constants/photos';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { craftName, craftRoute, crafts, removeCraft, type Craft } from '@/lib/crafts';
import { crosswords, isEvening } from '@/lib/crossword';
import { gateTimes } from '@/lib/gates';
import { sightings } from '@/lib/sightings';
import { dayKey } from '@/lib/trips';

// What the crossword tile says: how far today's is.
function useCrosswordLine() {
  const seen = sightings.use();
  const made = crosswords.use();
  const [now] = useState(() => Date.now());
  const today = dayKey(now);
  const mine = made.find((one) => one.day === today);
  if (mine) return mine.done ? 'Solved today' : 'Carry on with today’s';
  if (!seen.some((one) => dayKey(one.at) === today)) return 'From the animals you see today';
  return isEvening(now) ? 'Today’s is ready' : `Ready at ${gateTimes('camp', now).close}`;
}

export default function ActivitiesScreen() {
  const { wide } = useLayout();
  const started = crafts.use();
  const line = useCrosswordLine();

  return (
    <Scene scene="create" short title="Activities" intro="Plan a drive, play a game, or make a book of what you saw." corner={<TopCorner />}>
      <View style={[styles.pair, wide && styles.row]}>
        <Big image={Photos.zebra.source} title="Plan a drive" text="Start anywhere, leave when you like, and be back before the gates close." to="/plan" />
        <Big image={Photos.elephants.source} title="Your trips" text="All your photos, sorted into days, next to what you saw." to="/memories" />
      </View>

      <Heading text="Play" />
      <View style={styles.games}>
        <Game first image={require('@/assets/photos/crossword.webp')} title="Daily crossword" text={line} to="/crossword" />
        <Game image={require('@/assets/photos/jigsaw.webp')} title="Jigsaw" text="24 to 500 pieces" to={{ pathname: '/start', params: { kind: 'jigsaw' } }} />
        <Game image={require('@/assets/photos/paint.webp')} title="Paint by number" text="With numbers, or your own colours" to={{ pathname: '/start', params: { kind: 'paint' } }} />
      </View>

      {started.length ? <Heading text="Carry on" /> : null}
      <View style={styles.started}>
        {started.slice(0, 12).map((craft) => (
          <Started key={craft.id} craft={craft} />
        ))}
      </View>

      <Heading text="Make a book" />
      <View style={[styles.pair, wide && styles.row]}>
        <BookCard />
        <ColouringBookCard />
      </View>
    </Scene>
  );
}

const Heading = ({ text }: { text: string }) => (
  <Text accessibilityRole="header" style={styles.heading}>
    {text}
  </Text>
);

// The whole picture is the button.
type CardProps = { image: number; title: string; text: string; to: Href };
function Big({ image, title, text, to }: CardProps) {
  const { wide } = useLayout();
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${title}. ${text}`} onPress={() => router.navigate(to)} style={({ pressed }) => [styles.big, wide && styles.half, pressed && styles.pressed]}>
      <Image source={image} style={StyleSheet.absoluteFill} contentFit="cover" />
      <LinearGradient colors={['rgba(36,18,22,0)', 'rgba(36,18,22,0.45)', 'rgba(36,18,22,0.92)']} locations={[0.1, 0.5, 0.95]} style={StyleSheet.absoluteFill} />
      <View style={styles.bigWords}>
        <View style={styles.words}>
          <Text style={styles.bigTitle}>{title}</Text>
          <Text style={styles.text}>{text}</Text>
        </View>
        <View style={styles.arrow}>
          <Ionicons name="chevron-forward" size={26} color={Colors.ink} />
        </View>
      </View>
    </Pressable>
  );
}

function Game({ image, title, text, to, first }: CardProps & { first?: boolean }) {
  const { wide } = useLayout();
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${title}. ${text}`} onPress={() => router.push(to)} style={({ pressed }) => [styles.game, wide ? styles.quarter : first && styles.first, pressed && styles.pressed]}>
      <Image source={image} style={[styles.picture, first && !wide && styles.firstPicture]} contentFit="cover" />
      <View style={styles.gameWords}>
        <Text style={styles.name}>{title}</Text>
        <Text style={styles.small}>{text}</Text>
      </View>
    </Pressable>
  );
}

function Started({ craft }: { craft: Craft }) {
  const name = craftName(craft);
  const part = craft.total ? craft.done.length / craft.total : 0;
  return (
    <Glass radius={22} style={styles.one}>
      <Pressable accessibilityRole="link" accessibilityLabel={`Carry on with this ${name.toLowerCase()}`} onPress={() => router.push(craftRoute(craft))} style={styles.oneOpen}>
        {craft.photo ? <OwnPhoto name={craft.photo} style={styles.thumb} /> : <Image source={getSpecies(craft.species)?.photo} style={styles.thumb} contentFit="cover" />}
        <View style={styles.words}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.small}>{part >= 1 ? 'Finished' : `${Math.floor(part * 100)}% done`}</Text>
          <View style={styles.bar}>
            <View style={[styles.done, { width: `${part * 100}%` }]} />
          </View>
        </View>
      </Pressable>
      <RoundButton
        icon="trash-outline"
        label={`Delete this ${name.toLowerCase()}`}
        onPress={() => ask(`Delete this ${name.toLowerCase()}?`, 'You’ll lose how far you got.', 'Delete', () => removeCraft(craft.id))}
      />
    </Glass>
  );
}

const styles = StyleSheet.create({
  pair: { gap: 14 },
  row: { flexDirection: 'row' },
  big: { height: 216, justifyContent: 'flex-end', borderRadius: 28, overflow: 'hidden', padding: 20, backgroundColor: Colors.sheet },
  half: { flex: 1, height: 280 },
  pressed: { transform: [{ scale: 0.98 }] },
  bigWords: { flexDirection: 'row', alignItems: 'flex-end', gap: 14 },
  words: { flex: 1 },
  bigTitle: { fontFamily: Fonts.display, fontSize: 29, lineHeight: 36, letterSpacing: -0.9, color: Colors.text },
  arrow: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.sign },
  text: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 22, color: Colors.text },
  heading: { marginTop: Spacing.xl, marginBottom: 14, fontFamily: Fonts.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.5, color: Colors.text },
  games: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  // Two to a row: a bit less than half, then stretched to fill it.
  game: { flexGrow: 1, flexBasis: '44%', borderRadius: 24, overflow: 'hidden', backgroundColor: 'rgba(70,42,51,0.94)' },
  quarter: { flexBasis: '30%' },
  first: { flexBasis: '100%' },
  firstPicture: { aspectRatio: 2.2 },
  picture: { width: '100%', aspectRatio: 1.3 },
  gameWords: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14 },
  name: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 23, letterSpacing: -0.3, color: Colors.text },
  small: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  started: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  one: { flexDirection: 'row', alignItems: 'center', padding: 10, paddingRight: 12, gap: 12, flexGrow: 1, flexBasis: 270 },
  oneOpen: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  thumb: { width: 76, height: 68, borderRadius: 14 },
  bar: { marginTop: 7, height: 5, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.2)' },
  done: { height: 5, borderRadius: 3, backgroundColor: Colors.sign },
});
