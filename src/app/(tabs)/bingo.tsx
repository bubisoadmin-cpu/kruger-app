// Safari bingo: today's board, and how everyone on this phone is doing.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Avatar } from '@/components/avatar';
import { Chip, SideBySide, SignButton, SmallButton } from '@/components/buttons';
import { ExampleTag } from '@/components/example-tag';
import { Glass } from '@/components/glass';
import { OwnPhoto } from '@/components/photo';
import { Scene } from '@/components/scene';
import { Sheet } from '@/components/sheet';
import { WildlifeSwitch } from '@/components/wildlife-switch';
import { RULES } from '@/constants/rules';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { people, useMe } from '@/lib/accounts';
import { anytime, boardFor, canTest, foundIn, parkDay, scoreFor, SIDE, wins, wonOn, type Span } from '@/lib/bingo';
import { EXAMPLE_PLAYERS, examplesOn, hasExamples } from '@/lib/examples';
import { buzz, dropRelease, NoMenu } from '@/lib/buzz';
import { bingoHours, duration } from '@/lib/gates';
import { canIdentify } from '@/lib/identify';
import { askAboutPhoto, startSighting } from '@/lib/log-photo';
import { sightings, type Sighting } from '@/lib/sightings';
import { countOn, winnerOf } from '@/lib/rewards';
import { readFor } from '@/lib/store';

const GAP = 4;
const SPANS: { span: Span; label: string }[] = [
  { span: 'today', label: 'Today' },
  { span: 'week', label: '7 days' },
  { span: 'ever', label: 'All time' },
];

