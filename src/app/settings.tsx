// Settings: the account that is logged in, and one line for each part of the settings.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { SideBySide, SignButton } from '@/components/buttons';
import { ask, tell } from '@/components/message';
import { Heading, Line, Page, Words } from '@/components/page';
import { Name } from '@/components/social/parts';
import { toast } from '@/components/toast';
import { Colors, Fonts } from '@/constants/theme';
import { busy, deletePerson, logOut, useMe } from '@/lib/accounts';
import { useHasPassword } from '@/lib/locks';
import { useSettings } from '@/lib/settings';
import { usePerson } from '@/lib/social';
import type { SettingPart } from '@/app/setting';

function whenFree(action: () => void) {
  const reason = busy();
  if (reason) tell('Just a moment', reason);
  else action();
}
const open = (part: SettingPart) => router.push({ pathname: '/setting', params: { part } });

export default function SettingsScreen() {
  const me = useMe();
  const shown = usePerson(me?.id);
  const has = useHasPassword(me?.id);
  const settings = useSettings();
  const leave = () =>
    whenFree(() => {
      if (!has) return ask('Choose a password first', 'Without one, anyone who picks up this phone could open your account.', 'Choose a password', () => router.push('/password'));
      ask('Log out?', `Everything stays safe on this phone. You need your password to log in again as ${me?.username}.`, 'Log out', () => void logOut().then(() => toast('You’re logged out')));
    });
  return (
    <Page title="Settings">
      <View style={styles.me}>
        <Avatar picture={me?.picture} photo={me?.photo} size={72} />
        <View style={{ flex: 1 }}>
          {me && shown ? <Name person={shown} size={21} /> : <Text style={styles.name}>Not logged in</Text>}
          <Words>{me ? (me.name === me.username ? 'Logged in on this phone' : me.name) : 'With an account, your sightings, trips, badges and settings are yours alone.'}</Words>
        </View>
      </View>
      {me ? (
        <SideBySide>
          <SignButton quiet icon="pencil-outline" label="Edit profile" onPress={() => router.push({ pathname: '/account', params: { id: me.id } })} />
          <SignButton quiet icon="log-out-outline" label="Log out" onPress={leave} />
        </SideBySide>
      ) : (
        <SideBySide>
          <SignButton label="Create account" onPress={() => whenFree(() => router.push('/account'))} />
          <SignButton quiet label="Log in" onPress={() => whenFree(() => router.push('/login'))} />
        </SideBySide>
      )}

      <View style={styles.list}>
        {me ? <Line icon="key-outline" title="Password" text={has ? undefined : 'Not chosen yet'} onPress={() => router.push('/password')} /> : null}
        <Line icon="phone-portrait-outline" title="Your app" text="Home, times, distances" onPress={() => open('app')} />
        <Line icon="car-outline" title="Your drives" text={`From ${settings.camp}, back ${settings.spare} min early`} onPress={() => open('drives')} />
        <Line icon="paw-outline" title="Wildlife and games" text="Field Guide, map, crossword, painting" onPress={() => open('wildlife')} />
        <Line icon="lock-closed-outline" title="Privacy" text="Who sees what" onPress={() => open('privacy')} />
        <Line icon="albums-outline" title="Samples" text="Made-up trips and people" onPress={() => open('phone')} />
      </View>

      <Heading>About</Heading>
      <Line icon="help-circle-outline" title="First time in Kruger?" onPress={() => router.push('/guide')} />
      <Line icon="images-outline" title="Photo and map credits" onPress={() => router.push('/credits')} />
      {me ? (
        <Line
          icon="trash-outline"
          title="Delete my account"
          onPress={() =>
            whenFree(() =>
              ask(`Delete ${me.username}?`, 'Its sightings, birds, trips, photos, posts, listings, messages, reports and bingo scores are deleted from this phone. This can’t be undone.', 'Delete', () => deletePerson(me.id)),
            )
          }
        />
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  me: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 14, marginBottom: 18 },
  name: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 27, color: Colors.text },
  list: { marginTop: 14 },
});
