// Make an account on this phone, or change its name and picture.
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { RoundButton, SignButton } from '@/components/buttons';
import { tell } from '@/components/message';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, NoRing, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { addPerson, changePerson, people, useMe } from '@/lib/accounts';
import { sightings } from '@/lib/sightings';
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
  const [saving, setSaving] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/settings'));

  async function save() {
    const clean = name.trim();
    if (!clean || saving) return;
    if (everyone.some((one) => one.id !== id && one.name.toLowerCase() === clean.toLowerCase()))
      return tell('That name is taken', 'Someone on this phone already uses it. Try a nickname.');
    setSaving(true);
    try {
      if (person) changePerson(person.id, { name: clean, picture });
      else await addPerson(clean, picture, somethingHere && keep);
      back();
    } catch {
      setSaving(false);
      tell('The account couldn’t be saved', 'Check that your phone has some free space, then try again.');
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
          {person ? 'Your account' : 'New account'}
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
        <View style={styles.pictures}>
          {PICTURES.map((one) => (
            <Pressable
              key={one}
              accessibilityRole="button"
              accessibilityState={{ selected: picture === one }}
              accessibilityLabel={getSpecies(one)?.name}
              onPress={() => setPicture(one)}>
              <Image
                source={getSpecies(one)?.photo}
                contentFit="cover"
                style={[styles.picture, { width: size, height: size, borderRadius: size / 2 }, picture === one && styles.on]}
              />
            </Pressable>
          ))}
        </View>
        {somethingHere ? (
          <View style={styles.keep}>
            <Text style={styles.keepText}>Move the sightings and photos already on this phone to this account</Text>
            <Switch
              accessibilityLabel="Move what is already on this phone"
              value={keep}
              onValueChange={setKeep}
              trackColor={{ true: Colors.sign, false: '#5A5055' }}
              thumbColor="#FFFFFF"
              {...{ activeThumbColor: '#FFFFFF' }}
            />
          </View>
        ) : null}
        <View style={styles.save}>
          <SignButton wide disabled={!name.trim() || saving} label={person ? 'Save' : 'Make account and log in'} onPress={save} />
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
    backgroundColor: 'rgba(255,255,255,0.12)',
    fontFamily: Fonts.medium,
    fontSize: 18,
    color: Colors.text,
  },
  pictures: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  picture: { borderWidth: 3, borderColor: 'transparent' },
  on: { borderColor: Colors.sign },
  keep: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginTop: Spacing.xl },
  keepText: { flex: 1, fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.text },
  save: { marginTop: Spacing.xl },
});
