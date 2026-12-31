// The park map: roads, camps, waterholes, your sightings, your planned drive and your trail.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { Chip, RoundButton, SideBySide, SignButton } from '@/components/buttons';
import { DrivingCard, NextTurn, WayCard } from '@/components/drive-cards';
import { PlaybackCard } from '@/components/playback-card';
import { Glass } from '@/components/glass';
import { ExampleTag } from '@/components/example-tag';
import { ask, tell } from '@/components/message';
import { OwnPhoto } from '@/components/photo';
import { ParkMap, placeIcon, type MapHandle, type Pin } from '@/components/park-map';
import { figureOf } from '@/constants/figures';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { startSighting } from '@/lib/log-photo';
import { currentDrive } from '@/lib/drive';
import { exampleSightings, examplesOn, hasExamples, useExamples } from '@/lib/examples';
import { fromPlace, type Found } from '@/lib/find';
import { insidePark, nearestPlace, PLACES, toMap, type Place, type Point } from '@/lib/geo';
import { endGuide, startGuide, useGuide } from '@/lib/guide';
import { playDrive, playTrail, type Playback } from '@/lib/playback';
import { setPractice, startTrail, stopTrail, trails, usePractice, useRecording, whereAmI } from '@/lib/location';
import { askWhere, chooseStart, setPick, usePick } from '@/lib/pick';
import { nearestCamp, waysTo, type Way } from '@/lib/route';
import { getSettings, useSettings } from '@/lib/settings';
import { ago, sightings } from '@/lib/sightings';
import { useFar } from '@/lib/units';

const AGES = [
  { label: 'All', hours: Infinity },
  { label: 'Today', hours: 24 },
  { label: 'This week', hours: 24 * 7 },
];

const NOBODY: ReturnType<typeof useExamples> = [];

type Trip = { to: Found; from: { name: string; point: Point }; ways: Way[]; chosen: number; home?: { name: string; minutes: number } };

