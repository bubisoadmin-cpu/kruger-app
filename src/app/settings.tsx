// Settings: who is logged in, how that person likes the app, and the credits.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Chip, RoundButton, SideBySide, SignButton, SmallButton } from '@/components/buttons';
import { ask, tell } from '@/components/message';
import { Switch } from '@/components/switch';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { busy, deletePerson, logIn, logOut, people, useMe } from '@/lib/accounts';
import { PLACES } from '@/lib/geo';
import { PACES, type Pace } from '@/lib/route';
import { examplesOn, hasExamples } from '@/lib/examples';
import { switchSamples, useSamples } from '@/lib/samples';
import { changeSettings, useSettings } from '@/lib/settings';
import { unblock, usePeople } from '@/lib/social';
import { blocks } from '@/lib/social-store';

const CAMPS = PLACES.filter((place) => ['camp', 'gate', 'small'].includes(place.kind));

function whenFree(action: () => void) {
  const reason = busy();
  if (reason) tell('Just a moment', reason);
  else action();
}

export default function SettingsScreen() {
  const { insets, gutter } = useLayout();
  const me = useMe();
  const others = people.use().filter((person) => person.id !== me?.id);
  const settings = useSettings();
  const examples = examplesOn.use();
  const samples = useSamples();
  const mineToUndo = blocks.use().filter((one) => one.by === me?.id);
  const away = usePeople().filter((person) => mineToUndo.some((one) => one.who === person.id));

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + Spacing.md,
        paddingBottom: insets.bottom + Spacing.xl * 2,
        paddingHorizontal: gutter,
      }}>
      <View style={styles.content}>
        <View style={styles.corner}>
          <RoundButton icon="chevron-back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        </View>
        <Text accessibilityRole="header" style={styles.title}>
          Settings
        </Text>

        <View style={styles.box}>
          <View style={styles.me}>
            <Avatar picture={me?.picture} photo={me?.photo} size={72} />
            <View style={styles.words}>
              <Text style={styles.name}>{me ? me.name : 'No profile yet'}</Text>
              <Text style={styles.text}>
                {me
                  ? 'Your sightings, birds, trips, bingo and settings are kept with this profile.'
                  : 'Make a profile to keep your own sightings, birds, trips, bingo and settings.'}
              </Text>
            </View>
          </View>
          <View style={styles.buttons}>
            {me ? (
              <SideBySide>
                <SignButton quiet icon="pencil-outline" label="Change" onPress={() => router.push({ pathname: '/account', params: { id: me.id } })} />
                <SignButton quiet icon="log-out-outline" label="Log out" onPress={() => whenFree(logOut)} />
              </SideBySide>
            ) : (
              <SideBySide>
                <SignButton icon="person-add-outline" label="Make my profile" onPress={() => whenFree(() => router.push('/account'))} />
              </SideBySide>
            )}
          </View>
          {others.length ? <Text style={styles.label}>{me ? 'Switch to' : 'Log in as'}</Text> : null}
          {others.map((person) => (
            <Pressable
              key={person.id}
              accessibilityRole="button"
              accessibilityLabel={`Log in as ${person.name}`}
              onPress={() => whenFree(() => logIn(person.id))}
              style={({ pressed }) => [styles.person, pressed && styles.pressed]}>
              <Avatar picture={person.picture} photo={person.photo} size={44} />
              <Text style={styles.personName}>{person.name}</Text>
              <Ionicons name="log-in-outline" size={22} color={Colors.sign} />
            </Pressable>
          ))}
          {me ? <Link icon="person-add-outline" label="Add someone else" onPress={() => whenFree(() => router.push('/account'))} /> : null}
          <Text style={styles.small}>
            Profiles are only on this phone for now and have no password, so anyone using this phone can open them.
          </Text>
        </View>

        {away.length ? (
          <>
            <Heading>Blocked people</Heading>
            <View style={styles.box}>
              {away.map((person) => (
                <View key={person.id} style={styles.person}>
                  <Avatar picture={person.picture} photo={person.photo} size={44} />
                  <Text style={styles.personName}>{person.name}</Text>
                  <SmallButton label="Unblock" spoken={`Unblock ${person.name}`} onPress={() => unblock(person.id)} />
                </View>
              ))}
            </View>
          </>
        ) : null}

        <Heading>Your drives</Heading>
        <View style={styles.box}>
          <Text style={[styles.label, styles.first]}>Where you usually start</Text>
          <Choices>
            {CAMPS.map((camp) => (
              <Chip key={camp.name} label={camp.name} on={settings.camp === camp.name} onPress={() => changeSettings({ camp: camp.name })} />
            ))}
          </Choices>
          <Text style={styles.label}>How fast you like to drive</Text>
          <SideBySide>
            {(Object.keys(PACES) as Pace[]).map((pace) => (
              <Chip key={pace} label={PACES[pace].label} on={settings.pace === pace} onPress={() => changeSettings({ pace })} />
            ))}
          </SideBySide>
          <Text style={styles.label}>Be back this long before the gates close</Text>
          <SideBySide>
            {[15, 30, 45, 60].map((spare) => (
              <Chip key={spare} label={`${spare} min`} on={settings.spare === spare} onPress={() => changeSettings({ spare })} />
            ))}
          </SideBySide>
        </View>

        <Heading>On this phone</Heading>
        <View style={styles.box}>
          <Text style={[styles.label, styles.first]}>Distances</Text>
          <SideBySide>
            <Chip label="Kilometres" on={!settings.miles} onPress={() => changeSettings({ miles: false })} />
            <Chip label="Miles" on={settings.miles} onPress={() => changeSettings({ miles: true })} />
          </SideBySide>
          <Toggle
            label="Save my position with a sighting"
            text="Puts the sighting on your map. When off, only the road is saved."
            on={settings.savePosition}
            onChange={(savePosition) => changeSettings({ savePosition })}
          />
          <Toggle
            label="Keep the screen on while recording a drive"
            text="The trail pauses when the phone locks. This uses more battery."
            on={settings.stayAwake}
            onChange={(stayAwake) => changeSettings({ stayAwake })}
          />
          <Toggle
            label="Sample trips and photos"
            text="Two made-up trips with drives, sightings and photos, to try everything out. Switch this off to take them away. Your own trips stay."
            on={samples}
            onChange={switchSamples}
          />
          {hasExamples() ? (
            <Toggle
              label="Show example sightings and players"
              text="They show how the app looks when other people share. They’re never mixed with yours."
              on={examples}
              onChange={(on) => examplesOn.set(on)}
            />
          ) : null}
          <Toggle label="Small buzz when I tap" on={settings.buzz} onChange={(buzz) => changeSettings({ buzz })} />
        </View>

        <Heading>About</Heading>
        <View style={styles.box}>
          <Link first icon="help-circle-outline" label="First time in Kruger?" onPress={() => router.push('/guide')} />
          <Link icon="images-outline" label="Photo and map credits" onPress={() => router.push('/credits')} />
          {me ? (
            <Link
              icon="trash-outline"
              label="Delete my profile"
              onPress={() =>
                whenFree(() =>
                  ask(
                    `Delete ${me.name}’s profile?`,
                    'Its sightings, birds, trips, photos, posts, listings, messages and bingo scores are deleted from this phone. This can’t be undone.',
                    'Delete',
                    () => deletePerson(me.id),
                  ),
                )
              }
            />
          ) : null}
        </View>
      </View>
    </ScrollView>
  );
}

