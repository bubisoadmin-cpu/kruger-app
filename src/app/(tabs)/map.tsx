// The park map: roads, camps, waterholes, your sightings, your planned drive and your trail.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Chip, RoundButton, SignButton } from '@/components/buttons';
import { Glass } from '@/components/glass';
import { tell } from '@/components/message';
import { ParkMap, placeIcon, type MapHandle, type Pin } from '@/components/park-map';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { currentDrive } from '@/lib/drive';
import { insidePark, nearestPlace, nearestRoad, toMap, type Place, type Point } from '@/lib/geo';
import { startTrail, stopTrail, trails, useRecording, whereAmI } from '@/lib/location';
import { useSettings } from '@/lib/settings';
import { ago, sightings } from '@/lib/sightings';

const AGES = [
  { label: 'All', hours: Infinity },
  { label: 'Today', hours: 24 },
  { label: 'This week', hours: 24 * 7 },
];

const KIND_NAMES: Record<Place['kind'], string> = {
  camp: 'Rest camp',
  small: 'Small camp',
  gate: 'Entrance gate',
  picnic: 'Picnic site',
  water: 'Waterhole',
  view: 'Viewpoint',
  hide: 'Bird hide',
};

export default function MapScreen() {
  const { width, height } = useWindowDimensions();
  const { insets, wide, gutter, barSpace } = useLayout();
  const { sighting: focus } = useLocalSearchParams<{ sighting?: string }>();
  const map = useRef<MapHandle>(null);
  const all = sightings.use();
  const drive = currentDrive.use();
  const allTrails = trails.use();
  const recording = useRecording();
  const { stayAwake } = useSettings();
  const [age, setAge] = useState(0);
  const [animal, setAnimal] = useState<string>();
  const [picked, setPicked] = useState<{ pin?: string; place?: Place }>({});
  const [me, setMe] = useState<Point>();
  const [finding, setFinding] = useState(false);
  const [now, setNow] = useState(() => Date.now());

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
    const since = now - AGES[age].hours * 3600000;
    return all
      .filter((item) => item.latitude !== undefined && item.at >= since && (!animal || item.species === animal))
      .slice(0, 80)
      .flatMap((item) => {
        const species = getSpecies(item.species);
        if (!species) return [];
        return [
          {
            id: item.id,
            ...toMap(item.latitude!, item.longitude!),
            photo: species.photo,
            label: `${species.name}, ${ago(item.at, now)}`,
            faded: now - item.at > 24 * 3600000,
          },
        ];
      })
      .reverse(); // the newest is drawn last, so it ends up on top
  }, [all, age, animal, now]);

  const logged = useMemo(() => [...new Set(all.map((item) => item.species))].slice(0, 12), [all]);
  const lines = useMemo(() => allTrails.slice(0, recording ? 1 : 3).map((trail) => trail.points), [allTrails, recording]);

  // Opened from a sighting or a planned drive: go there.
  useEffect(() => {
    const item = focus ? sightings.get().find((one) => one.id === focus) : undefined;
    if (item?.latitude === undefined) return;
    const point = toMap(item.latitude, item.longitude!);
    const timer = setTimeout(() => {
      map.current?.goTo(point, 0.14);
      setPicked({ pin: item.id });
    }, 60);
    return () => clearTimeout(timer);
  }, [focus]);
  useEffect(() => {
    if (!drive) return;
    const timer = setTimeout(() => map.current?.fit(drive.points), 60);
    return () => clearTimeout(timer);
  }, [drive]);

  async function findMe() {
    setFinding(true);
    const where = await whereAmI();
    setFinding(false);
    if (!where.fix) return tell('Can’t find you', where.problem);
    const point = toMap(where.fix.latitude, where.fix.longitude);
    if (!insidePark(point)) {
      const gate = nearestPlace(point, ['gate']);
      return tell('You’re outside the park', gate && `The nearest gate is ${gate.place.name}, about ${Math.round(gate.km)} km away in a straight line.`);
    }
    setMe(point);
    map.current?.goTo(point, 0.16);
  }

  async function toggleTrail() {
    if (recording) return stopTrail();
    const problem = await startTrail();
    if (problem) tell('Trail not started', problem);
    else tell('Recording your trail', 'Keep the app open while you drive. It pauses when the phone is locked.');
  }

  const chosen = picked.pin ? all.find((item) => item.id === picked.pin) : undefined;
  const chosenSpecies = getSpecies(chosen?.species);
  const place = picked.place;
  const bottom = barSpace + (wide ? 24 : 12);

  return (
    <View style={styles.screen}>
      <ParkMap
        ref={map}
        width={width}
        height={height}
        pins={pins}
        route={drive?.points}
        trails={lines}
        me={me}
        padding={{ top: insets.top + (wide ? 90 : 70), bottom: bottom + 110 }}
        onPin={(pin) => setPicked({ pin })}
        onPlace={(next) => setPicked({ place: next })}
      />

      <LinearGradient
        colors={['rgba(14,11,11,0.75)', 'rgba(14,11,11,0)']}
        style={[styles.shade, { height: insets.top + (wide ? 170 : 90) }]}
      />
      <View style={[styles.top, { top: insets.top + (wide ? 96 : 10) }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingHorizontal: gutter, alignItems: 'center' }}>
          {wide ? null : <RoundButton icon="home-outline" label="Home" onPress={() => router.dismissTo('/')} />}
          {AGES.map((option, index) => (
            <Chip key={option.label} label={option.label} on={age === index} onPress={() => setAge(index)} />
          ))}
          {logged.map((id) => (
            <Chip
              key={id}
              label={getSpecies(id)?.name ?? id}
              on={animal === id}
              onPress={() => setAnimal(animal === id ? undefined : id)}
            />
          ))}
        </ScrollView>
      </View>

      <View style={[styles.side, { right: gutter, bottom: bottom + (chosen || place || drive ? 128 : 0) }]}>
        <RoundButton icon="add" label="Zoom in" onPress={() => map.current?.zoom(2)} />
        <RoundButton icon="remove" label="Zoom out" onPress={() => map.current?.zoom(0.5)} />
        <RoundButton
          icon={recording ? 'stop' : 'footsteps-outline'}
          label={recording ? 'Stop recording my trail' : 'Record my trail'}
          onPress={toggleTrail}
        />
        <RoundButton icon={finding ? 'hourglass-outline' : 'locate'} label="Where am I?" onPress={findMe} />
        <RoundButton icon="camera" label="Log a sighting" onPress={() => router.push('/log')} />
      </View>

      {recording ? (
        <Glass strong radius={14} style={[styles.recording, { left: gutter, bottom: bottom + (chosen || place || drive ? 128 : 0) }]}>
          <View style={styles.dot} />
          <Text style={styles.small}>{allTrails[0]?.km.toFixed(1) ?? '0.0'} km</Text>
        </Glass>
      ) : null}

      {chosen && chosenSpecies ? (
        <Card bottom={bottom} gutter={gutter} onClose={() => setPicked({})}>
          <Image source={chosenSpecies.photo} style={styles.thumb} contentFit="cover" />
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
        </Card>
      ) : place ? (
        <Card bottom={bottom} gutter={gutter} onClose={() => setPicked({})}>
          <View style={styles.icon}>
            <Ionicons name={placeIcon(place.kind)} size={24} color={Colors.ink} />
          </View>
          <View style={styles.words}>
            <Text style={styles.title}>{place.name}</Text>
            <Text style={styles.text}>
              {KIND_NAMES[place.kind]}
              {nearestRoad(place)?.name ? ` on the ${nearestRoad(place)!.name}` : ''}
            </Text>
          </View>
          {place.kind === 'camp' || place.kind === 'gate' || place.kind === 'small' ? (
            <SignButton label="Plan" onPress={() => router.navigate({ pathname: '/plan', params: { from: place.name } })} />
          ) : null}
        </Card>
      ) : drive ? (
        <Card bottom={bottom} gutter={gutter} onClose={() => currentDrive.set(null)}>
          <View style={styles.words}>
            <Text style={styles.title}>Drive from {drive.from}</Text>
            <Text style={styles.text}>
              {Math.round(drive.km)} km. {drive.backBy}
            </Text>
          </View>
        </Card>
      ) : null}
    </View>
  );
}

function Card(props: { bottom: number; gutter: number; onClose: () => void; children: React.ReactNode }) {
  return (
    <Glass strong radius={22} style={[styles.card, { left: props.gutter, right: props.gutter, bottom: props.bottom }]}>
      {props.children}
      <RoundButton icon="close" label="Close" onPress={props.onClose} />
    </Glass>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0E0B0B', overflow: 'hidden' },
  top: { position: 'absolute', left: 0, right: 0 },
  shade: { position: 'absolute', top: 0, left: 0, right: 0, pointerEvents: 'none' },
  side: { position: 'absolute', gap: 10 },
  recording: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 14,
  },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FF5147' },
  small: { fontFamily: Fonts.bold, fontSize: 15, paddingTop: 2, color: Colors.text },
  card: {
    position: 'absolute',
    maxWidth: 560,
    minHeight: 104,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: 14,
  },
  thumb: { width: 92, height: 76, borderRadius: 14 },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.sign,
  },
  words: { flex: 1, gap: 2 },
  title: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 24, letterSpacing: -0.3, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
});