export default function BingoScreen() {
  const { width, gutter, wide } = useLayout();
  const mine = sightings.use();
  const testing = anytime.use() && canTest();
  const [now, setNow] = useState(() => Date.now());

  // Keeps the countdown right, opens and closes on time, and gives a new board every day.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  const day = parkDay(now);
  const hours = bingoHours(now);
  const playing = hours.isOpen || testing;
  const today = useMemo(() => mine.filter((item) => wins(item) && parkDay(item.at) === day), [mine, day]);
  const board = boardFor(day);
  const score = useMemo(() => scoreFor(day, wonOn(mine, day)), [day, mine]);
  const inLine = useMemo(() => new Set(score.lines.flat()), [score]);
  const across = wide ? 540 : Math.min(width, 640) - gutter * 2;
  // On a phone the card goes almost to the edges, so every animal is as big as it can be.
  const spill = wide ? 0 : Math.max(0, gutter - 8);
  const size = Math.floor((across + spill * 2 - GAP * (SIDE - 1)) / SIDE);
  const won = useMemo(() => new Map(today.map((item) => [item.species, item])), [today]);
  const [help, setHelp] = useState(false);
  // A won square opens what you saw. Any other opens the camera at once.
  const pick = useCallback((id: string, seen?: string) => {
    if (seen) router.push({ pathname: '/sighting', params: { id: seen } });
    else startSighting(id);
  }, []);
  // Press and hold any square: that animal in the Field Guide, with bigger photos.
  const hold = useCallback((id: string) => {
    buzz();
    dropRelease();
    router.push({ pathname: '/species', params: { id } });
  }, []);

  return (
    <View style={styles.screen}>
      <Scene
        scene="sightings"
        tiny
        top={<WildlifeSwitch />}
        title="Safari bingo"
        intro={playing ? 'Tap an animal, take its photo, and the square is yours.' : 'You play it while the camp gates are open.'}>
        <View style={wide ? styles.columns : null}>
          <View style={{ width: across }}>
            {playing ? (
              <>
                <View style={styles.score}>
                  <Fact number={score.count} label="of 36 found" />
                  <Fact number={score.lines.length} label={score.lines.length === 1 ? 'full line' : 'full lines'} />
                </View>
                {hours.isOpen ? (
                  <View style={styles.left}>
                    <Ionicons name="time-outline" size={18} color={Colors.leaf} />
                    <Text style={styles.leftText}>
                      {hours.left < 1 ? 'Less than a minute' : duration(hours.left)} left today. Bingo closes at {hours.to}.
                    </Text>
                  </View>
                ) : null}
                <View style={styles.tip}>
                  <Ionicons name="hand-left-outline" size={19} color={Colors.sign} />
                  <Text style={styles.tipText}>Press and hold an animal to see it bigger.</Text>
                </View>
                <View style={[styles.board, { marginHorizontal: -spill }]}>
                  {board.map((id, index) => (
                    <Square key={id} id={id} size={size} seen={score.squares[index]} item={won.get(id)} line={inLine.has(index)} onPick={pick} onHold={hold} />
                  ))}
                </View>
                {canIdentify() ? (
                  <View style={styles.ask}>
                    <SignButton wide quiet icon="sparkles-outline" label="Not sure what you see?" onPress={askAboutPhoto} />
                  </View>
                ) : null}
                <Pressable accessibilityRole="button" onPress={() => setHelp(true)} style={({ pressed }) => [styles.how, pressed && { opacity: 0.6 }]}>
                  <Text style={styles.howText}>How it works</Text>
                </Pressable>
              </>
            ) : (
              <Glass style={styles.closed}>
                <Ionicons name="moon" size={34} color={Colors.sign} />
                <Text style={styles.closedLabel}>{hours.later ? 'Tomorrow’s board opens in' : 'Today’s board opens in'}</Text>
                <Text style={styles.closedTime}>{duration(Math.ceil(hours.left))}</Text>
                <Text style={styles.text}>
                  SANParks’ camp gates are open from {hours.gates[0]} to {hours.gates[1]} {hours.later ? 'tomorrow' : 'today'}, South African time. Bingo opens ten minutes
                  before, at {hours.from}, and closes ten minutes after, at {hours.to}.
                </Text>
                {hours.later && score.count ? (
                  <Text style={styles.closedScore}>
                    Today you found {score.count} of 36.
                  </Text>
                ) : null}
              </Glass>
            )}
            {canTest() && (testing || !hours.isOpen) ? (
              <View style={styles.test}>
                <Text style={styles.testTitle}>Only in this preview</Text>
                <Text style={styles.text}>{testing ? 'Bingo is open outside gate times, so you can try it.' : 'Want to try bingo now? Open it outside gate times. The real app won’t have this.'}</Text>
                <View style={styles.row}><SideBySide>
                  <SignButton quiet label={testing ? 'Back to gate times' : 'Open it for testing'} onPress={() => anytime.set(!testing)} />
                </SideBySide></View>
              </View>
            ) : null}
          </View>
          <Leaderboard mine={mine} day={playing || hours.later ? day : parkDay(now - 86400000)} when={playing ? 'now' : hours.later ? 'today' : 'yesterday'} />
        </View>
      </Scene>
      {help ? (
        <Sheet title="How bingo works" onClose={() => setHelp(false)}>
          <View style={{ gap: 14 }}>
            <Text style={styles.rules}>See an animal on the card? Tap it and take its photo. The square is yours, and the sighting is saved.</Text>
            <Text style={styles.rules}>Press and hold any square to see that animal bigger in the Field Guide.</Text>
            <Text style={styles.rules}>Whoever finds the most animals on their card that day wins. Being first or fast doesn’t count, so drive slowly.</Text>
            <Text style={styles.rules}>Tap a square you won to add details. If two people find the same number, {RULES.bingoTie === 'draw' ? 'chance decides' : 'both win'}.</Text>
            <Text style={styles.rules}>
              There’s a new card every day. Today it’s open from {hours.from} to {hours.to}, ten minutes either side of SANParks’ camp gate times.
            </Text>
          </View>
        </Sheet>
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

type SquareProps = { id: string; size: number; seen: boolean; item?: Sighting; line: boolean; onPick: (id: string, seen?: string) => void; onHold: (id: string) => void };
// The name stands under the picture, never over it, so nothing hides the animal.
const Square = memo(function Square({ id, size, seen, item, line, onPick, onHold }: SquareProps) {
  const species = getSpecies(id)!;
  const letters = Math.max(size < 48 ? 7.6 : 8.6, size * 0.15);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={seen ? `${species.name}, seen. Open it` : `${species.name}. Take its photo`}
      accessibilityHint="Press and hold to see it bigger"
      accessibilityActions={[{ name: 'longpress', label: 'See it in the Field Guide' }]}
      onAccessibilityAction={() => onHold(id)}
      onPress={() => onPick(id, item?.id)}
      onLongPress={() => onHold(id)}
      delayLongPress={380}
      style={({ pressed }) => [styles.square, seen && styles.won, { width: size }, NoMenu, pressed && styles.pressed]}>
      <View style={{ height: size, pointerEvents: 'none' }}>
        {item?.photo ? <OwnPhoto name={item.photo} style={StyleSheet.absoluteFill} /> : <Image source={species.photo} style={StyleSheet.absoluteFill} contentFit="cover" />}
        {seen ? (
          <Animated.View entering={ZoomIn.duration(260)} style={[StyleSheet.absoluteFill, styles.seen, line && styles.inLine]}>
            <View style={[styles.tick, { width: size * 0.36, height: size * 0.36, borderRadius: size * 0.18 }]}>
              <Ionicons name="checkmark-sharp" size={size * 0.28} color={Colors.ink} />
            </View>
          </Animated.View>
        ) : null}
      </View>
      <View style={[styles.nameBox, { height: letters * 2.3 + 4 }]}>
        <Text numberOfLines={2} maxFontSizeMultiplier={1} style={[styles.squareName, seen && { color: Colors.ink }, { fontSize: letters, lineHeight: letters * 1.12 }]}>
          {SHORT[id] ?? species.name}
        </Text>
      </View>
    </Pressable>
  );
});
// Names too long for two short lines.
const SHORT: Record<string, string> = {
  'southern-red-billed-hornbill': 'Red-billed hornbill',
  'southern-yellow-billed-hornbill': 'Yellow-billed hornbill',
  'southern-ground-hornbill': 'Ground hornbill',
  'african-grey-hornbill': 'Grey hornbill',
  'black-backed-jackal': 'Jackal',
  'white-backed-vulture': 'Vulture',
  'lilac-breasted-roller': 'Lilac roller',
};

const handle = (person: { username?: string; name: string }) => person.username ?? person.name;
type Player = { id: string; name: string; picture?: string; list: Sighting[] };

function Leaderboard({ mine, day, when }: { mine: Sighting[]; day: string; when: 'now' | 'today' | 'yesterday' }) {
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
        .map(async (person) => ({ ...person, name: handle(person), list: (await readFor<Sighting[]>(person.id, 'sightings')) ?? [] })),
    ).then((found) => current && setOthers(found));
    return () => {
      current = false;
    };
  }, [everyone, me?.id]);

  const rows = [{ id: me?.id ?? '', name: me ? handle(me) : 'You', picture: me?.picture, list: mine }, ...others]
    .map(({ list, ...player }) => ({ ...player, found: span === 'today' ? countOn(list, day) : foundIn(list, span), today: countOn(list, day), example: false }))
    .concat(examples ? EXAMPLE_PLAYERS.map((player) => ({ ...player, found: player.found[span], today: player.found.today, example: true })) : [])
    .sort((a, b) => b.found - a.found);
  const [winner] = winnerOf(rows.map((player) => ({ ...player, found: player.today })), day);

  return (
    <View style={[styles.leaders, wide && styles.leadersWide]}>
      <Text accessibilityRole="header" style={styles.heading}>
        {when === 'now' ? 'Most animals so far' : when === 'today' ? 'Winner of the day' : 'Yesterday’s winner'}
      </Text>
      <View style={styles.winner}>
        <Ionicons name="trophy" size={26} color={Colors.sign} />
        <View style={{ flex: 1 }}>
          <Text style={styles.playerName}>{winner ? `${winner.id === (me?.id ?? '') ? 'You' : winner.name}, with ${winner.found} of 36` : 'Nobody yet'}</Text>
          <Text style={styles.text}>{hasExamples() ? `The winner of the day gets ${RULES.bingoPrize}` : 'The most animals on the card wins the day'}</Text>
          {hasExamples() ? (
            <View style={{ marginTop: 6 }}>
              <ExampleTag label="Sample prize, not real yet" />
            </View>
          ) : null}
        </View>
      </View>
      <View style={styles.chips}><SideBySide>
        {SPANS.map((option) => (
          <Chip key={option.span} label={option.span === 'today' && when === 'yesterday' ? 'Yesterday' : option.label} on={span === option.span} onPress={() => setSpan(option.span)} />
        ))}
      </SideBySide></View>
      {rows.map((player) => (
        <Pressable key={player.id} accessibilityRole="link" accessibilityLabel={`${player.name}, ${player.found} animals. Open profile`} onPress={() => router.push(player.id ? { pathname: '/profile', params: { id: player.id } } : '/profile')} style={({ pressed }) => [styles.player, pressed && { opacity: 0.6 }]}>
          <Text style={styles.rank}>{1 + rows.filter((other) => other.found > player.found).length}</Text>
          <Avatar picture={player.picture} size={42} />
          <View style={styles.playerWords}>
            <Text numberOfLines={1} style={[styles.playerName, player.id === (me?.id ?? '') && styles.me]}>
              {player.name}
            </Text>
            {player.example ? <ExampleTag middle label="Sample" /> : null}
          </View>
          <Text style={styles.playerPoints}>{player.found}</Text>
        </Pressable>
      ))}
      {me ? null : (
        <View style={styles.addPlayer}><SideBySide>
          <SmallButton icon="person-add-outline" label="Create an account to join" onPress={() => router.push('/account')} />
        </SideBySide></View>
      )}
      <Text style={styles.text}>
        {examples
          ? 'Sample players show how other cars will look here.'
          : 'Everyone with an account on this phone. Other cars can’t show here yet.'}
      </Text>
    </View>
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
  tip: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  tipText: { flex: 1, paddingTop: 3, fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, color: Colors.text },
  square: { borderRadius: 9, overflow: 'hidden', backgroundColor: Colors.panel },
  won: { backgroundColor: Colors.sign },
  pressed: { transform: [{ scale: 0.95 }] },
  seen: { alignItems: 'flex-end', justifyContent: 'flex-end', padding: 2 },
  inLine: { backgroundColor: 'rgba(255,200,61,0.3)' },
  tick: { alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.sign },
  ask: { marginTop: 14 },
  rules: { fontFamily: Fonts.body, fontSize: 17, lineHeight: 25, color: Colors.text },
  how: { alignSelf: 'center', minHeight: 48, justifyContent: 'center', paddingHorizontal: 16 },
  howText: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 21, color: Colors.sign },
  leaders: { marginTop: Spacing.lg },
  leadersWide: { marginTop: 0, flex: 1 },
  heading: { fontFamily: Fonts.bold, fontSize: 22, letterSpacing: -0.4, color: Colors.text },
  winner: { flexDirection: 'row', gap: 14, marginTop: 12, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, marginBottom: 8 },
  player: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  rank: { width: 22, fontFamily: Fonts.display, fontSize: 20, color: Colors.text, textAlign: 'center' },
  playerWords: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  playerName: { fontFamily: Fonts.medium, fontSize: 18, lineHeight: 24, color: Colors.text },
  me: { fontFamily: Fonts.bold, color: Colors.sign },
  playerPoints: { fontFamily: Fonts.display, fontSize: 22, color: Colors.text },
  addPlayer: { flexDirection: 'row', marginVertical: 8 },
  text: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
  left: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  leftText: { paddingTop: 3, fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, color: Colors.leaf },
  nameBox: { justifyContent: 'center', paddingHorizontal: 2, pointerEvents: 'none' },
  squareName: { textAlign: 'center', fontFamily: Fonts.bold, letterSpacing: -0.2, color: Colors.text },
  closed: { padding: Spacing.lg, gap: 6 },
  closedLabel: { marginTop: 8, fontFamily: Fonts.medium, fontSize: 18, lineHeight: 24, color: Colors.text },
  closedTime: { fontFamily: Fonts.display, fontSize: 46, lineHeight: 52, letterSpacing: -1.4, color: Colors.sign },
  closedScore: { marginTop: 8, fontFamily: Fonts.bold, fontSize: 17, lineHeight: 24, color: Colors.leaf },
  test: { marginTop: 14, borderRadius: 22, padding: 18, gap: 4, borderWidth: 1.5, borderStyle: 'dashed', borderColor: Colors.glassEdge, backgroundColor: Colors.glass },
  testTitle: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, color: Colors.text },
  row: { flexDirection: 'row', marginTop: 8 },
});
