// A family or group team: everyone's animals count together. For now with the accounts on this phone.
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { SideBySide, SignButton } from '@/components/buttons';
import { ExampleTag } from '@/components/example-tag';
import { Bar, Box, Heading, Page, Words } from '@/components/page';
import { Switch } from '@/components/switch';
import { SPECIES } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { people, useMe } from '@/lib/accounts';
import { examplesOn, hasExamples } from '@/lib/examples';
import { useSeen } from '@/lib/life-list';
import { SAMPLE_PEOPLE } from '@/lib/sample-people';
import type { Sighting } from '@/lib/sightings';
import { createStore, readFor } from '@/lib/store';
import { router } from 'expo-router';

const teams = createStore<{ name: string; out: string[] }>('team', { name: '', out: [] }, true);
const GOALS = [10, 25, 50, 75, 100, 150, SPECIES.length];

export default function TeamScreen() {
  const me = useMe();
  const seen = useSeen();
  const others = people.use().filter((one) => one.id !== me?.id);
  const team = teams.use();
  const samples = examplesOn.use() && hasExamples();
  const [lists, setLists] = useState<Record<string, string[]>>({});
  const ids = others.map((one) => one.id).join();
  useEffect(() => {
    let here = true;
    Promise.all((ids ? ids.split(',') : []).map(async (id) => [id, ((await readFor<Sighting[]>(id, 'sightings')) ?? []).map((one) => one.species)] as const)).then((all) => here && setLists(Object.fromEntries(all)));
    return () => {
      here = false;
    };
  }, [ids]);

  const members = [
    { id: me?.id ?? '', name: me?.username ?? me?.name ?? 'You', picture: me?.picture, photo: me?.photo, seen: [...seen], sample: false },
    ...others.map((one) => ({ ...one, name: one.username ?? one.name, seen: lists[one.id] ?? [], sample: false })),
    ...(samples ? SAMPLE_PEOPLE.filter((one) => one.id === 'sample-naledi').map((one) => ({ ...one, name: one.username ?? one.name, seen: one.seen ?? [], sample: true })) : []),
  ];
  const inTeam = members.filter((one) => !team.out.includes(one.id));
  const together = new Set(inTeam.flatMap((one) => one.seen)).size;
  const goal = GOALS.find((one) => one > together) ?? SPECIES.length;
  return (
    <Page title={team.name || 'Family team'} intro="Everyone’s animals count together, whoever saw them. Nobody has to be first.">
      <Text style={styles.number}>
        {together} {together === 1 ? 'kind' : 'kinds'} together
      </Text>
      <View style={styles.bar}>
        <Bar part={together / goal} />
      </View>
      <Words>Next goal: {goal}</Words>
      <Box label="The name of your team" value={team.name} onChangeText={(name) => teams.set({ ...team, name: name.slice(0, 30) })} placeholder="The Dusty Seven" />
      <Heading>Who’s in it</Heading>
      {members.map((one) => (
        <View key={one.id} style={styles.member}>
          <Avatar picture={one.picture} photo={'photo' in one ? (one.photo as string | undefined) : undefined} size={46} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{one.name}</Text>
            <Words>{new Set(one.seen).size} kinds seen</Words>
          </View>
          {one.sample ? <ExampleTag middle label="Sample" /> : null}
          {one.id === (me?.id ?? '') ? null : <Switch label={`${one.name} is in the team`} on={!team.out.includes(one.id)} onChange={(on) => teams.set({ ...team, out: on ? team.out.filter((id) => id !== one.id) : [...team.out, one.id] })} />}
        </View>
      ))}
      <View style={{ marginTop: 20, gap: 12 }}>
        {me ? null : (
          <SideBySide>
            <SignButton quiet icon="person-add-outline" label="Create an account" onPress={() => router.push('/account')} />
          </SideBySide>
        )}
        <Words>Everyone with an account on this phone is here. People with their own phone can join once accounts are online.</Words>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  number: { marginTop: 16, fontFamily: Fonts.bold, fontSize: 24, lineHeight: 31, color: Colors.sign },
  bar: { marginVertical: 10 },
  member: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 66, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  name: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, color: Colors.text },
});
