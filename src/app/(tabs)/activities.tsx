// Games to play, and books to make of what you saw.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BookCard, ColouringBookCard } from '@/components/book/book-card';
import { RoundButton } from '@/components/buttons';
import { Glass } from '@/components/glass';
import { ask } from '@/components/message';
import { OwnPhoto } from '@/components/photo';
import { Scene } from '@/components/scene';
import { Photos } from '@/constants/photos';
import { PRICES } from '@/constants/prices';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { basket, countIn } from '@/lib/basket';
import { craftName, craftRoute, crafts, removeCraft, type Craft } from '@/lib/crafts';
import { crosswords, isEvening } from '@/lib/crossword';
import { gateTimes } from '@/lib/gates';
import { rand } from '@/lib/rand';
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
  const count = countIn(basket.use());

  return (
    <Scene scene="create" tiny title="Games and books">
      <View style={styles.games}>
        <Game image={require('@/assets/photos/crossword.webp')} title="Daily crossword" text={line} to="/crossword" />
        <Game image={Photos.zebra.source} title="Daily quiz" text="Three questions" to="/quiz" />
        <Game image={require('@/assets/photos/jigsaw.webp')} title="Jigsaw" text="24 to 500 pieces" to={{ pathname: '/start', params: { kind: 'jigsaw' } }} />
        <Game image={require('@/assets/photos/paint.webp')} title="Paint by number" text="Or your own colours" to={{ pathname: '/start', params: { kind: 'paint' } }} />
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

      <Pressable accessibilityRole="link" onPress={() => router.push('/shop')} style={({ pressed }) => [styles.shop, pressed && styles.pressed]}>
        <Ionicons name="gift-outline" size={28} color={Colors.sign} />
        <View style={styles.words}>
          <Text style={styles.name}>Have it printed</Text>
          <Text style={styles.small}>{count ? `${count} in your basket` : `Puzzles and books to your door, from ${rand(PRICES.jigsaw[0].price)}`}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={Colors.textSoft} />
      </Pressable>
    </Scene>
  );
}

const Heading = ({ text }: { text: string }) => (
  <Text accessibilityRole="header" style={styles.heading}>
    {text}
  </Text>
);

type GameProps = { image: number; title: string; text: string; to: Href };
function Game({ image, title, text, to }: GameProps) {
  const { wide } = useLayout();
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${title}. ${text}`} onPress={() => router.push(to)} style={({ pressed }) => [styles.game, wide && styles.quarter, pressed && styles.pressed]}>
      <Image source={image} style={styles.picture} contentFit="cover" />
      <Text style={styles.name}>{title}</Text>
      <Text style={styles.small}>{text}</Text>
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
  pressed: { transform: [{ scale: 0.98 }] },
  words: { flex: 1 },
  heading: { marginTop: Spacing.xl, marginBottom: 14, fontFamily: Fonts.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.5, color: Colors.text },
  games: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, rowGap: 22 },
  // Two to a row: a bit less than half, then stretched to fill it.
  game: { flexGrow: 1, flexBasis: '44%' },
  quarter: { flexBasis: '22%' },
  picture: { width: '100%', aspectRatio: 1.3, marginBottom: 9, borderRadius: 18, backgroundColor: 'rgba(70,42,51,0.94)' },
  name: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 23, letterSpacing: -0.3, color: Colors.text },
  small: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  started: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  shop: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 14, minHeight: 76, paddingHorizontal: 20, borderRadius: 20, backgroundColor: Colors.panel },
  one: { flexDirection: 'row', alignItems: 'center', padding: 10, paddingRight: 12, gap: 12, flexGrow: 1, flexBasis: 270 },
  oneOpen: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  thumb: { width: 76, height: 68, borderRadius: 14 },
  bar: { marginTop: 7, height: 5, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.2)' },
  done: { height: 5, borderRadius: 3, backgroundColor: Colors.sign },
});
