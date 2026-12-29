// Safari bingo: today's board, and how everyone on this phone is doing.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar, TopCorner } from '@/components/avatar';
import { Chip, RoundButton, SignButton } from '@/components/buttons';
import { ExampleTag } from '@/components/example-tag';
import { Glass } from '@/components/glass';
import { Scene } from '@/components/scene';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { people, useMe } from '@/lib/accounts';
import { boardFor, FULL_POINTS, LINE_POINTS, parkDay, pointsIn, sawIt, scoreFor, SIDE, type Span } from '@/lib/bingo';
import { EXAMPLE_PLAYERS, examplesOn, hasExamples } from '@/lib/examples';
import { buzz } from '@/lib/buzz';
import { clock, removeSighting, sightings, type Sighting } from '@/lib/sightings';
import { readFor } from '@/lib/store';

const GAP = 4;
const SPANS: { span: Span; label: string }[] = [
  { span: 'today', label: 'Today' },
  { span: 'week', label: 'Last 7 days' },
  { span: 'ever', label: 'All time' },
];

export default function BingoScreen() {
  const { width, gutter, wide, barSpace } = useLayout();
  const mine = sightings.use();
  const [day, setDay] = useState(() => parkDay());
  const [picked, setPicked] = useState<string>();

  // A new board at midnight.
  useEffect(() => {
    const timer = setInterval(() => setDay(parkDay()), 30000);
    return () => clearInterval(timer);
  }, []);

  const today = useMemo(() => mine.filter((item) => parkDay(item.at) === day), [mine, day]);
  const board = boardFor(day);
  const score = useMemo(() => scoreFor(day, new Set(today.map((item) => item.species))), [day, today]);
  const inLine = useMemo(() => new Set(score.lines.flat()), [score]);
  const across = wide ? 540 : Math.min(width, 640) - gutter * 2;
  const size = Math.floor((across - GAP * (SIDE - 1)) / SIDE);
  const pick = useCallback((id: string) => setPicked((old) => (old === id ? undefined : id)), []);

  return (
    <View style={styles.screen}>
      <Scene
        scene="sightings"
        tiny
        title="Safari bingo"
        intro="Tap an animal when you see it. New board every day."
        corner={<TopCorner />}>
        <View style={wide ? styles.columns : null}>
          <View style={{ width: across }}>
            <View style={styles.score}>
              <Fact number={score.points} label={score.points === 1 ? 'point' : 'points'} />
              <Fact number={score.count} label="of 36 seen" />
              <Fact number={score.lines.length} label={score.lines.length === 1 ? 'full line' : 'full lines'} />
            </View>
            <View style={styles.board}>
              {board.map((id, index) => (
                <Square key={id} id={id} size={size} seen={score.squares[index]} line={inLine.has(index)} picked={picked === id} onPick={pick} />
              ))}
            </View>
            <Text style={styles.rules}>
              1 point for each animal, {LINE_POINTS} more for a full line across, down or corner to corner, and {FULL_POINTS} more
              for the whole board. Anything you log in Sightings today counts too.
            </Text>
          </View>
          <Leaderboard mine={mine} />
        </View>
        {/* Room for the card that opens when you tap a square. */}
        {picked && !wide ? <View style={{ height: 170 }} /> : null}
      </Scene>
      {picked ? (
        <View style={[styles.cardPlace, { bottom: barSpace + 8, paddingHorizontal: wide ? 48 : 14 }]}>
          <Card id={picked} seen={today.find((item) => item.species === picked)} onClose={() => setPicked(undefined)} />
        </View>
      ) : null}
    </View>
  );
}

const Fact = ({ number, label }: { number: number; label: string }) => (
  <View style={styles.fact}>
    <Text style={styles.number}>{number}</Text>
    <Text style={styles.factLabel}>{label}</Text>
  </View>
);

type SquareProps = { id: string; size: number; seen: boolean; line: boolean; picked: boolean; onPick: (id: string) => void };
const Square = memo(function Square({ id, size, seen, line, picked, onPick }: SquareProps) {
  const species = getSpecies(id)!;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: picked }}
      accessibilityLabel={seen ? `${species.name}, seen` : species.name}
      onPress={() => onPick(id)}
      style={({ pressed }) => [styles.square, { width: size, height: size }, pressed && styles.pressed]}>
      <Image source={species.photo} style={[StyleSheet.absoluteFill, seen && styles.seenPhoto]} contentFit="cover" />
      {seen ? (
        <View style={[StyleSheet.absoluteFill, styles.seen, line && styles.inLine]}>
          <Ionicons name="checkmark-sharp" size={size * 0.62} color={line ? Colors.ink : Colors.sign} />
        </View>
      ) : null}
      {picked ? <View style={[StyleSheet.absoluteFill, styles.picked]} /> : null}
    </Pressable>
  );
});

function Card({ id, seen, onClose }: { id: string; seen?: Sighting; onClose: () => void }) {
  const species = getSpecies(id)!;
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Pressable accessibilityRole="link" accessibilityLabel={`About the ${species.name}`} onPress={() => router.push({ pathname: '/species', params: { id } })}>
          <Image source={species.photo} style={styles.cardPhoto} contentFit="cover" />
        </Pressable>
        <View style={styles.words}>
          <Text style={styles.cardName}>{species.name}</Text>
          <Text numberOfLines={3} style={styles.text}>
            {seen ? `Seen at ${clock(seen.at)}${seen.place ? `, ${seen.place}` : ''}.` : species.clue}
          </Text>
        </View>
        <RoundButton icon="close" label="Close" onPress={onClose} />
      </View>
      <View style={styles.cardButtons}>
        {seen ? (
          <SignButton quiet icon="arrow-undo" label="Undo" onPress={() => removeSighting(seen.id)} />
        ) : (
          <>
            <SignButton
              icon="checkmark"
              label="I saw it"
              onPress={() => {
                sawIt(id);
                buzz('done');
              }}
            />
            <SignButton quiet label="Add details" onPress={() => router.push({ pathname: '/log', params: { species: id } })} />
          </>
        )}
      </View>
    </View>
  );
}

