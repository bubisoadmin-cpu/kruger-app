// Report someone who breaks the park's rules. Quick: what, the number plate, done. Where and when
// fill themselves in, also with no signal.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Chip, SideBySide, SignButton, SmallButton } from '@/components/buttons';
import { tell } from '@/components/message';
import { Box, Line, Page, Words } from '@/components/page';
import { callPark } from '@/components/park-call';
import { OwnPhoto } from '@/components/photo';
import { SpotPicker } from '@/components/spot-picker';
import { toast } from '@/components/toast';
import { When, whenText } from '@/components/when';
import { BROKEN_RULES, PARK_REPORTS, type BrokenRule } from '@/constants/park-reports';
import { Colors, Fonts } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { buzz } from '@/lib/buzz';
import { describe, fromMap, insidePark, toMap } from '@/lib/geo';
import { isPractice, whereAmI, type Fix } from '@/lib/location';
import { dropPhoto, keepPhoto } from '@/lib/photo-files';
import { reports, saveReport, type Report } from '@/lib/reports';
import { choosePhoto, takePhoto } from '@/lib/take-photo';

const MOST = 4;

export default function ReportDriverScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const me = useMe();
  const old = reports.use().find((one) => one.id === id);
  if (me?.child)
    return (
      <Page title="Report a driver">
        <Words>Please ask a grown-up in the car to do this.</Words>
      </Page>
    );
  return <Form key={old?.id ?? 'new'} old={old} />;
}

