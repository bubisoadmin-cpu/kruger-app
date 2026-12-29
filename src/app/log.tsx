// Add a sighting: tap the animal, the number, and save. Photo and note if you like.
// The same screen changes one you saved before, when it is opened with that sighting's id.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { RoundButton, SignButton } from '@/components/buttons';
import { Identifier } from '@/components/identifier';
import { tell } from '@/components/message';
import { OwnPhoto } from '@/components/photo';
import { SpotPicker } from '@/components/spot-picker';
import { When, whenText } from '@/components/when';
import { BIRDS, getSpecies, isProtected, MAMMALS, searchSpecies, type Species } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { describe, fromMap, insidePark, nearestRoad, toMap } from '@/lib/geo';
import { buzz } from '@/lib/buzz';
import { canIdentify } from '@/lib/identify';
import { isPractice, whereAmI, type Fix } from '@/lib/location';
import { keepPhoto } from '@/lib/photo-files';
import { readQuickNote } from '@/lib/quick-log';
import { addSighting, changeSighting, sightings } from '@/lib/sightings';
import { getSettings, useSettings } from '@/lib/settings';
import { choosePhoto, takePhoto } from '@/lib/take-photo';

export default function LogScreen() {
  const params = useLocalSearchParams<{ species?: string; id?: string; ask?: string }>();
  const [old] = useState(() => sightings.get().find((item) => item.id === params.id));
  const { width, insets, gutter } = useLayout();
  const { savePosition } = useSettings();
  const [species, setSpecies] = useState(() => getSpecies(old?.species ?? params.species));
  const [words, setWords] = useState('');
  const [count, setCount] = useState(old?.count ?? 1);
  const [note, setNote] = useState(old?.note ?? '');
  const [place, setPlace] = useState(old?.place ?? '');
  const [photo, setPhoto] = useState<string>();
  const [keptPhoto, setKeptPhoto] = useState(old?.photo);
  const [at, setAt] = useState(old?.at); // empty means "just now"
  const [panel, setPanel] = useState<'when' | 'where'>();
  // The identifier, open with a photo or without one.
  const [asking, setAsking] = useState<{ photo?: string } | undefined>(params.ask && canIdentify() ? {} : undefined);
  const [fix, setFix] = useState<Fix>();
  // The place you pointed out on the map. It wins over the GPS.
  const [spot, setSpot] = useState<Fix | undefined>(old?.latitude === undefined ? undefined : { latitude: old.latitude, longitude: old.longitude! });
  const [gps, setGps] = useState('Finding where you are…');
  const [saving, setSaving] = useState(false);

  // Start looking for the GPS position straight away, so it is ready when you save.
  useEffect(() => {
    if (old) return;
    let open = true;
    whereAmI().then((where) => {
      if (!open) return;
      if (!where.fix) return setGps('Your phone can’t tell where you are. Type the road or place, if you know it.');
      const point = toMap(where.fix.latitude, where.fix.longitude);
      if (!insidePark(point)) return setGps('You’re outside the park, so type where you saw it.');
      setFix(where.fix);
      const spot = describe(point);
      setPlace((typed) => typed || spot);
      if (isPractice()) return setGps('A pretend position, because you chose a place on the map.');
      setGps(getSettings().savePosition ? 'Your GPS position is saved with it.' : 'Only the road is saved, not your exact position.');
    });
    return () => {
      open = false;
    };
  }, [old]);

  // The ones you log most come first.
  const list = useMemo(() => {
    if (words.trim()) return searchSpecies(words);
    const times = new Map<string, number>();
    for (const item of sightings.get()) times.set(item.species, (times.get(item.species) ?? 0) + 1);
    return [...MAMMALS, ...BIRDS].sort((a, b) => (times.get(b.id) ?? 0) - (times.get(a.id) ?? 0));
  }, [words]);

  // Typed a different road from the one you are on? Then the GPS position is not where it was.
  const typedRoad = place.match(/\b[HS]\d+(-\d)?\b/i)?.[0].toUpperCase();
  const here = useMemo(() => fix && nearestRoad(toMap(fix.latitude, fix.longitude))?.name, [fix]);
  const elsewhere = Boolean(fix && typedRoad && here && typedRoad !== here);
  const pin = spot ?? (elsewhere || !savePosition || at ? undefined : fix);
  const start = spot ?? fix;

  async function save() {
    if (!species || saving) return;
    setSaving(true);
    try {
      const kept = photo ? await keepPhoto(photo) : undefined;
      const sighting = {
        species: species.id,
        count,
        at: at ?? Date.now(),
        latitude: pin?.latitude,
        longitude: pin?.longitude,
        place: place.trim() || undefined,
        note: note.trim() || undefined,
        photo: kept?.name ?? keptPhoto,
      };
      if (old) changeSighting(old.id, sighting);
      else addSighting(sighting);
      buzz('done');
      router.back();
    } catch {
      setSaving(false);
      tell('That photo couldn’t be saved', 'Try a different photo, or remove it and save without one.');
    }
  }

  const quick = useMemo(() => readQuickNote(words), [words]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/sightings'));
  const columns = Math.max(3, Math.floor(Math.min(width, 900) / 130));

  const identifier = asking ? (
    <Identifier
      bingo={!old && !species}
      photo={asking.photo}
      onClose={() => (params.ask && !species ? close() : setAsking(undefined))}
      onPick={(found, picked) => {
        setSpecies(found);
        setPhoto(picked);
        setAsking(undefined);
      }}
    />
  ) : null;

  if (!species) {
    return (
      <View style={[styles.screen, { paddingTop: Platform.OS === 'ios' ? Spacing.md : insets.top + Spacing.md }]}>
        <View style={[styles.bar, styles.first, { paddingHorizontal: gutter }]}>
          <RoundButton icon="chevron-back" label="Back" onPress={close} />
          <Text accessibilityRole="header" style={[styles.heading, styles.title]}>
            What did you see?
          </Text>
        </View>
        <View style={{ paddingHorizontal: gutter }}>
          <TextInput
            value={words}
            onChangeText={setWords}
            placeholder="Search animals and birds"
            placeholderTextColor={Colors.textSoft}
            autoCorrect={false}
            style={styles.input}
          />
          <Text style={[styles.hint, styles.tip]}>Or type it all at once: 2 lions S114</Text>
          {canIdentify() && !words ? <SignButton wide quiet icon="paw-outline" label="Not sure? Ask with a photo" onPress={() => setAsking({})} /> : null}
          {quick && !isProtected(words) ? (
            <SignButton
              wide
              label={`${quick.count > 1 ? `${quick.count} × ` : ''}${quick.species.name}${quick.place ? `, ${quick.place}` : ''}`}
              onPress={() => {
                setSpecies(quick.species);
                setCount(quick.count);
                if (quick.place) setPlace(quick.place);
              }}
            />
          ) : null}
        </View>
        {isProtected(words) ? (
          <View style={{ padding: gutter }}>
            <Text style={styles.heading}>Keep this one to yourself</Text>
            <Text style={styles.text}>
              Rhinos and pangolins are never logged in this app. Poachers look for exactly this kind of
              information. Enjoy the moment, and don’t share where it was.
            </Text>
          </View>
        ) : (
          <FlatList
            key={columns}
            data={list}
            numColumns={columns}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={18}
            contentContainerStyle={{ padding: gutter - 4, paddingBottom: insets.bottom + 40 }}
            ListEmptyComponent={quick ? undefined : <Text style={[styles.text, { padding: 4 }]}>Nothing called “{words}” here. Try a shorter word.</Text>}
            renderItem={({ item }) => <Choice species={item} share={1 / columns} onPress={() => setSpecies(item)} />}
          />
        )}
        {identifier}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.screen, { paddingTop: Platform.OS === 'ios' ? Spacing.md : insets.top + Spacing.md }]}>
      <View style={[styles.bar, { paddingHorizontal: gutter }]}>
        <RoundButton icon="chevron-back" label="Choose another animal" onPress={() => setSpecies(undefined)} />
        <RoundButton icon="close" label="Close" onPress={close} />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: gutter, paddingTop: 0, paddingBottom: insets.bottom + 40, gap: Spacing.lg, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        <View style={styles.hero}>
          {!photo && keptPhoto ? (
            <OwnPhoto name={keptPhoto} style={StyleSheet.absoluteFill} />
          ) : (
            <Image source={photo ?? species.photo} style={StyleSheet.absoluteFill} contentFit="cover" />
          )}
        </View>
        <Text accessibilityRole="header" style={styles.name}>
          {species.name}
        </Text>

        <View style={styles.row}>
          <Text style={styles.label}>How many?</Text>
          <View style={styles.counter}>
            <RoundButton icon="remove" label="One fewer" onPress={() => setCount(Math.max(1, count - 1))} />
            <Text style={styles.count}>{count}</Text>
            <RoundButton icon="add" label="One more" onPress={() => setCount(count < 10 ? count + 1 : count + 5)} />
          </View>
        </View>

        <View style={styles.buttons}>
          {Platform.OS === 'web' ? null : (
            <SignButton quiet icon="camera-outline" label="Take photo" onPress={async () => setPhoto((await takePhoto()) ?? photo)} />
          )}
          <SignButton quiet icon="image-outline" label={photo || keptPhoto ? 'Change photo' : 'Choose photo'} onPress={async () => setPhoto((await choosePhoto()) ?? photo)} />
          {photo && canIdentify() ? <SignButton quiet icon="paw-outline" label="What is it?" onPress={() => setAsking({ photo })} /> : null}
          {photo || keptPhoto ? <SignButton quiet icon="close" label="Remove photo" onPress={() => (setPhoto(undefined), setKeptPhoto(undefined))} /> : null}
        </View>

        <View>
          <TextInput
            value={place}
            onChangeText={setPlace}
            placeholder="Where? For example S114, near Skukuza"
            placeholderTextColor={Colors.textSoft}
            style={styles.input}
          />
          <View style={styles.gps}>
            <Ionicons name={pin ? 'location' : 'location-outline'} size={16} color={Colors.sign} />
            <Text style={styles.hint}>
              {spot ? 'It has a pin on the map.' : elsewhere ? `You’re on the ${here} now, so this won’t get a pin on the map.` : old || at ? 'No pin on the map yet.' : gps}
            </Text>
          </View>
          <View style={[styles.buttons, styles.spot]}>
            <SignButton quiet icon="map-outline" label={spot ? 'Move the pin' : 'Point it out on the map'} onPress={() => setPanel('where')} />
            <SignButton quiet icon="time-outline" label={at ? whenText(at) : 'Just now'} onPress={() => setPanel('when')} />
          </View>
        </View>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Add a note"
          placeholderTextColor={Colors.textSoft}
          multiline
          style={[styles.input, styles.note]}
        />
        <SignButton wide label={saving ? 'Saving…' : old ? 'Save changes' : 'Save sighting'} disabled={saving} onPress={save} />
      </ScrollView>
      {panel === 'when' ? <When at={at} onClose={() => setPanel(undefined)} onChange={setAt} /> : null}
      {panel === 'where' ? (
        <SpotPicker
          start={start && toMap(start.latitude, start.longitude)}
          onClose={() => setPanel(undefined)}
          onPick={(point) => {
            setSpot(fromMap(point));
            setPlace(describe(point));
            setPanel(undefined);
          }}
        />
      ) : null}
      {identifier}
    </KeyboardAvoidingView>
  );
}

