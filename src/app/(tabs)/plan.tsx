// Plan a drive: a live countdown to closing time, and a loop on real roads that gets you back.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';

import { Chip, SignButton } from '@/components/buttons';
import { Glass } from '@/components/glass';
import { YourDrives } from '@/components/your-drives';
import { TopCorner } from '@/components/avatar';
import { RouteShape } from '@/components/route-shape';
import { Scene } from '@/components/scene';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { currentDrive, isKept, keepDrive, keptDrives } from '@/lib/drive';
import { atMinute, duration, gateTimes } from '@/lib/gates';
import { insidePark, nearestPlace, PLACES, TARGETS, toMap } from '@/lib/geo';
import { usePractice, whereAmI } from '@/lib/location';
import { askWhere } from '@/lib/pick';
import { nearestNode, PACES, planLoops, quickest, type Drive, type Pace } from '@/lib/route';
import { useSettings } from '@/lib/settings';
import { useWho } from '@/lib/store';
import { useFar } from '@/lib/units';

const STARTS = PLACES.filter((place) => ['camp', 'gate', 'small'].includes(place.kind));
const HOURS = [2, 3, 4, 6, 8];

export default function PlanScreen() {
  const params = useLocalSearchParams<{ from?: string }>();
  const { wide } = useLayout();
  const settings = useSettings();
  const who = useWho();
  const far = useFar();
  const practice = usePractice();
  const [chosenFrom, setFrom] = useState<string>();
  const from = chosenFrom ?? settings.camp;
  const [asked, setAsked] = useState<string>();
  const [animals, setAnimals] = useState<string[]>(['lion']);
  const [hours, setHours] = useState(4);
  const [chosenPace, setPace] = useState<Pace>();
  const pace = chosenPace ?? settings.pace;
  const [today, setToday] = useState(true);
  const kept = keptDrives.use();
  const [drives, setDrives] = useState<Drive[]>();
  const scroller = useAnimatedRef<Animated.ScrollView>();
  const [jump, setJump] = useState(false); // bring the answer into view, once
  const [back, setBack] = useState<string>();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  // Someone else logged in: start from their camp and pace.
  const [planner, setPlanner] = useState(who);
  if (planner !== who) {
    setPlanner(who);
    setFrom(undefined);
    setPace(undefined);
    setDrives(undefined);
    setBack(undefined);
  }

  // Arriving from a camp on the map chooses that camp.
  if (params.from && params.from !== asked) {
    setAsked(params.from);
    setFrom(params.from);
    setDrives(undefined);
  }

  const start = STARTS.find((place) => place.name === from) ?? STARTS[0];
  const gate = gateTimes(start.kind === 'gate' ? 'entrance' : 'camp', now);
  const left = gate.left - settings.spare;
  const minutes = today && gate.isOpen ? Math.min(hours * 60, left) : hours * 60;
  const leaving = today && gate.isOpen ? gate.minutes : gate.opens;
  const tooLate = today && gate.isOpen && left < 60;

  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setDrives(undefined);
  };

  const names = useMemo(() => animals.map((id) => getSpecies(id)?.name.toLowerCase()).join(' and '), [animals]);

  async function wayBack() {
    setBack('Finding where you are…');
    const where = await whereAmI();
    if (!where.fix) {
      setBack(undefined);
      return askWhere(where.problem, wayBack);
    }
    const point = toMap(where.fix.latitude, where.fix.longitude);
    if (!insidePark(point)) {
      setBack(undefined);
      return askWhere('You’re outside the park.', wayBack);
    }
    const near = nearestNode(point);
    const route = quickest(near.node, start.node);
    const trip = (route?.minutes ?? 0) + (near.km / 30) * 60;
    const spare = gate.left - trip;
    setBack(
      `${duration(trip)} to ${start.name} (${far((route?.km ?? 0) + near.km)}). ` +
        (gate.isOpen
          ? spare > settings.spare
            ? `Leave by ${atMinute(gate.closes - trip - settings.spare)} to have ${settings.spare} minutes to spare.`
            : spare > 0
              ? `That leaves only ${duration(spare)} to spare. Head back now, and keep to the speed limit.`
              : 'You may not make it before closing time. Head back now, keep to the speed limit, and phone the camp.'
          : 'The gates are closed now.'),
    );
    if (route)
      currentDrive.set({ ...route, from: nearestPlace(point, ['camp', 'small', 'gate', 'picnic', 'water'])?.place.name ?? 'here', backBy: `The quickest way to ${start.name}.` });
  }

  return (
    <Scene
      scene="plan"
      short
      scroller={scroller}
      title="Plan a drive"
      titleOnTop
      intro="Tell us what you hope to see. We’ll find a round trip that gets you back before the gates close."
      corner={<TopCorner />}>
      <Glass style={styles.pane}>
        <Text style={styles.small}>
          {start.kind === 'gate' ? start.name : `${start.name} camp gate`}
        </Text>
        <Text style={styles.big}>
          {gate.isOpen ? `${duration(gate.left)} left` : `Opens at ${gate.open}`}
        </Text>
        <Text style={styles.text}>
          {gate.isOpen ? `Closes at ${gate.close} today.` : `Open from ${gate.open} to ${gate.close} this month.`} Check
          the times at your gate: SANParks can change them.
        </Text>
        <View style={styles.action}>
          <SignButton quiet icon="navigate-outline" label="How long to get back?" onPress={wayBack} />
        </View>
        {back && practice ? <Text style={[styles.text, styles.answer]}>Pretending you’re at {practice.name}:</Text> : null}
        {back ? <Text style={[styles.text, styles.answer]}>{back}</Text> : null}
      </Glass>

      <Glass style={[styles.pane, styles.gap]}>
        <Question text="Where do you start?" />
        <Choices gutter={wide ? 0 : Spacing.lg}>
          {STARTS.map((place) => (
            <Chip key={place.name} label={place.name} on={place === start} onPress={() => change<string>(setFrom)(place.name)} />
          ))}
        </Choices>

        <Question text="What do you hope to see?" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.animals}>
          {TARGETS.map(({ id }) => {
            const species = getSpecies(id)!;
            const on = animals.includes(id);
            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={species.name}
                onPress={() => change(setAnimals)(on ? animals.filter((one) => one !== id) : [...animals, id])}
                style={styles.animal}>
                <Image source={species.photo} style={[styles.animalPhoto, on && styles.animalOn]} contentFit="cover" />
                {on ? (
                  <View style={styles.tick}>
                    <Ionicons name="checkmark" size={14} color={Colors.ink} />
                  </View>
                ) : null}
                <Text style={[styles.animalName, on && { color: Colors.sign }]}>{species.name.replace('Spotted ', '').replace(/^h/, 'H')}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Question text="How long do you have?" />
        <Choices gutter={wide ? 0 : Spacing.lg}>
          {HOURS.map((option) => (
            <Chip key={option} label={`${option} hours`} on={hours === option} onPress={() => change(setHours)(option)} />
          ))}
        </Choices>

        <Question text="How fast?" />
        <Choices gutter={wide ? 0 : Spacing.lg}>
          {(Object.keys(PACES) as Pace[]).map((option) => (
            <Chip key={option} label={PACES[option].label} on={pace === option} onPress={() => change<Pace>(setPace)(option)} />
          ))}
        </Choices>

        {gate.isOpen ? (
          <>
            <Question text="When?" />
            <Choices gutter={wide ? 0 : Spacing.lg}>
              <Chip label="Leaving now" on={today} onPress={() => change(setToday)(true)} />
              <Chip label="Tomorrow, when the gates open" on={!today} onPress={() => change(setToday)(false)} />
            </Choices>
          </>
        ) : null}

        <View style={styles.go}>
          <SignButton
            wide
            disabled={tooLate}
            label={tooLate ? 'Too close to closing time' : 'Find me a drive'}
            onPress={() => {
              setDrives(planLoops(start.node, minutes, animals, pace));
              setJump(true);
            }}
          />
        </View>
        {today && gate.isOpen && !tooLate && left < hours * 60 ? (
          <Text style={[styles.text, styles.answer]}>
            The gates close at {gate.close}, so this is planned for {duration(minutes)}, not {hours} hours.
          </Text>
        ) : null}
      </Glass>

      <View
        key={drives ? 'answer' : 'waiting'}
        onLayout={(event) => {
          if (!jump || !drives) return;
          setJump(false);
          scroller.current?.scrollTo({ y: event.nativeEvent.layout.y, animated: true });
        }}
      />
      {drives && !drives.length ? (
        <Glass style={[styles.pane, styles.gap]}>
          <Text style={styles.title}>No drive fits that time</Text>
          <Text style={styles.text}>Try a longer drive, or a steadier pace.</Text>
        </Glass>
      ) : null}

      {drives?.map((drive, index) => {
        const backAt = `Leave at ${atMinute(leaving)}, back by about ${atMinute(leaving + drive.minutes)}.`;
        return (
          <Glass key={index} style={[styles.pane, styles.gap]}>
            <View style={styles.head}>
              <View style={styles.headWords}>
                <Text style={styles.title}>{['Best match', 'Another good one', 'Something different'][index]}</Text>
                <Text style={styles.facts}>
                  {far(drive.km)}, {duration(drive.minutes)}
                </Text>
              </View>
              <View style={styles.shape}>
                <RouteShape points={drive.points} width={84} height={84} box={[84, 84]} />
              </View>
            </View>
            <Text style={styles.text}>
              {backAt} {Math.round((drive.gravelKm / drive.km) * 100)}% gravel.
            </Text>
            <Text style={styles.key}>Follow these road signs, in this order. Green is tar (paved), brown is gravel (dirt).</Text>
            <View style={styles.legs}>
              {drive.legs.map((leg, i) => (
                <View key={i} style={styles.leg}>
                  <Text style={[styles.sign, !leg.tar && styles.signGravel]}>{leg.road || 'No number'}</Text>
                  <Text style={styles.km}>{far(leg.km)}</Text>
                </View>
              ))}
            </View>
            {drive.passes.length ? (
              <Text style={[styles.text, styles.answer]}>
                Stops on the way: {drive.passes.slice(0, 7).map((place) => place.name).join(', ')}.
              </Text>
            ) : null}
            <View style={styles.action}>
              <SignButton
                icon="map-outline"
                label="Show on the map"
                onPress={() => {
                  currentDrive.set({ ...drive, from: start.name, backBy: backAt });
                  router.navigate('/map');
                }}
              />
              <SignButton
                quiet
                icon={isKept(kept, drive) ? 'bookmark' : 'bookmark-outline'}
                label={isKept(kept, drive) ? 'Saved' : 'Save'}
                onPress={() => keepDrive({ ...drive, from: start.name, backBy: '' })}
              />
            </View>
          </Glass>
        );
      })}

      {drives?.length ? (
        <Text style={styles.honest}>
          {animals.length
            ? `Chosen from where visitors recorded ${names} in past years. Better odds, never a promise. Lion, leopard, cheetah and elephant records are blurred to protect them, so those only point to the right area, not the exact road. `
            : ''}
          Gravel roads can close after rain, and some roads are only for guests of a camp. Follow the signs.
        </Text>
      ) : null}

      <YourDrives />
    </Scene>
  );
}

const Question = ({ text }: { text: string }) => (
  <Text accessibilityRole="header" style={styles.question}>
    {text}
  </Text>
);

// One line you can swipe on phones; wraps on computers.
function Choices({ children, gutter }: { children: React.ReactNode; gutter: number }) {
  if (!gutter) return <View style={styles.wrap}>{children}</View>;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.bleed}
      contentContainerStyle={{ paddingHorizontal: gutter, gap: 8 }}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', gap: 12 },
  headWords: { flex: 1 },
  shape: { width: 84, height: 84, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.08)' },
  pane: { padding: Spacing.lg },
  gap: { marginTop: Spacing.md },
  bleed: { marginHorizontal: -Spacing.lg, flexGrow: 0 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  small: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
  big: { fontFamily: Fonts.display, fontSize: 40, lineHeight: 47, letterSpacing: -1.3, color: Colors.sign },
  text: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
  action: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: Spacing.md },
  answer: { marginTop: Spacing.md },
  question: { marginTop: Spacing.lg, marginBottom: 12, fontFamily: Fonts.bold, fontSize: 19, lineHeight: 25, letterSpacing: -0.3, color: Colors.text },
  animals: { paddingHorizontal: Spacing.lg, gap: 12 },
  animal: { width: 84 },
  animalPhoto: { width: 84, height: 84, borderRadius: 20, borderWidth: 3, borderColor: 'transparent' },
  animalOn: { borderColor: Colors.sign },
  tick: { position: 'absolute', right: 6, top: 6, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.sign },
  animalName: { marginTop: 7, textAlign: 'center', fontFamily: Fonts.medium, fontSize: 15, lineHeight: 19, color: Colors.text },
  go: { marginTop: 28 },
  title: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 25, letterSpacing: -0.3, color: Colors.text },
  facts: { fontFamily: Fonts.display, fontSize: 24, lineHeight: 32, letterSpacing: -0.7, color: Colors.text },
  legs: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: Spacing.md },
  leg: { alignItems: 'center', gap: 3 },
  sign: {
    overflow: 'hidden',
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingTop: 7,
    paddingBottom: 3,
    fontFamily: Fonts.bold,
    fontSize: 17,
    lineHeight: 21,
    color: Colors.sign,
    backgroundColor: '#1F5B3A',
  },
  signGravel: { color: '#F6DDB3', backgroundColor: '#4A3524' },
  key: { marginTop: Spacing.md, fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
  km: { fontFamily: Fonts.body, fontSize: 14, lineHeight: 18, color: Colors.textSoft },
  honest: { marginTop: Spacing.lg, fontFamily: Fonts.body, fontSize: 15, lineHeight: 22, color: Colors.textSoft },
});