function Form({ old }: { old?: Report }) {
  const waiting = reports.use().length;
  const [rules, setRules] = useState<BrokenRule[]>(old?.rules ?? []);
  const [plate, setPlate] = useState(old?.plate ?? '');
  const [car, setCar] = useState(old?.car ?? '');
  const [note, setNote] = useState(old?.note ?? '');
  const [photos, setPhotos] = useState(old?.photos ?? []);
  const [at, setAt] = useState(() => old?.at ?? Date.now());
  const [spot, setSpot] = useState<Fix | undefined>(old?.latitude === undefined ? undefined : { latitude: old.latitude, longitude: old.longitude! });
  const [looking, setLooking] = useState(!old);
  const [place, setPlace] = useState(old?.place);
  const [panel, setPanel] = useState<'when' | 'where'>();
  const [adding, setAdding] = useState(false);

  // Where you are when you open this. GPS needs no signal. A pretend place never goes in a report.
  useEffect(() => {
    if (old || isPractice()) return;
    let open = true;
    whereAmI().then(({ fix }) => {
      if (!open) return;
      if (fix && insidePark(toMap(fix.latitude, fix.longitude))) setSpot((now) => now ?? fix);
      setLooking(false);
    });
    return () => {
      open = false;
    };
  }, [old]);
  const point = spot && toMap(spot.latitude, spot.longitude);
  const where = place ?? (point ? describe(point) : '');
  const finding = looking && !spot && !isPractice();

  const press = (rule: BrokenRule) => setRules((now) => (now.includes(rule) ? now.filter((one) => one !== rule) : [...now, rule]));
  async function add(get: () => Promise<string | undefined>) {
    const uri = await get();
    if (!uri) return;
    setAdding(true);
    try {
      const { name } = await keepPhoto(uri);
      setPhotos((now) => [...now, name]);
    } catch {
      tell('That photo couldn’t be used', 'Please try another one.');
    }
    setAdding(false);
  }
  const removePhoto = (name: string) => {
    if (!old?.photos.includes(name)) dropPhoto(name);
    setPhotos((now) => now.filter((one) => one !== name));
  };
  function save() {
    if (!rules.length) return tell('What did they do?', 'Choose at least one.');
    if (!plate.trim() && !car.trim() && !photos.length) return tell('Which car was it?', 'Fill in the number plate, say what the car looks like, or add a photo. Without that nobody can find it.');
    if (rules.includes('other') && !note.trim()) return tell('What happened?', 'You chose “Something else”, so please write a few words in the note.');
    old?.photos.filter((name) => !photos.includes(name)).forEach((name) => dropPhoto(name));
    const id = saveReport({ id: old?.id, told: old?.told, at, rules, plate: plate.trim().replace(/\s+/g, ' ').toUpperCase(), car: car.trim(), note: note.trim(), photos, place: where, ...spot });
    buzz('done');
    if (old) toast('Saved');
    if (old && router.canGoBack()) router.back();
    else router.replace({ pathname: '/driver-report', params: { id } });
  }
  const leave = () => {
    photos.filter((name) => !old?.photos.includes(name)).forEach((name) => dropPhoto(name));
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <Page
      title={old ? 'Change the report' : 'Report a driver'}
      onBack={leave}
      foot={
        <SideBySide>
          <SignButton disabled={adding} label={adding ? 'One moment…' : old ? 'Save' : 'Save and pass it on'} onPress={save} />
        </SideBySide>
      }>
      <View style={styles.safe}>
        <Ionicons name="hand-left" size={24} color={Colors.sign} />
        <Text style={styles.safeText}>Driving? Stop first, or let a passenger do this. Don’t follow them or speak to them.</Text>
      </View>
      {old ? null : <Line icon="call-outline" title="Danger now, or poachers?" text={`Phone ${PARK_REPORTS.office} straight away`} onPress={callPark} />}
      {old || !waiting ? null : <Line icon="document-text-outline" title="Your reports" end={String(waiting)} onPress={() => router.push('/driver-reports')} />}

      <Text style={[styles.label, styles.first]}>What did they do?</Text>
      <SideBySide across={2} gap={8}>
        {BROKEN_RULES.map((rule) => (
          <Chip key={rule.id} label={rule.short} on={rules.includes(rule.id)} onPress={() => press(rule.id)} />
        ))}
      </SideBySide>

      <Box label="Number plate" value={plate} onChangeText={(text) => setPlate(text.toUpperCase())} autoCapitalize="characters" autoCorrect={false} maxLength={14} placeholder="ABC 123 MP" style={styles.plate} />
      <Box label="What does the car look like?" value={car} onChangeText={setCar} maxLength={80} placeholder="White Toyota Fortuner" />

      <View style={styles.part}>
        <Text style={styles.label}>Where and when</Text>
        <View style={styles.fact}>
          <Ionicons name={spot ? 'location' : 'location-outline'} size={22} color={Colors.sign} />
          <Text style={styles.factText}>{where || (finding ? 'Finding where you are…' : 'Not known yet. Point it out on the map.')}</Text>
          <SmallButton label={where ? 'Change' : 'Map'} spoken={where ? 'Change the place' : 'Point it out on the map'} onPress={() => setPanel('where')} />
        </View>
        <View style={styles.fact}>
          <Ionicons name="time" size={22} color={Colors.sign} />
          <Text style={styles.factText}>{whenText(at)}</Text>
          <SmallButton label="Change" spoken="Change the time" onPress={() => setPanel('when')} />
        </View>
      </View>

      <View style={styles.part}>
        <Text style={styles.label}>Photos, if you have any</Text>
        {photos.length ? (
          <View style={styles.photos}>
            {photos.map((name) => (
              <View key={name}>
                <OwnPhoto name={name} style={styles.photo} contentFit="cover" />
                <Pressable accessibilityRole="button" accessibilityLabel="Take this photo away" onPress={() => removePhoto(name)} style={styles.away}>
                  <Ionicons name="close" size={20} color="#FFFFFF" />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
        <SideBySide>
          <SignButton quiet icon="camera-outline" disabled={adding || photos.length >= MOST} label="Camera" onPress={() => add(() => takePhoto(false))} />
          <SignButton quiet icon="images-outline" disabled={adding || photos.length >= MOST} label="Photos" onPress={() => add(choosePhoto)} />
        </SideBySide>
      </View>
      <Box label="Anything else, if you want" value={note} onChangeText={setNote} multiline maxLength={500} placeholder="Two people got out next to the lions" />
      <View style={styles.end}>
        <Words>Only report what you saw yourself. Only you can see this. It never goes to the Community.</Words>
      </View>

      {panel === 'when' ? <When title="When was it?" at={at} onClose={() => setPanel(undefined)} onChange={(next) => setAt(next ?? Date.now())} /> : null}
      {panel === 'where' ? (
        <SpotPicker
          start={point}
          onClose={() => setPanel(undefined)}
          onPick={(picked) => {
            setSpot(fromMap(picked));
            setPlace(describe(picked));
            setPanel(undefined);
          }}
        />
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  safe: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 14, borderRadius: 16, padding: 16, backgroundColor: Colors.panel },
  safeText: { flex: 1, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
  label: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
  first: { marginTop: 22, marginBottom: 10 },
  plate: { fontFamily: Fonts.bold, fontSize: 21, letterSpacing: 1.5 },
  part: { gap: 10, marginTop: 24 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  factText: { flex: 1, fontFamily: Fonts.body, fontSize: 17, lineHeight: 23, color: Colors.text },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photo: { width: 132, height: 99, borderRadius: 12, backgroundColor: Colors.panel },
  away: { position: 'absolute', right: 0, top: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: 'rgba(30,22,25,0.6)' },
  end: { marginTop: 18 },
});