function Choice({ species, share, onPress }: { species: Species; share: number; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={species.name}
      onPress={onPress}
      style={({ pressed }) => [{ width: `${share * 100}%`, padding: 4 }, pressed && { opacity: 0.7 }]}>
      <Image source={species.photo} style={styles.choicePhoto} contentFit="cover" recyclingKey={species.id} />
      <Text numberOfLines={2} style={styles.choiceName}>
        {species.name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#1B1518' },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: Spacing.md, width: '100%', maxWidth: 940, alignSelf: 'center' },
  first: { justifyContent: 'flex-start', gap: 14 },
  title: { flex: 1 },
  heading: { fontFamily: Fonts.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.8, color: Colors.text },
  text: { marginTop: Spacing.sm, fontFamily: Fonts.body, fontSize: 17, lineHeight: 25, color: Colors.textSoft },
  input: {
    minHeight: 50,
    borderRadius: 14,
    paddingHorizontal: Spacing.md,
    paddingTop: 14,
    paddingBottom: 11,
    backgroundColor: 'rgba(255,255,255,0.1)',
    fontFamily: Fonts.body,
    fontSize: 17,
    color: Colors.text,
  },
  note: { minHeight: 88, textAlignVertical: 'top' },
  hero: { width: '100%', aspectRatio: 4 / 3, borderRadius: 24, overflow: 'hidden', backgroundColor: Colors.night },
  name: { fontFamily: Fonts.display, fontSize: 34, lineHeight: 38, letterSpacing: -1, color: Colors.text },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontFamily: Fonts.medium, fontSize: 18, color: Colors.text },
  counter: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  count: { minWidth: 36, textAlign: 'center', fontFamily: Fonts.display, fontSize: 28, lineHeight: 34, paddingTop: 4, color: Colors.text },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  spot: { marginTop: 12 },
  tip: { flex: 0, marginVertical: 10 },
  gps: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  hint: { flex: 1, fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  choicePhoto: { width: '100%', aspectRatio: 1, borderRadius: 16, backgroundColor: Colors.night },
  choiceName: { minHeight: 40, paddingTop: 6, fontFamily: Fonts.medium, fontSize: 14, lineHeight: 17, color: Colors.text },
});