const Heading = ({ children }: { children: string }) => (
  <Text accessibilityRole="header" style={styles.heading}>
    {children}
  </Text>
);

const Choices = ({ children }: { children: ReactNode }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.choices} contentContainerStyle={styles.chips}>
    {children}
  </ScrollView>
);

type LinkProps = { icon: 'help-circle-outline' | 'images-outline' | 'trash-outline' | 'person-add-outline'; label: string; first?: boolean; onPress: () => void };
const Link = ({ icon, label, first, onPress }: LinkProps) => (
  <Pressable
    accessibilityRole="button"
    onPress={onPress}
    style={({ pressed }) => [styles.link, first && styles.first, pressed && styles.pressed]}>
    <Ionicons name={icon} size={22} color={Colors.text} />
    <Text style={styles.personName}>{label}</Text>
    <Ionicons name="chevron-forward" size={20} color={Colors.textSoft} />
  </Pressable>
);

type ToggleProps = { label: string; text?: string; on: boolean; first?: boolean; onChange: (on: boolean) => void };
const Toggle = ({ label, text, on, first, onChange }: ToggleProps) => (
  <View style={[styles.link, first && styles.first]}>
    <View style={styles.words}>
      <Text style={styles.toggleName}>{label}</Text>
      {text ? <Text style={styles.small}>{text}</Text> : null}
    </View>
    <Switch label={label} on={on} onChange={onChange} />
  </View>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.night },
  content: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  corner: { flexDirection: 'row', marginBottom: Spacing.lg },
  title: { fontFamily: Fonts.display, fontSize: 42, letterSpacing: -1.3, color: Colors.text },
  heading: { marginTop: Spacing.xl, fontFamily: Fonts.bold, fontSize: 21, letterSpacing: -0.4, color: Colors.text },
  box: { marginTop: 12, borderRadius: 24, padding: 20, backgroundColor: Colors.panel, overflow: 'hidden' },
  me: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  words: { flex: 1, gap: 2 },
  name: { fontFamily: Fonts.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.5, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 22, color: Colors.textSoft },
  small: { marginTop: 4, fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: Spacing.md, marginBottom: 6 },
  label: { marginTop: Spacing.lg, marginBottom: 10, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
  first: { marginTop: 0, borderTopWidth: 0, paddingTop: 0 },
  choices: { marginHorizontal: -20, flexGrow: 0 },
  chips: { paddingHorizontal: 20, gap: 8 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
  personName: { flex: 1, fontFamily: Fonts.medium, fontSize: 17, lineHeight: 23, color: Colors.text },
  toggleName: { fontFamily: Fonts.medium, fontSize: 17, lineHeight: 23, color: Colors.text },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 44,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.hairline,
  },
  pressed: { opacity: 0.6 },
});
