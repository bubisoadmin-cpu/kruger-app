// A list of people: who follows someone, who they follow, or who is asking to follow you.
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { SideBySide, SmallButton } from '@/components/buttons';
import { Page, Words } from '@/components/page';
import { PersonRow } from '@/components/social/parts';
import { useMe } from '@/lib/accounts';
import { answer, followedBy, followersOf, isPrivate, stateOf, useAsking, useBlocked, useFollows, usePeople } from '@/lib/social';

export default function PeopleScreen() {
  const { show = 'followers', id } = useLocalSearchParams<{ show?: string; id?: string }>();
  const me = useMe();
  const everyone = usePeople();
  const follows = useFollows();
  const blocked = useBlocked();
  const asking = useAsking();
  const whose = everyone.find((one) => one.id === (id ?? me?.id));
  const mine = whose?.id === me?.id;
  if (show === 'asking')
    return (
      <Page title="Asking to follow you" intro="Your profile is private, so you decide." home="/community">
        {asking.map((person) => (
          <View key={person.id} style={styles.ask}>
            <PersonRow person={person} follow={false} />
            <SideBySide>
              <SmallButton label="Yes" spoken={`Let ${person.name} follow you`} onPress={() => answer(person.id, true)} />
              <SmallButton label="No" spoken={`Don’t let ${person.name} follow you`} onPress={() => answer(person.id, false)} />
            </SideBySide>
          </View>
        ))}
        {asking.length ? null : <View style={styles.ask}><Words>Nobody is asking right now.</Words></View>}
      </Page>
    );
  const closed = !mine && isPrivate(whose) && stateOf(follows, me?.id, whose?.id ?? '') !== 'yes';
  const ids = whose && !closed ? (show === 'following' ? followedBy(follows, whose.id) : followersOf(follows, whose.id)) : [];
  const list = everyone.filter((one) => ids.includes(one.id) && !blocked.has(one.id));
  return (
    <Page title={show === 'following' ? 'Following' : 'Followers'} intro={mine ? undefined : whose?.name} home="/community">
      <View style={styles.list}>
        {list.map((person) => (
          <PersonRow key={person.id} person={person} />
        ))}
        {list.length ? null : <Words>{closed ? 'This profile is private.' : 'Nobody yet.'}</Words>}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({ list: { marginTop: 14 }, ask: { marginTop: 14, gap: 6 } });
