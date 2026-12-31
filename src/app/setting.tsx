// One part of the settings: your app, your drives, wildlife and the map, privacy, or this phone.
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Chip, SideBySide, SmallButton } from '@/components/buttons';
import { tell } from '@/components/message';
import { Heading, Page, Words } from '@/components/page';
import { Choice, Question, Toggle } from '@/components/setting';
import { Heroes } from '@/constants/photos';
import { SHORTCUT } from '@/constants/shortcuts';
import { Colors, Fonts } from '@/constants/theme';
import { changePerson, useMe } from '@/lib/accounts';
import { crosswordLevel, LEVELS } from '@/lib/crossword';
import { examplesOn, hasExamples } from '@/lib/examples';
import { PLACES } from '@/lib/geo';
import { canIdentify } from '@/lib/identify';
import { PACES, type Pace } from '@/lib/route';
import { switchSamples, useSamples } from '@/lib/samples';
import { changeSettings, SHORTCUTS, useSettings, type Shortcut } from '@/lib/settings';
import { unblock, usePeople } from '@/lib/social';
import { blocks } from '@/lib/social-store';

const CAMPS = PLACES.filter((place) => ['camp', 'gate', 'small'].includes(place.kind)).map(({ name }) => ({ id: name, label: name }));
const PARTS = { app: ['Your app', YourApp], drives: ['Your drives', Drives], wildlife: ['Wildlife and games', Wildlife], privacy: ['Privacy', Privacy], phone: ['Samples', Phone] } as const;
export type SettingPart = keyof typeof PARTS;

export default function SettingScreen() {
  const { part } = useLocalSearchParams<{ part?: string }>();
  const [title, Part] = PARTS[(part ?? '') as SettingPart] ?? PARTS.app;
  return (
    <Page title={title} home="/settings">
      <Part />
    </Page>
  );
}

function YourApp() {
  const settings = useSettings();
  const buttons = settings.buttons;
  const press = (id: Shortcut) => {
    if (buttons.includes(id)) return buttons.length > 1 ? changeSettings({ buttons: buttons.filter((one) => one !== id) }) : tell('Keep at least one');
    if (buttons.length === 4) return tell('You have four already', 'Tap one of the yellow ones to take it away first.');
    changeSettings({ buttons: SHORTCUTS.filter((one) => one === id || buttons.includes(one)) });
  };
  return (
    <>
      <Choice title="The animal on Home" across={2} on={settings.animal} onChange={(animal) => changeSettings({ animal })} options={[{ id: '', label: 'A new one daily' }, ...Heroes.map((one) => ({ id: one.species, label: one.label }))]} />
      <Question title="Your buttons on Home" text="Choose up to four">
        <SideBySide across={2} gap={8}>
          {SHORTCUTS.filter((id) => id !== 'identify' || canIdentify()).map((id) => (
            <Chip key={id} label={SHORTCUT[id].label} on={buttons.includes(id)} onPress={() => press(id)} />
          ))}
        </SideBySide>
      </Question>
      <Choice title="Times" on={settings.halfDays} onChange={(halfDays) => changeSettings({ halfDays })} options={[{ id: false, label: '18:30' }, { id: true, label: '6:30 pm' }]} />
      <Choice title="Distances" on={settings.miles} onChange={(miles) => changeSettings({ miles })} options={[{ id: false, label: 'Kilometres' }, { id: true, label: 'Miles' }]} />
      <Toggle title="Tell me about new badges" on={settings.badges} onChange={(badges) => changeSettings({ badges })} />
      <Toggle title="Small buzz when I tap" on={settings.buzz} onChange={(buzz) => changeSettings({ buzz })} />
    </>
  );
}

function Drives() {
  const settings = useSettings();
  return (
    <>
      <Choice slide title="Where you usually start" on={settings.camp} onChange={(camp) => changeSettings({ camp })} options={CAMPS} />
      <Choice title="How fast you like to drive" on={settings.pace} onChange={(pace) => changeSettings({ pace })} options={(Object.keys(PACES) as Pace[]).map((id) => ({ id, label: PACES[id].label }))} />
      <Choice title="Be back this long before the gates close" on={settings.spare} onChange={(spare) => changeSettings({ spare })} options={[15, 30, 45, 60].map((id) => ({ id, label: `${id} min` }))} />
      <Toggle title="Keep the screen on while recording a drive" text="Uses more battery" on={settings.stayAwake} onChange={(stayAwake) => changeSettings({ stayAwake })} />
    </>
  );
}