export default function MapScreen() {
  const { width, height } = useWindowDimensions();
  const { insets, wide, gutter, barSpace } = useLayout();
  const { sighting: focus, watch } = useLocalSearchParams<{ sighting?: string; watch?: string }>();
  const map = useRef<MapHandle>(null);
  const all = sightings.use();
  const everyone = useExamples();
  const drive = currentDrive.use();
  const allTrails = trails.use();
  const recording = useRecording();
  const { stayAwake, mapDays, mapOthers } = useSettings();
  const [picked, setAge] = useState<number>();
  const age = picked ?? Math.max(0, AGES.findIndex((one) => one.hours === mapDays * 24));
  const examples = mapOthers ? everyone : NOBODY;
  const [animal, setAnimal] = useState<string>();
  const [pin, setPin] = useState<string>();
  const place = usePick();
  const [trip, setTrip] = useState<Trip>();
  const [cardHeight, setCardHeight] = useState(110);
  const guide = useGuide();
  const practice = usePractice();
  const [follow, setFollow] = useState(true);
  const far = useFar();
  const [me, setMe] = useState<Point>();
  const [finding, setFinding] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [show, setShow] = useState<Playback>();
  const part = useSharedValue(0);

  // A locked phone stops recording, so keep the screen on.
  useEffect(() => {
    if (!recording || !stayAwake) return;
    activateKeepAwakeAsync('trail').catch(() => {});
    return () => {
      deactivateKeepAwake('trail').catch(() => {});
    };
  }, [recording, stayAwake]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const pins = useMemo<Pin[]>(() => {
    const since = show ? 0 : now - AGES[age].hours * 3600000;
    return (show?.seen ?? [...all, ...examples])
      .filter((item) => item.latitude !== undefined && item.at >= since && (show || !animal || item.species === animal))
      .slice(0, 90)
      .flatMap((item) => {
        const species = getSpecies(item.species);
        if (!species) return [];
        return [
          {
            id: item.id,
            ...toMap(item.latitude!, item.longitude!),
            photo: species.photo,
            figure: figureOf(species.id),
            count: item.count,
            label: `${'by' in item ? 'Example: ' : ''}${species.name}, ${ago(item.at, now)}`,
            example: 'by' in item,
            faded: now - item.at > 24 * 3600000,
          },
        ];
      })
      .reverse(); // the newest is drawn last, so it ends up on top
  }, [all, examples, age, animal, now, show]);

  const logged = useMemo(() => [...new Set([...all, ...examples].map((item) => item.species))].slice(0, 12), [all, examples]);
  const shownRoad = !trip && !guide ? place?.lines : undefined;
  const lines = useMemo(
    () => shownRoad ?? allTrails.slice(0, recording ? 1 : 3).map((trail) => trail.points),
    [allTrails, recording, shownRoad],
  );

  // Opened from a sighting or a planned drive: go there.
  useEffect(() => {
    const item = focus ? [...sightings.get(), ...(hasExamples() ? exampleSightings() : [])].find((one) => one.id === focus) : undefined;
    if (item?.latitude === undefined) return;
    const point = toMap(item.latitude, item.longitude!);
    const timer = setTimeout(() => {
      map.current?.goTo(point, 0.14);
      setPick();
      setTrip(undefined);
      setPin(item.id);
      setShow(undefined);
      router.setParams({ sighting: undefined });
    }, 60);
    return () => clearTimeout(timer);
  }, [focus]);
  const fit = (points: Point[]) => {
    const timer = setTimeout(() => map.current?.fit(points), 60);
    return () => clearTimeout(timer);
  };
  // Opened to watch a drive you recorded, or the one that is planned.
  useEffect(() => {
    if (!watch) return;
    const trail = trails.get().find((one) => one.id === watch);
    const planned = currentDrive.get();
    const next = trail ? playTrail(trail, sightings.get()) : watch === 'planned' && planned ? playDrive(planned) : undefined;
    const timer = setTimeout(() => {
      setPick();
      setTrip(undefined);
      setPin(undefined);
      setShow(next);
      router.setParams({ watch: undefined });
    }, 30);
    return () => clearTimeout(timer);
  }, [watch]);
  const shown = show?.points;
  useEffect(() => {
    if (shown) return fit(shown);
  }, [shown]);
  // A new drive from the planner. While driving, the map follows you instead.
  const planned = drive?.points;
  useEffect(() => {
    if (planned && !currentDrive.get()?.goal) return fit(planned);
  }, [planned]);
  const way = trip?.ways[trip.chosen];
  useEffect(() => {
    if (way) return fit(way.points);
  }, [way]);
  // Something chosen in the search, or tapped on the map.
  useEffect(() => {
    if (!place) return;
    if (place.lines) return fit(place.lines.flat());
    const timer = setTimeout(() => map.current?.goTo(place.point, 0.1), 60);
    return () => clearTimeout(timer);
  }, [place]);

  const pickPin = useCallback((next: string) => {
    setPick();
    setPin(next);
  }, []);
  const pickPlace = useCallback((next: Place) => {
    setPin(undefined);
    setPick(fromPlace(next));
  }, []);
  const stopFollowing = useCallback(() => setFollow(false), []);

  async function findMe() {
    setFollow(true);
    if (guide) return map.current?.goTo(guide.point, 0.16);
    setFinding(true);
    const where = await whereAmI();
    setFinding(false);
    if (!where.fix) return askWhere(where.problem, findMe);
    const point = toMap(where.fix.latitude, where.fix.longitude);
    if (!insidePark(point)) {
      const gate = nearestPlace(point, ['gate']);
      return askWhere(`You’re outside the park.${gate ? ` The nearest gate is ${gate.place.name}, about ${far(gate.km)} away in a straight line.` : ''}`, findMe);
    }
    setMe(point);
    map.current?.goTo(point, 0.16);
  }

  function showWays(to: Found, from: Trip['from']) {
    const ways = waysTo(from.point, to.goal);
    if (!ways.length) return tell('No road goes there', 'Try a place close to it.');
    if (ways[0].km < 0.1) return tell(`You’re already at ${to.name}`);
    const end = ways[0].points[ways[0].points.length - 1];
    setTrip({ to, from, ways, chosen: 0, home: ['camp', 'small', 'gate'].includes(to.kind) ? undefined : nearestCamp(end) });
  }

  // From where you are. When that isn't in the park, from your usual camp.
  async function driveTo(to: Found) {
    setFinding(true);
    const where = await whereAmI();
    setFinding(false);
    const point = where.fix && toMap(where.fix.latitude, where.fix.longitude);
    if (point && insidePark(point)) {
      setMe(point);
      return showWays(to, { name: practice?.name ?? 'where you are', point });
    }
    const camp = PLACES.find((one) => one.name === getSettings().camp) ?? PLACES[0];
    // Already there? Then start at the nearest gate instead.
    const start = fromPlace(camp).id === to.id ? nearestPlace(camp, ['gate'])!.place : camp;
    showWays(to, { name: start.name, point: start });
  }

  async function setOff(from?: { name: string; point: Point }) {
    setFollow(true);
    const problem = await startGuide();
    if (!problem) {
      setTrip(undefined);
      setPick();
      // Zoom in on you once the big card has gone.
      setTimeout(() => map.current?.goTo(from?.point ?? currentDrive.get()!.points[0], 0.14), 80);
      return;
    }
    const start = from ?? { name: drive?.from ?? 'the start', point: drive!.points[0] };
    ask('Practise this drive?', `${problem}\n\nYou can still see how it works: the app pretends to drive from ${start.name}, much faster than real life.`, 'Practise', () => {
      setPractice(start);
      setOff(start);
    });
  }
  function startTrip() {
    if (!trip || !way) return;
    currentDrive.set({ ...way, from: trip.from.name, to: trip.to.name, goal: trip.to.goal, backBy: '' });
    setOff(trip.from);
  }
  function endDrive() {
    const practised = Boolean(practice);
    endGuide();
    currentDrive.set(null);
    if (practised && !recording) setPractice();
  }

  async function toggleTrail() {
    if (recording) return stopTrail();
    const problem = await startTrail();
    if (problem) askWhere(problem, toggleTrail);
    else tell('Recording your trail', 'Keep the app open while you drive. It pauses when the phone is locked.');
  }

  const chosen = pin && !show && !place && !trip && !guide ? all.find((item) => item.id === pin) : undefined;
  const example = pin && !show && !place && !trip && !guide ? examples.find((item) => item.id === pin) : undefined;
  const chosenSpecies = getSpecies((chosen ?? example)?.species);
  const bottom = barSpace + (wide ? 24 : 12);
  const card = Boolean(show || guide || trip || place || chosen || example || drive);
  const lift = bottom + (card ? cardHeight + 14 : 0);
  const playing = useMemo(() => shown && { points: shown, part }, [shown, part]);
  const cardProps = { bottom, gutter, onHeight: setCardHeight };
  const dot = guide?.point ?? practice?.point ?? me;

  return (
    <View style={styles.screen}>
      <ParkMap
        ref={map}
        width={width}
        height={height}
        pins={pins}
        route={show ? undefined : trip ? way?.points : drive?.points}
        trails={show ? undefined : lines}
        play={playing}
        me={dot}
        follow={follow && Boolean(guide)}
        padding={{ top: insets.top + (wide ? 150 : 90), bottom: lift }}
        onPin={pickPin}
        onPlace={pickPlace}
        onDrag={stopFollowing}
      />

      <LinearGradient
        colors={['rgba(30,18,20,0.75)', 'rgba(26,18,20,0)']}
        style={[styles.shade, { height: insets.top + (wide ? 170 : 90) }]}
      />
      <View style={[styles.top, { top: insets.top + (wide ? 84 : 10) }]}>
        {show ? null : guide && drive ? (
          <NextTurn guide={guide} drive={drive} style={{ marginHorizontal: gutter, maxWidth: 560 }} />
        ) : (
          <View style={[styles.searchRow, { paddingHorizontal: gutter }]}>
            <RoundButton icon="chevron-back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
            <Pressable accessibilityRole="button" accessibilityLabel="Search" onPress={() => router.push('/search')} style={styles.words}>
              <Glass strong radius={22} style={styles.search}>
                <Ionicons name="search" size={20} color={Colors.sign} />
                <Text numberOfLines={1} style={styles.searchText}>
                  Where to?
                </Text>
              </Glass>
            </Pressable>
            {wide ? null : <RoundButton icon="settings-outline" label="Settings" onPress={() => router.push('/settings')} />}
          </View>
        )}
        {practice ? (
          <View style={[styles.practice, { marginHorizontal: gutter }]}>
            <Text style={styles.practiceText}>{guide ? 'Practice drive' : `Pretending you’re at ${practice.name}`}</Text>
            {guide ? null : (
              <Pressable accessibilityRole="button" accessibilityLabel="Stop pretending" hitSlop={12} style={styles.stop} onPress={() => (setPractice(), setMe(undefined))}>
                <Ionicons name="close" size={22} color={Colors.ink} />
              </Pressable>
            )}
          </View>
        ) : null}
        {(all.length || examples.length) && !card ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingHorizontal: gutter, alignItems: 'center' }}>
            {AGES.map((option, index) => (
              <Chip key={option.label} label={option.label} on={age === index} onPress={() => setAge(index)} />
            ))}
            {logged.map((id) => (
              <Chip key={id} label={getSpecies(id)?.name ?? id} on={animal === id} onPress={() => setAnimal(animal === id ? undefined : id)} />
            ))}
          </ScrollView>
        ) : null}
      </View>

      <View style={[styles.side, { right: gutter, bottom: lift }]}>
        {wide ? (
          <>
            <RoundButton icon="add" label="Zoom in" onPress={() => map.current?.zoom(2)} />
            <RoundButton icon="remove" label="Zoom out" onPress={() => map.current?.zoom(0.5)} />
          </>
        ) : null}
        {trip || show ? null : (
          <RoundButton
            icon={recording ? 'stop' : 'footsteps-outline'}
            label={recording ? 'Stop recording my trail' : 'Record my trail'}
            onPress={toggleTrail}
          />
        )}
        {trip || show || guide ? null : <RoundButton icon="help" label="Help with the map" onPress={() => router.push('/guide')} />}
        {show ? null : <RoundButton icon={finding ? 'hourglass-outline' : 'locate'} label="Where am I?" onPress={findMe} />}
        {trip || show ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add a sighting"
            onPress={() => startSighting()}
            style={({ pressed }) => [styles.add, pressed && { opacity: 0.8 }]}>
            <Ionicons name="camera" size={22} color={Colors.ink} />
          </Pressable>
        )}
      </View>

      {recording ? (
        <Glass strong radius={14} style={[styles.recording, { left: gutter, bottom: lift }]}>
          <View style={styles.dot} />
          <Text style={styles.small}>{far(allTrails[0]?.km ?? 0)}</Text>
        </Glass>
      ) : null}

      {show ? (
        <Card {...cardProps}>
          <PlaybackCard show={show} part={part} onClose={() => setShow(undefined)} />
        </Card>
      ) : guide && drive ? (
        <Card {...cardProps}>
          <DrivingCard guide={guide} drive={drive} now={now} onEnd={endDrive} />
        </Card>
      ) : trip ? (
        <Card {...cardProps}>
          <WayCard
            to={trip.to}
            from={trip.from.name}
            ways={trip.ways}
            chosen={trip.chosen}
            now={now}
            home={trip.home}
            onChoose={(index) => setTrip({ ...trip, chosen: index })}
            onFrom={() => chooseStart((found) => showWays(trip.to, { name: found.name, point: found.point }))}
            onStart={startTrip}
            onClose={() => setTrip(undefined)}
          />
        </Card>
      ) : place ? (
        <Card {...cardProps}>
          <View style={styles.cardRow}>
            <View style={styles.icon}>
              <Ionicons name={place.kind === 'road' ? 'trail-sign' : placeIcon(place.kind)} size={24} color={Colors.ink} />
            </View>
            <View style={styles.words}>
              <Text style={styles.title}>{place.name}</Text>
              <Text style={styles.text}>{place.detail}</Text>
            </View>
            <RoundButton icon="close" label="Close" onPress={() => setPick()} />
          </View>
          <View style={styles.go}>
            <SignButton wide icon="navigate" label={finding ? 'Finding the way…' : 'Drive here'} disabled={finding} onPress={() => driveTo(place)} />
          </View>
        </Card>
      ) : chosen && chosenSpecies ? (
        <Card {...cardProps}>
          <View style={styles.cardRow}>
            {chosen.photo ? (
              <OwnPhoto name={chosen.photo} style={styles.thumb} />
            ) : (
              <Image source={chosenSpecies.photo} style={styles.thumb} contentFit="cover" />
            )}
            <View style={styles.words}>
              <Text style={styles.title}>
                {chosenSpecies.name}
                {chosen.count > 1 ? ` ×${chosen.count}` : ''}
              </Text>
              <Text style={styles.text}>{ago(chosen.at, now)}</Text>
              {chosen.place ? (
                <Text style={styles.text} numberOfLines={1}>
                  {chosen.place}
                </Text>
              ) : null}
            </View>
            <RoundButton icon="close" label="Close" onPress={() => setPin(undefined)} />
          </View>
          <View style={styles.pair}><SideBySide>
            <SignButton quiet label="Open" onPress={() => router.push({ pathname: '/sighting', params: { id: chosen.id } })} />
            <SignButton quiet icon="pencil-outline" label="Details" onPress={() => router.push({ pathname: '/log', params: { id: chosen.id } })} />
          </SideBySide></View>
        </Card>
      ) : example && chosenSpecies ? (
        <Card {...cardProps}>
          <View style={styles.cardRow}>
            <Image source={chosenSpecies.photo} style={styles.thumb} contentFit="cover" />
            <View style={styles.words}>
              <ExampleTag />
              <Text style={styles.title}>
                {chosenSpecies.name}
                {example.count > 1 ? ` ×${example.count}` : ''}
              </Text>
              <Text style={styles.text}>
                {example.by}, {ago(example.at, now).replace(/^J/, 'j')}
              </Text>
              <Text style={styles.text} numberOfLines={1}>
                {example.place}
              </Text>
            </View>
            <RoundButton icon="close" label="Close" onPress={() => setPin(undefined)} />
          </View>
          <View style={styles.pair}><SideBySide>
            <SignButton
              icon="navigate"
              label="Drive here"
              onPress={() => {
                const point = toMap(example.latitude!, example.longitude!);
                setPin(undefined);
                driveTo(fromPlace(nearestPlace(point, ['camp', 'small', 'gate', 'picnic', 'water', 'view', 'hide'])!.place));
              }}
            />
            <SignButton quiet label="Hide" onPress={() => (setPin(undefined), examplesOn.set(false))} />
          </SideBySide></View>
        </Card>
      ) : drive ? (
        <Card {...cardProps}>
          <View style={styles.cardRow}>
            <View style={styles.words}>
              <Text style={styles.title}>{drive.to ? `To ${drive.to}` : `Drive from ${drive.from}`}</Text>
              <Text style={styles.text}>
                {far(drive.km)}. {drive.backBy}
              </Text>
            </View>
            <RoundButton icon="close" label="Close" onPress={() => currentDrive.set(null)} />
          </View>
          <View style={styles.pair}><SideBySide>
              <SignButton icon="navigate" label="Start drive" onPress={() => setOff()} />
            <SignButton quiet icon="play" label="Preview" onPress={() => setShow(playDrive(drive))} />
          </SideBySide></View>
        </Card>
      ) : null}
    </View>
  );
}