type Player = { id: string; name: string; picture?: string; list: Sighting[] };

function Leaderboard({ mine }: { mine: Sighting[] }) {
  const { wide } = useLayout();
  const me = useMe();
  const everyone = people.use();
  const examples = examplesOn.use() && hasExamples();
  const [span, setSpan] = useState<Span>('today');
  const [others, setOthers] = useState<Player[]>([]);

  useEffect(() => {
    let current = true;
    Promise.all(
      everyone
        .filter((person) => person.id !== me?.id)
        .map(async (person) => ({ ...person, list: (await readFor<Sighting[]>(person.id, 'sightings')) ?? [] })),
    ).then((found) => current && setOthers(found));
    return () => {
      current = false;
    };
  }, [everyone, me?.id]);

  const rows = [{ id: me?.id ?? '', name: me?.name ?? 'You', picture: me?.picture, list: mine }, ...others]
    .map(({ list, ...player }) => ({ ...player, points: pointsIn(list, span), example: false }))
    .concat(examples ? EXAMPLE_PLAYERS.map((player) => ({ ...player, points: player.points[span], example: true })) : [])
    .sort((a, b) => b.points - a.points);

  return (
    <Glass style={[styles.leaders, wide && styles.leadersWide]}>
      <Text accessibilityRole="header" style={styles.heading}>
        Leaderboard
      </Text>
      <View style={styles.chips}>
        {SPANS.map((option) => (
          <Chip key={option.span} label={option.label} on={span === option.span} onPress={() => setSpan(option.span)} />
        ))}
      </View>
      {rows.map((player) => (
        <View key={player.id} style={styles.player}>
          <Text style={styles.rank}>{1 + rows.filter((other) => other.points > player.points).length}</Text>
          <Avatar picture={player.picture} size={42} />
          <View style={styles.playerWords}>
            <Text numberOfLines={1} style={[styles.playerName, player.id === (me?.id ?? '') && styles.me]}>
              {player.name}
            </Text>
            {player.example ? <ExampleTag /> : null}
          </View>
          <Text style={styles.playerPoints}>{player.points}</Text>
        </View>
      ))}
      <Pressable accessibilityRole="link" onPress={() => router.push(me ? '/settings' : '/account')} hitSlop={6}>
        <Text style={styles.link}>{me ? 'Add someone, or switch player' : 'Make an account to play against others'}</Text>
      </Pressable>
      <Text style={styles.text}>
        {examples
          ? 'The players marked Example show how other cars will look here once scores can be shared.'
          : 'This compares everyone who plays on this phone. Other cars get the same board, but their scores can’t show here yet.'}
      </Text>
    </Glass>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.night },
  columns: { flexDirection: 'row', gap: 40, alignItems: 'flex-start' },
  score: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, marginBottom: 14 },
  fact: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  number: { fontFamily: Fonts.display, fontSize: 28, letterSpacing: -0.8, color: Colors.sign },
  factLabel: { fontFamily: Fonts.medium, fontSize: 15, color: Colors.text },
  board: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  square: { borderRadius: 10, overflow: 'hidden', backgroundColor: Colors.night },
  pressed: { transform: [{ scale: 0.95 }] },
  seenPhoto: { opacity: 0.45 },
  seen: { alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 2, borderColor: Colors.sign },
  inLine: { backgroundColor: 'rgba(255,200,61,0.86)' },
  picked: { borderRadius: 10, borderWidth: 3, borderColor: Colors.text },
  rules: { marginTop: 14, fontFamily: Fonts.body, fontSize: 15, lineHeight: 22, color: Colors.textSoft },
  leaders: { marginTop: Spacing.lg, padding: 20 },
  leadersWide: { marginTop: 0, flex: 1 },
  heading: { fontFamily: Fonts.bold, fontSize: 22, letterSpacing: -0.4, color: Colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, marginBottom: 8 },
  player: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  rank: { width: 22, fontFamily: Fonts.display, fontSize: 20, color: Colors.text, textAlign: 'center' },
  playerWords: { flex: 1 },
  playerName: { fontFamily: Fonts.medium, fontSize: 18, lineHeight: 24, color: Colors.text },
  me: { fontFamily: Fonts.bold, color: Colors.sign },
  playerPoints: { fontFamily: Fonts.display, fontSize: 22, color: Colors.text },
  link: { paddingVertical: 12, fontFamily: Fonts.medium, fontSize: 16, color: Colors.sign },
  text: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
  cardPlace: { position: 'absolute', left: 0, right: 0, alignItems: 'center', pointerEvents: 'box-none' },
  card: {
    width: '100%',
    maxWidth: 560,
    borderRadius: 24,
    padding: 14,
    gap: 12,
    backgroundColor: '#2A2226',
    boxShadow: '0 18px 50px rgba(0,0,0,0.55)',
  },
  cardTop: { flexDirection: 'row', gap: 14 },
  cardPhoto: { width: 96, height: 80, borderRadius: 14 },
  words: { flex: 1, gap: 2 },
  cardName: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 24, letterSpacing: -0.3, color: Colors.text },
  cardButtons: { flexDirection: 'row', gap: 10 },
});