function Wildlife() {
  const settings = useSettings();
  const level = crosswordLevel.use();
  return (
    <>
      <Choice title="The Field Guide opens with" on={settings.guide} onChange={(guide) => changeSettings({ guide })} options={[{ id: 'all', label: 'Everything' }, { id: 'animals', label: 'Animals' }, { id: 'birds', label: 'Birds' }]} />
      <Choice title="Sightings on the map" on={settings.mapDays} onChange={(mapDays) => changeSettings({ mapDays })} options={[{ id: 1, label: 'Today' }, { id: 7, label: 'This week' }, { id: 0, label: 'All' }]} />
      <Toggle title="Other people’s sightings on the map" on={settings.mapOthers} onChange={(mapOthers) => changeSettings({ mapOthers })} />
      <Choice title="Your crossword" on={level} onChange={(next) => crosswordLevel.set(next)} options={LEVELS.map((one) => ({ id: one.level, label: one.name }))} />
      <Choice title="Pictures to paint and colour" on={settings.drawings} onChange={(drawings) => changeSettings({ drawings })} options={[{ id: 'kids', label: 'For kids' }, { id: 'adults', label: 'For adults' }]} />
    </>
  );
}

function Privacy() {
  const me = useMe();
  const settings = useSettings();
  const mine = blocks.use().filter((one) => one.by === me?.id);
  const away = usePeople().filter((person) => mine.some((one) => one.who === person.id));
  const change = (part: Parameters<typeof changePerson>[1]) => me && changePerson(me.id, part);
  return (
    <>
      <Toggle title="Save my position with a sighting" text="When off, only the road is saved" on={settings.savePosition} onChange={(savePosition) => changeSettings({ savePosition })} />
      {me ? (
        <>
          <Toggle title="Private profile" text={me.child ? 'Always on for a child' : 'People have to ask before they see your photos'} on={Boolean(me.hidden || me.child)} onChange={(hidden) => !me.child && change({ hidden })} />
          <Toggle title="Show my rank next to my username" on={!me.quiet} onChange={(on) => change({ quiet: !on })} />
          <Choice title="Who sees a photo you share" text="You can still choose for each photo" on={me.child && settings.audience === 'everyone' ? 'followers' : settings.audience} onChange={(audience) => changeSettings({ audience })} options={[...(me.child ? [] : [{ id: 'everyone' as const, label: 'Everyone' }]), { id: 'followers', label: 'Followers' }, { id: 'me', label: 'Only me' }]} />
          <Choice title="Who may comment on your photos" on={me.talk ?? 'everyone'} onChange={(talk) => change({ talk })} options={[{ id: 'everyone', label: 'Everyone' }, { id: 'followers', label: 'Followers' }, { id: 'nobody', label: 'Nobody' }]} />
          <Heading>Blocked people</Heading>
          {away.map((person) => (
            <View key={person.id} style={styles.person}>
              <Avatar picture={person.picture} photo={person.photo} size={44} />
              <Text style={styles.name}>{person.name}</Text>
              <SmallButton label="Unblock" spoken={`Unblock ${person.name}`} onPress={() => unblock(person.id)} />
            </View>
          ))}
          {away.length ? null : <Words>Nobody.</Words>}
        </>
      ) : null}
    </>
  );
}

function Phone() {
  const samples = useSamples();
  const examples = examplesOn.use();
  return (
    <>
      <Toggle title="Sample trips and photos" text="Two made-up trips. Your own always stay" on={samples} onChange={switchSamples} />
      {hasExamples() ? <Toggle title="Sample people, sightings and listings" text="How the app looks once others share" on={examples} onChange={(on) => examplesOn.set(on)} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  person: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
  name: { flex: 1, fontFamily: Fonts.medium, fontSize: 17, lineHeight: 23, color: Colors.text },
});
