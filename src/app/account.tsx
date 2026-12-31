// Create your account on this phone, or change your profile.
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { SideBySide, SignButton, SmallButton } from '@/components/buttons';
import { KeepCode } from '@/components/keep-code';
import { tell } from '@/components/message';
import { Box, Line, Page, Words } from '@/components/page';
import { PasswordBox } from '@/components/password-box';
import { getSpecies, isProtected } from '@/constants/species';
import { whenSafe } from '@/components/social/safe';
import { Switch } from '@/components/switch';
import { UsernameBox } from '@/components/username-box';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { addPerson, changePerson, people, useMe } from '@/lib/accounts';
import { troubleWithPassword } from '@/lib/locks';
import { dropPhoto, keepPhoto } from '@/lib/photo-files';
import { sightings } from '@/lib/sightings';
import { choosePhoto } from '@/lib/take-photo';
import { useTrips } from '@/lib/trips';
import { troubleWith } from '@/lib/usernames';

const PICTURES =
  'leopard lion elephant giraffe zebra wild-dog cheetah chacma-baboon warthog hippo lilac-breasted-roller african-fish-eagle bateleur southern-ground-hornbill malachite-kingfisher pearl-spotted-owlet'.split(' ');

export default function AccountScreen() {
  const { id, first } = useLocalSearchParams<{ id?: string; first?: string }>();
  const { width, gutter } = useLayout();
  const me = useMe();
  const everyone = people.use();
  // Only your own account can be changed.
  const person = id && id === me?.id ? me : undefined;
  const [username, setUsername] = useState(person?.username ?? '');
  const [password, setPassword] = useState('');
  const [name, setName] = useState(person?.name ?? '');
  const [picture, setPicture] = useState(() => person?.picture ?? PICTURES.find((one) => !everyone.some((other) => other.picture === one)) ?? PICTURES[0]);
  const logged = sightings.use().length;
  const photos = useTrips().reduce((sum, trip) => sum + trip.photos.length, 0);
  const [somethingHere] = useState(!me && !person && logged + photos > 0);
  const [keep, setKeep] = useState(true);
  const [bio, setBio] = useState(person?.bio ?? '');
  const [photo, setPhoto] = useState(person?.photo);
  const [child, setChild] = useState(Boolean(person?.child));
  const [saving, setSaving] = useState(false);
  const [trouble, setTrouble] = useState<string>(); // with the password
  const [code, setCode] = useState<string>(); // to write down, once the account is made
  const back = () => (first ? router.dismissTo('/') : router.canGoBack() ? router.back() : router.replace('/settings'));

  async function save() {
    if (saving || !username) return;
    const wrong = troubleWith(username, people.get(), person?.id);
    if (wrong) return tell('Please choose another username', `${wrong}.`);
    const weak = person ? undefined : troubleWithPassword(password, username);
    if (weak) return (setTrouble(weak), tell('Please choose another password', `${weak}.`));
    if (isProtected(`${name} ${bio}`)) return tell('Please choose other words', 'Rhinos and pangolins are never mentioned in the community, to keep them safe.');
    setSaving(true);
    try {
      const part = { username, name: name.trim() || username, picture, photo, bio: bio.trim(), child };
      if (person) {
        changePerson(person.id, part);
        if (person.photo && person.photo !== photo) dropPhoto(person.photo);
        back();
      } else setCode(await addPerson(part, password, !somethingHere || keep));
    } catch {
      setSaving(false);
      tell('Your account couldn’t be saved', 'Check that your phone has some free space, then try again.');
    }
  }

  async function ownPhoto() {
    const uri = await choosePhoto();
    if (!uri) return;
    setSaving(true);
    await whenSafe([uri], '', () => void putPhoto(uri));
    setSaving(false);
  }
  async function putPhoto(uri: string) {
    try {
      const small = await keepPhoto(uri);
      if (photo && photo !== person?.photo) dropPhoto(photo);
      setPhoto(small.name);
    } catch {
      tell('That photo couldn’t be used', 'Try another one.');
    }
  }

  const across = Math.min(width, 680) - gutter * 2;
  const columns = across > 480 ? 8 : 4;
  const size = Math.floor((across - (columns - 1) * 12) / columns);

  if (code) return <KeepCode code={code} onDone={back} />;
  if (me && !person && !saving)
    return (
      <Page title="You’re logged in" intro={`As ${me.username}. Log out in Settings first to make another account.`} home="/settings">
        {null}
      </Page>
    );
  return (
    <Page
      title={person ? 'Your profile' : 'Create your account'}
      intro={person ? undefined : 'Your sightings, trips, badges and settings, just for you.'}
      home="/settings"
      most={680}
      right={first ? <SmallButton label="Not now" onPress={back} /> : undefined}>
      <UsernameBox value={username} me={person?.id} onChange={setUsername} />
      {person ? null : <PasswordBox fresh label="Password" hint="At least 8 letters, numbers or signs" trouble={trouble} value={password} onChange={(text) => (setPassword(text), setTrouble(undefined))} />}
      <Box label="Your name" hint="If you like. A first name or nickname is enough." value={name} onChangeText={setName} maxLength={24} autoCorrect={false} />
        <Text style={styles.label}>Your picture</Text>
        {person ? (
        <View style={styles.own}>
          <Avatar picture={picture} photo={photo} size={76} />
          <View style={{ flex: 1 }}>
            <SideBySide>
              <SignButton quiet label={photo ? 'Other photo' : 'Your own photo'} onPress={ownPhoto} />
              {photo ? <SignButton quiet label="Use an animal" onPress={() => setPhoto(undefined)} /> : null}
            </SideBySide>
          </View>
        </View>
        ) : null}
        <View style={styles.pictures}>
          {PICTURES.map((one) => (
            <Pressable
              key={one}
              accessibilityRole="button"
              accessibilityState={{ selected: !photo && picture === one }}
              accessibilityLabel={getSpecies(one)?.name}
              onPress={() => (setPicture(one), setPhoto(undefined))}>
              <Image
                source={getSpecies(one)?.photo}
                contentFit="cover"
                style={[styles.picture, { width: size, height: size, borderRadius: size / 2 }, !photo && picture === one && styles.on]}
              />
            </Pressable>
          ))}
        </View>
{person ? <Box label="A line about you" hint="People see this on your profile. Leave out your surname, phone number and where you stay." value={bio} onChangeText={setBio} maxLength={120} placeholder="Up before the sun, for the birds" /> : null}
        <View style={styles.keep}>
          <View style={{ flex: 1 }}>
            <Text style={styles.keepText}>This account is for a child</Text>
            <Words>Always private, not shown to people you don’t know, and without messages or Stays.</Words>
          </View>
          <Switch label="This account is for a child" on={child} onChange={setChild} />
        </View>
        {somethingHere ? (
          <View style={styles.keep}>
            <Text style={styles.keepText}>Move the sightings and photos already on this phone to this account</Text>
            <Switch label="Move what is already on this phone" on={keep} onChange={setKeep} />
          </View>
        ) : null}
        <View style={styles.save}>
          <SideBySide>
            <SignButton disabled={!username || saving || (!person && !password)} label={saving ? 'One moment…' : person ? 'Save' : 'Create my account'} onPress={save} />
          </SideBySide>
          {person ? null : (
            <View style={{ marginTop: 14 }}>
              <Line icon="log-in-outline" title="I have an account on this phone" onPress={() => router.replace('/login')} />
              <View style={{ marginTop: 14 }}>
                <Words>For now your account is kept on this phone only.</Words>
              </View>
            </View>
          )}
        </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  label: { marginTop: Spacing.lg, marginBottom: 10, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
  pictures: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  own: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 18 },
  picture: { borderWidth: 3, borderColor: 'transparent' },
  on: { borderColor: Colors.sign },
  keep: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginTop: Spacing.lg },
  keepText: { flexShrink: 1, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 23, color: Colors.text },
  save: { marginTop: Spacing.xl },
});
