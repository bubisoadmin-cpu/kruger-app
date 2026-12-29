// Two things: which animal is on the photo you just took (tap it and it is logged), and, for a
// sighting you logged before, its details: how many, where, and a note.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { RoundButton, SignButton } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { OwnPhoto } from '@/components/photo';
import { SpotPicker } from '@/components/spot-picker';
import { toast } from '@/components/toast';
import { When, whenText } from '@/components/when';
import { BIRDS, getSpecies, isProtected, MAMMALS, searchSpecies, type Species } from '@/constants/species';
import { Colors, Fonts, NoRing, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { buzz } from '@/lib/buzz';
import { describe, fromMap, insidePark, toMap } from '@/lib/geo';
import { canIdentify } from '@/lib/identify';
import { whereAmI, type Fix } from '@/lib/location';
import { freshPhoto, logPhoto } from '@/lib/log-photo';
import { readQuickNote } from '@/lib/quick-log';
import { changeSighting, sightings, type Sighting } from '@/lib/sightings';
import { takePhoto } from '@/lib/take-photo';

const close = () => (router.canGoBack() ? router.back() : router.replace('/sightings'));

export default function LogScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const old = sightings.use().find((item) => item.id === id);
  return old ? <Details key={old.id} old={old} /> : <NewSighting />;
}

// ---- A new one: the photo is there, now which animal is it? ----

function NewSighting() {
  const { insets, gutter } = useLayout();
  const [photo, setPhoto] = useState(freshPhoto);
  const [busy, setBusy] = useState(false);

  async function choose(species: Species, more?: { count?: number; place?: string }) {
    if (!photo || busy) return;
    setBusy(true);
    const id = await logPhoto(species.id, photo, more);
    setBusy(false);
    if (id) close();
  }

  const top = { paddingTop: Platform.OS === 'ios' ? Spacing.md : insets.top + Spacing.md };
  if (!photo)
    return (
      <View style={[styles.screen, top]}>
        <Dusk />
        <View style={[styles.bar, styles.first, { paddingHorizontal: gutter }]}>
          <RoundButton icon="chevron-back" label="Back" onPress={close} />
          <Text accessibilityRole="header" style={[styles.heading, styles.title]}>
            Add a sighting
          </Text>
        </View>
        <View style={{ paddingHorizontal: gutter, gap: Spacing.lg }}>
          <Text style={styles.text}>Every sighting starts with a photo, taken there and then. That way everyone can trust what’s on the map.</Text>
          <SignButton wide icon="camera" label="Take a photo" onPress={async () => setPhoto(await takePhoto())} />
        </View>
      </View>
    );
  return (
    <View style={[styles.screen, top]}>
      <Dusk />
      <Pick photo={photo} busy={busy} onChoose={choose} />
    </View>
  );
}

type PickProps = { photo?: string; busy?: boolean; onBack?: () => void; onChoose: (species: Species, more?: { count?: number; place?: string }) => void };
function Pick({ photo, busy, onBack = close, onChoose }: PickProps) {
  const { width, insets, gutter } = useLayout();
  const [words, setWords] = useState('');
  // The ones you log most come first.
  const list = useMemo(() => {
    if (words.trim()) return searchSpecies(words);
    const times = new Map<string, number>();
    for (const item of sightings.get()) times.set(item.species, (times.get(item.species) ?? 0) + 1);
    return [...MAMMALS, ...BIRDS].sort((a, b) => (times.get(b.id) ?? 0) - (times.get(a.id) ?? 0));
  }, [words]);
  const quick = useMemo(() => readQuickNote(words), [words]);
  const columns = Math.max(3, Math.floor(Math.min(width, 900) / 130));

  return (
    <>
      <View style={[styles.bar, styles.first, { paddingHorizontal: gutter }]}>
        <RoundButton icon="chevron-back" label="Back" onPress={onBack} />
        <Text accessibilityRole="header" style={[styles.heading, styles.title]}>
          {busy ? 'Saving…' : 'What did you see?'}
        </Text>
        {photo ? <Image source={photo} style={styles.shot} contentFit="cover" accessibilityLabel="Your photo" /> : null}
      </View>
      <View style={{ paddingHorizontal: gutter, gap: 10, paddingBottom: 10 }}>
        {photo && canIdentify() && !words ? (
          <SignButton wide icon="sparkles-outline" label="Not sure? Find out" onPress={() => router.replace({ pathname: '/identify', params: { live: '1' } })} />
        ) : null}
        <TextInput
          value={words}
          onChangeText={setWords}
          placeholder="Search animals and birds"
          placeholderTextColor={Colors.textSoft}
          autoCorrect={false}
          style={[styles.input, NoRing]}
        />
        {quick && !isProtected(words) ? (
          <SignButton
            wide
            label={`${quick.count > 1 ? `${quick.count} × ` : ''}${quick.species.name}${quick.place ? `, ${quick.place}` : ''}`}
            onPress={() => onChoose(quick.species, quick)}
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
          renderItem={({ item }) => <Choice species={item} share={1 / columns} onPress={() => onChoose(item)} />}
        />
      )}
    </>
  );
}

// ---- The details of one you logged before ----