function Card(props: { bottom: number; gutter: number; onHeight: (height: number) => void; children: React.ReactNode }) {
  return (
    <View
      style={[styles.card, { left: props.gutter - 6, right: props.gutter - 6, bottom: props.bottom }]}
      onLayout={(event) => props.onHeight(event.nativeEvent.layout.height)}>
      <Glass strong radius={24} style={styles.pane}>
        {props.children}
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#1A1214', overflow: 'hidden' },
  top: { position: 'absolute', left: 0, right: 0, gap: 10 },
  shade: { position: 'absolute', top: 0, left: 0, right: 0, pointerEvents: 'none' },
  side: { position: 'absolute', gap: 10 },
  recording: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 50,
    paddingHorizontal: 16,
  },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FF5147' },
  small: { fontFamily: Fonts.bold, fontSize: 15, paddingTop: 2, color: Colors.text },
  card: { position: 'absolute', maxWidth: 560 },
  pane: { padding: 16 },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  go: { marginTop: 14 },
  pair: { flexDirection: 'row', gap: 10, marginTop: 14 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: 660 },
  stop: { width: 32, height: 44, alignItems: 'center', justifyContent: 'center' },
  search: { height: 50, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  searchText: { fontFamily: Fonts.medium, fontSize: 17, lineHeight: 22, paddingTop: 2, color: Colors.text },
  practice: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 46,
    backgroundColor: '#9FD8F5',
  },
  practiceText: { fontFamily: Fonts.bold, fontSize: 16, lineHeight: 21, paddingTop: 2, color: Colors.ink },
  add: { width: 56, height: 56, marginLeft: -12, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.sign },
  thumb: { width: 92, height: 76, borderRadius: 14 },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.sign,
  },
  words: { flex: 1 },
  title: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 24, letterSpacing: -0.3, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
});
