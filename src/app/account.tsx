// Make a profile on this phone, or change it.
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { RoundButton, SideBySide, SignButton } from '@/components/buttons';
import { tell } from '@/components/message';
import { Box, Words } from '@/components/page';
import { getSpecies, isProtected } from '@/constants/species';
import { whenSafe } from '@/components/social/safe';
import { Switch } from '@/components/switch';
import { Colors, Fonts, NoRing, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { addPerson, changePerson, people, useMe } from '@/lib/accounts';
import { dropPhoto, keepPhoto } from '@/lib/photo-files';
import { sightings } from '@/lib/sightings';
import { choosePhoto } from '@/lib/take-photo';
import { useTrips } from '@/lib/trips';

const PICTURES =
  'leopard lion elephant giraffe zebra wild-dog cheetah chacma-baboon warthog honey-badger lilac-breasted-roller african-fish-eagle bateleur southern-ground-hornbill malachite-kingfisher pearl-spotted-owlet'.split(' ');

export default function AccountScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { insets, gutter, width } = useLayout();
  const me = useMe();
  const everyone = people.use();
  const person = everyone.find((one) => one.id === id);
  const [name, setName] = useState(person?.name ?? '');
  const [picture, setPicture] = useState(() => person?.picture ?? PICTURES.find((one) => !everyone.some((other) => other.picture === one)) ?? PICTURES[0]);
  const logged = sightings.use().length;
  const photos = useTrips().reduce((sum, trip) => sum + trip.photos.length, 0);
  const somethingHere = !me && !person && logged + photos > 0;
  const [keep, setKeep] = useState(true);
  const [bio, setBio] = useState(person?.bio ?? '');
  const [photo, setPhoto] = useState(person?.photo);
  const [hidden, setHidden] = useState(Boolean(person?.hidden));
  const [child, setChild] = useState(Boolean(person?.child));
  const [saving, setSaving] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/settings'));

  async function save() {
    const clean = name.trim();
    if (!clean || saving) return;
    if (everyone.some((one) => one.id !== id && one.name.toLowerCase() === clean.toLowerCase()))
      return tell('That name is taken', 'Someone on this phone already uses it. Try a nickname.');
    if (isProtected(`${clean} ${bio}`)) return tell('Please choose other words', 'Rhinos and pangolins are never mentioned in the community, to keep them safe.');
    setSaving(true);
    try {
      const part = { name: clean, picture, photo, bio: bio.trim(), hidden, child };
      if (person) {
        changePerson(person.id, part);
        if (person.photo && person.photo !== photo) dropPhoto(person.photo);
      } else await addPerson(part, somethingHere && keep);
      back();
    } catch {
      setSaving(false);
      tell('Your profile couldn’t be saved', 'Check that your phone has some free space, then try again.');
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

  return (
    <ScrollView
      style={styles.screen}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingTop: insets.top + Spacing.md, paddingBottom: insets.bottom + Spacing.xl, paddingHorizontal: gutter }}>
      <View style={styles.content}>
        <View style={styles.corner}>
          <RoundButton icon="chevron-back" label="Back" onPress={back} />
        </View>
        <Text accessibilityRole="header" style={styles.title}>
          {person ? 'Your profile' : 'Make your profile'}
        </Text>
        <Text style={styles.label}>Your name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          onSubmitEditing={save}
          placeholder="A first name or nickname"
          placeholderTextColor={Colors.textSoft}
          maxLength={24}
          autoCorrect={false}
          returnKeyType="done"
          accessibilityLabel="Your name"
          style={[styles.input, NoRing]}
        />
        <Text style={styles.label}>Your picture</Text>
        <View style={styles.own}>
          <Avatar picture={picture} photo={photo} size={76} />
          <View style={{ flex: 1 }}>
            <SideBySide>
              <SignButton quiet label={photo ? 'Other photo' : 'Your own photo'} onPress={ownPhoto} />
              {photo ? <SignButton quiet label="Use an animal" onPress={() => setPhoto(undefined)} /> : null}
            </SideBySide>
          </View>
        </View>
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
        <Box label="A line about you" hint="People see this on your profile. Leave out your surname, phone number and where you stay." value={bio} onChangeText={setBio} maxLength={120} placeholder="Up before the sun, for the birds" />
        <View style={styles.keep}>
          <View style={{ flex: 1 }}>
            <Text style={styles.keepText}>Private profile</Text>
            <Words>People have to ask before they see your photos.</Words>
          </View>
          <Switch label="Private profile" on={hidden || child} onChange={(on) => !child && setHidden(on)} />
        </View>
        <View style={styles.keep}>
          <View style={{ flex: 1 }}>
            <Text style={styles.keepText}>This profile is for a child</Text>
            <Words>Always private, not shown to people you don’t know, and without messages or Stays.</Words>
          </View>
          <Switch label="This profile is for a child" on={child} onChange={setChild} />
        </View>
        {somethingHere ? (
          <View style={styles.keep}>
            <Text style={styles.keepText}>Move the sightings and photos already on this phone to this profile</Text>
            <Switch label="Move what is already on this phone" on={keep} onChange={setKeep} />
          </View>
        ) : null}
        <View style={styles.save}>
          <SignButton wide disabled={!name.trim() || saving} label={person ? 'Save' : 'Make my profile'} onPress={save} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.night },
  content: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  corner: { flexDirection: 'row', marginBottom: Spacing.lg },
  title: { fontFamily: Fonts.display, fontSize: 42, letterSpacing: -1.3, color: Colors.text },
  label: { marginTop: Spacing.lg, marginBottom: 10, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
  input: {
    height: 52,
    borderRadius: 14,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.panel,
    fontFamily: Fonts.medium,
    fontSize: 18,
    color: Colors.text,
  },
  pictures: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  own: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 18 },
  picture: { borderWidth: 3, borderColor: 'transparent' },
  on: { borderColor: Colors.sign },
  keep: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginTop: Spacing.lg },
  keepText: { flexShrink: 1, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 23, color: Colors.text },
  save: { marginTop: Spacing.xl },
});