function Details({ old }: { old: Sighting }) {
  const { insets, gutter } = useLayout();
  const [species, setSpecies] = useState(() => getSpecies(old.species));
  const [choosing, setChoosing] = useState(!species);
  const [count, setCount] = useState(old.count);
  const [note, setNote] = useState(old.note ?? '');
  const [typed, setTyped] = useState<string>(); // undefined until you change the place yourself
  const [at, setAt] = useState(old.at);
  const [panel, setPanel] = useState<'when' | 'where'>();
  const [moved, setMoved] = useState<Fix>();
  const [here, setHere] = useState<Fix>();

  // The place can arrive a moment after the photo, while this screen is already open.
  const place = typed ?? old.place ?? '';
  const spot = moved ?? (old.latitude === undefined ? undefined : { latitude: old.latitude, longitude: old.longitude! });
  const nowhere = !spot;
  useEffect(() => {
    if (!nowhere) return;
    let open = true;
    whereAmI().then(({ fix }) => open && fix && insidePark(toMap(fix.latitude, fix.longitude)) && setHere(fix));
    return () => {
      open = false;
    };
  }, [nowhere]);
  const start = spot ?? here;

  function save() {
    if (!species) return;
    changeSighting(old.id, {
      species: species.id,
      count,
      at,
      note: note.trim() || undefined,
      ...(typed === undefined ? null : { place: typed.trim() || undefined }),
      ...moved,
    });
    buzz('done');
    toast('Details saved');
    close();
  }

  const top = { paddingTop: Platform.OS === 'ios' ? Spacing.md : insets.top + Spacing.md };
  if (choosing || !species)
    return (
      <View style={[styles.screen, top]}>
        <Dusk />
        <Pick
          onBack={() => (species ? setChoosing(false) : close())}
          onChoose={(found) => {
            setSpecies(found);
            setChoosing(false);
          }}
        />
      </View>
    );

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.screen, top]}>
      <Dusk />
      <View style={[styles.bar, styles.first, { paddingHorizontal: gutter }]}>
        <RoundButton icon="chevron-back" label="Back" onPress={close} />
        <Text accessibilityRole="header" style={[styles.heading, styles.title]}>
          Details
        </Text>
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: gutter, paddingTop: 0, paddingBottom: insets.bottom + 40, gap: Spacing.lg, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        <View style={styles.hero}>
          {old.photo ? <OwnPhoto name={old.photo} style={StyleSheet.absoluteFill} /> : <Image source={species.photo} style={StyleSheet.absoluteFill} contentFit="cover" />}
        </View>
        <View style={styles.row}>
          <Text style={styles.name}>{species.name}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Choose another animal" hitSlop={10} onPress={() => setChoosing(true)}>
            <Text style={styles.link}>Not this one?</Text>
          </Pressable>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>How many?</Text>
          <View style={styles.counter}>
            <RoundButton icon="remove" label="One fewer" onPress={() => setCount(Math.max(1, count - 1))} />
            <Text style={styles.count}>{count}</Text>
            <RoundButton icon="add" label="One more" onPress={() => setCount(count < 10 ? count + 1 : count + 5)} />
          </View>
        </View>

        <View>
          <TextInput
            value={place}
            onChangeText={setTyped}
            placeholder="Where? For example S114, near Skukuza"
            placeholderTextColor={Colors.textSoft}
            style={[styles.input, NoRing]}
          />
          <View style={styles.gps}>
            <Ionicons name={spot ? 'location' : 'location-outline'} size={16} color={Colors.sign} />
            <Text style={styles.hint}>{spot ? 'It’s on the map.' : 'Point it out, and it shows on the map too.'}</Text>
          </View>
          <View style={[styles.buttons, styles.spot]}>
            <SignButton quiet icon="map-outline" label={spot ? 'Move it on the map' : 'Point it out on the map'} onPress={() => setPanel('where')} />
            {/* A photo already knows when it was taken. */}
            {old.photo ? null : <SignButton quiet icon="time-outline" label={whenText(at)} onPress={() => setPanel('when')} />}
          </View>
        </View>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Add a note"
          placeholderTextColor={Colors.textSoft}
          multiline
          style={[styles.input, styles.note, NoRing]}
        />
        <SignButton wide label="Save" onPress={save} />
      </ScrollView>
      {panel === 'when' ? <When at={at} onClose={() => setPanel(undefined)} onChange={(next) => setAt(next ?? old.at)} /> : null}
      {panel === 'where' ? (
        <SpotPicker
          start={start && toMap(start.latitude, start.longitude)}
          onClose={() => setPanel(undefined)}
          onPick={(point) => {
            setMoved(fromMap(point));
            setTyped(describe(point));
            setPanel(undefined);
          }}
        />
      ) : null}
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
  screen: { flex: 1, backgroundColor: Colors.ground },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: Spacing.md, width: '100%', maxWidth: 940, alignSelf: 'center' },
  shot: { width: 52, height: 52, borderRadius: 14 },
  link: { fontFamily: Fonts.medium, fontSize: 16, color: Colors.sign },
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
  name: { flex: 1, fontFamily: Fonts.display, fontSize: 34, lineHeight: 38, letterSpacing: -1, color: Colors.text },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontFamily: Fonts.medium, fontSize: 18, color: Colors.text },
  counter: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  count: { minWidth: 36, textAlign: 'center', fontFamily: Fonts.display, fontSize: 28, lineHeight: 34, paddingTop: 4, color: Colors.text },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  spot: { marginTop: 12 },
  gps: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  hint: { flex: 1, fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  choicePhoto: { width: '100%', aspectRatio: 1, borderRadius: 16, backgroundColor: Colors.night },
  choiceName: { minHeight: 40, paddingTop: 6, fontFamily: Fonts.medium, fontSize: 14, lineHeight: 17, color: Colors.text },
});
