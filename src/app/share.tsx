// Share a photo with the community. Everything is checked here, before anyone else can see it.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';

import { Chip, SideBySide, SignButton } from '@/components/buttons';
import { tell } from '@/components/message';
import { Box, Heading, Page, Words } from '@/components/page';
import { OwnPhoto } from '@/components/photo';
import { whenSafe } from '@/components/social/safe';
import { SendSheet } from '@/components/social/send-sheet';
import { Switch } from '@/components/switch';
import { toast } from '@/components/toast';
import { getSpecies, isProtected, searchSpecies } from '@/constants/species';
import { SAMPLE_PHOTOS } from '@/constants/samples';
import { Colors, Fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useMe } from '@/lib/accounts';
import { buzz } from '@/lib/buzz';
import { keepPhoto, photoUri } from '@/lib/photo-files';
import { themeNow } from '@/lib/rewards';
import { sightings } from '@/lib/sightings';
import { addPost, PROTECT } from '@/lib/social';
import type { Audience } from '@/lib/social-store';
import { choosePhoto, takePhoto } from '@/lib/take-photo';
import { useTrips } from '@/lib/trips';
import { getSettings } from '@/lib/settings';

type Chosen = { uri: string; name?: string; species?: string };

export default function ShareScreen() {
  const { photo: given } = useLocalSearchParams<{ photo?: string }>();
  const me = useMe();
  const { width, gutter } = useLayout();
  const trips = useTrips();
  const seen = sightings.use();
  const [chosen, setChosen] = useState<Chosen>();
  const [animal, setAnimal] = useState('');
  const [none, setNone] = useState(false);
  const [words, setWords] = useState('');
  const [audience, setAudience] = useState<Audience>(() => (me?.child && getSettings().audience === 'everyone' ? 'followers' : getSettings().audience));
  const [entered, setEntered] = useState(false);
  const [busy, setBusy] = useState(false);
  const [friends, setFriends] = useState(false);
  const sending = useRef(false);
  const [theme] = useState(() => themeNow());

  const mine = useMemo(() => {
    const all = new Map<string, string | undefined>();
    for (const one of seen) if (one.photo) all.set(one.photo, one.species);
    for (const trip of trips) for (const photo of trip.photos) if (!all.has(photo.name)) all.set(photo.name, undefined);
    const list = [...all].map(([name, species]) => ({ name, species }));
    return given ? list.filter((one) => one.name === given).concat(list.filter((one) => one.name !== given)) : list;
  }, [seen, trips, given]);
  const [many, setMany] = useState(36);
  const across = Math.min(width - gutter * 2, 640);
  const size = Math.floor((across - 9) / 4);

  const species = searchSpecies(animal).find((one) => one.name.toLowerCase() === animal.trim().toLowerCase());
  const hints = animal.trim().length > 1 && !species ? searchSpecies(animal).slice(0, 5) : [];

  if (!me)
    return (
      <Page title="Share a photo" intro="You need an account for this: a username, a password and a picture." home="/community">
        <View style={{ marginTop: 22 }}>
          <SideBySide>
            <SignButton label="Create my account" onPress={() => router.push('/account')} />
          </SideBySide>
        </View>
      </Page>
    );

  async function use(name: string, of?: string) {
    setChosen({ uri: await photoUri(name), name, species: of });
    setAnimal(getSpecies(of)?.name ?? '');
    setNone(false);
  }
  const fresh = (uri?: string) => {
    if (!uri) return;
    setChosen({ uri });
    setAnimal('');
    setNone(false);
  };

  // Nothing leaves this screen, to friends or to everyone, before the photo is checked.
  async function check(then: () => void) {
    if (!chosen || busy) return;
    const all = `${words} ${animal}`;
    if (isProtected(all)) return tell(PROTECT.title, PROTECT.text);
    if (!none && !animal.trim()) return tell('Which animal is it?', 'Type its name, or tap “No animal in it”.');
    setBusy(true);
    // The photos that come with the app were checked when it was made.
    await whenSafe(chosen.name && SAMPLE_PHOTOS[chosen.name] ? [] : [chosen.uri], all, then, species?.id);
    if (!sending.current) setBusy(false);
  }

  async function send() {
    sending.current = true;
    setBusy(true);
    try {
      const kept = await keepPhoto(chosen!.uri);
      addPost({ photo: kept.name, width: kept.width, height: kept.height, species: species?.id, words: words.trim(), audience, ...(entered ? { theme: theme.id } : null) });
      buzz('done');
      toast(audience === 'me' ? 'Kept on your profile, only for you' : 'Shared');
      router.dismissTo('/community');
    } catch {
      sending.current = false;
      setBusy(false);
      tell('That photo couldn’t be saved', 'Check that your phone has some free space, then try again.');
    }
  }

  return (
    <Page
      onEnd={() => setMany((old) => (old < mine.length ? old + 24 : old))}
      title="Share a photo"
      home="/community"
      foot={
        chosen ? (
          <SideBySide>
            {me.child ? null : <SignButton quiet icon="paper-plane-outline" disabled={busy} label="Send to friends" onPress={() => check(() => setFriends(true))} />}
            <SignButton disabled={busy} label={busy ? 'Checking the photo…' : audience === 'me' ? 'Keep it' : 'Share it'} onPress={() => check(() => void send())} />
          </SideBySide>
        ) : undefined
      }>
      {chosen ? (
        <>
          <View style={styles.preview}>
            <Image source={chosen.uri} style={StyleSheet.absoluteFill} contentFit="cover" />
            {busy ? (
              <View style={styles.busy}>
                <ActivityIndicator color={Colors.sign} size="large" />
              </View>
            ) : null}
          </View>
          <SideBySide>
            <SignButton quiet label="Choose another" onPress={() => setChosen(undefined)} />
          </SideBySide>
          <Box label="Which animal is it?" value={animal} onChangeText={(text) => (setAnimal(text), setNone(false))} placeholder="Leopard" autoCorrect={false} />
          {isProtected(animal) ? <Text style={styles.stop}>{PROTECT.text}</Text> : null}
          <View style={styles.chips}>
            {hints.map((one) => (
              <Chip key={one.id} label={one.name} onPress={() => setAnimal(one.name)} />
            ))}
            {animal ? null : <Chip label="No animal in it" on={none} onPress={() => setNone(!none)} />}
          </View>
          <Box label="Say something about it" value={words} onChangeText={setWords} maxLength={300} multiline placeholder="What happened?" />
          <Text style={styles.label}>Who can see it</Text>
          <SideBySide>
            {me.child ? null : <Chip label="Everyone" on={audience === 'everyone'} onPress={() => setAudience('everyone')} />}
            <Chip label="Followers" on={audience === 'followers'} onPress={() => setAudience('followers')} />
            <Chip label="Only me" on={audience === 'me'} onPress={() => setAudience('me')} />
          </SideBySide>
          <View style={styles.enter}>
            <View style={{ flex: 1 }}>
              <Text style={styles.enterTitle}>Enter it for this week</Text>
              <Words>The photo theme is “{theme.title}”.</Words>
            </View>
            <Switch label="Enter it for this week’s photo theme" on={entered} onChange={setEntered} />
          </View>
          <View style={styles.safe}>
            <Ionicons name="location-outline" size={22} color={Colors.leaf} />
            <Text style={styles.safeText}>Where and when you took it is removed before anyone sees it.</Text>
          </View>
          {friends ? <SendSheet picture={{ uri: chosen.uri, species: species?.id }} start={words} onClose={() => setFriends(false)} onSent={() => router.dismissTo('/community')} /> : null}
        </>
      ) : (
        <>
          <View style={{ marginTop: 20 }}>
            <SideBySide>
              <SignButton icon="camera" label="Take one" onPress={async () => fresh(await takePhoto())} />
              <SignButton quiet icon="images-outline" label="From my phone" onPress={async () => fresh(await choosePhoto())} />
            </SideBySide>
          </View>
          {mine.length ? <Heading>From your trips and sightings</Heading> : null}
          <View style={styles.grid}>
            {mine.slice(0, many).map((one) => (
              <Pressable key={one.name} accessibilityRole="button" accessibilityLabel={`Use this photo${one.species ? ` of a ${getSpecies(one.species)?.name}` : ''}`} onPress={() => use(one.name, one.species)} style={({ pressed }) => pressed && { opacity: 0.6 }}>
                <OwnPhoto name={one.name} style={{ width: size, height: size, borderRadius: 8, backgroundColor: Colors.panel }} />
              </Pressable>
            ))}
          </View>
        </>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  preview: { width: '100%', aspectRatio: 1.25, marginTop: 18, marginBottom: 10, borderRadius: 18, overflow: 'hidden', backgroundColor: Colors.panel },
  busy: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(30,22,25,0.6)' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  label: { marginTop: 22, marginBottom: 10, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
  stop: { marginTop: 10, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 23, color: Colors.sign },
  enter: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 24 },
  enterTitle: { fontFamily: Fonts.medium, fontSize: 17, lineHeight: 23, color: Colors.text },
  safe: { flexDirection: 'row', gap: 10, marginTop: 24 },
  safeText: { flex: 1, fontFamily: Fonts.body, fontSize: 16, lineHeight: 22, color: Colors.textSoft },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
});
