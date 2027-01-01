// "First time here": Kruger in plain words, for people who have never been to the bush.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { SignButton } from '@/components/buttons';
import { callPark } from '@/components/park-call';
import { TopBar, useTop } from '@/components/top-bar';
import { PARK_REPORTS } from '@/constants/park-reports';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { gateTimes } from '@/lib/gates';
import { useFar } from '@/lib/units';

type Icon = ComponentProps<typeof Ionicons>['name'];

export default function GuideScreen() {
  const { insets, gutter } = useLayout();
  const top = useTop();
  const far = useFar();
  const camp = gateTimes('camp');
  const entrance = gateTimes('entrance');

  return (
    <View style={styles.screen}>
    <TopBar most={620} />
    <ScrollView
      contentContainerStyle={{ paddingTop: top, paddingBottom: insets.bottom + 64, paddingHorizontal: gutter }}>
      <View style={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          First time in Kruger?
        </Text>
        <Text style={styles.intro}>You drive yourself, slowly, and look for animals. Here is all you need to know to start.</Text>

        <Heading>Stay safe</Heading>
        <Fact icon="car" title="Stay in your car">
          Only get out in camps, at picnic sites and where a sign says you may. Keep arms and heads inside.
        </Fact>
        <Fact icon="time" title={`Be back by ${camp.close}`}>
          Camps and park gates close at {camp.close} this month, and you may be fined if you’re late. Camps open at {camp.open} and the park gates at{' '}
          {entrance.open}. Check the board at your gate, as times can change.
        </Fact>
        <Fact icon="speedometer" title="Drive slowly">
          At most {far(50)} an hour on tar and {far(40)} on gravel. Slower is better: you see more. We drive on the left in South Africa.
        </Fact>
        <Fact icon="warning" title="Give elephants room">
          Stop well back and let them cross. If one faces you with ears spread or shakes its head, reverse slowly and quietly.
        </Fact>
        <Fact icon="hand-left" title="Don’t feed animals">
          Not even birds or monkeys. Animals that are fed become dangerous.
        </Fact>
        <Fact icon="call" title="If something goes wrong">
          Stay in the car and phone Kruger’s emergency centre. The number should also be on your entry permit. Many roads have no signal, so tell someone where
          you’re going.
        </Fact>
        <View style={styles.button}>
          <SignButton quiet icon="call-outline" label={PARK_REPORTS.phone} onPress={callPark} />
        </View>

        <Fact icon="megaphone" title="Seen someone break the rules?">
          Speeding, or out of the car where it isn’t allowed? Don’t speak to them. Write down the number plate here, and tell SANParks.
        </Fact>
        <View style={styles.button}>
          <SignButton quiet label="Report a driver" onPress={() => router.push('/report-driver')} />
        </View>

        <Heading>Reading the map</Heading>
        <Road sign="H4-1" title="H roads">
          The main roads. Nearly all are tar, which means paved. On the map they are white.
        </Road>
        <Road sign="S100" gravel title="S roads">
          Smaller and quieter. Most are gravel, which means a dirt road. A normal car is fine when it’s dry. On the map they are sand-coloured.
        </Road>
        <Fact icon="home" title="Camp">
          A fenced place to sleep, with toilets. The big ones also have a shop, a restaurant and fuel.
        </Fact>
        <Fact icon="water" title="Waterhole">
          Animals come to drink here. Park, switch off and wait a while.
        </Fact>
        <Fact icon="restaurant" title="Picnic site">
          Toilets, tables and shade. You may get out here.
        </Fact>
        <Fact icon="eye" title="Hide">
          A hut by the water where you sit quietly and watch.
        </Fact>

        <Heading>Seeing more</Heading>
        <Fact icon="sunny" title="Go out early">
          The first two hours after the gates open, and the last two before they close, are best. In the heat of the day most animals lie in the shade.
        </Fact>
        <Fact icon="people" title="See cars standing still?">
          They have probably found something. Stop behind them and leave room for others to pass.
        </Fact>
        <Fact icon="eye-off" title="Keep rhinos secret">
          Never tell anyone where you saw a rhino or a pangolin. Poachers look for that. This app won’t save them.
        </Fact>
        <Fact icon="medkit" title="Before you come">
          Kruger is a malaria area. Ask a doctor or travel clinic about it a few weeks before your trip.
        </Fact>

        <Heading>What the app does</Heading>
        <Fact icon="map" title="Works with no signal">
          The map, the ways to drive and the Field Guide are all on your phone.
        </Fact>
        <Fact icon="navigate" title="Drive somewhere">
          On the map, tap “Where to?”, choose a place, then “Drive here”.
        </Fact>
        <Fact icon="camera" title="Remember what you saw">
          Tap the yellow camera on the map, take a photo and choose the animal. Where and how many can wait until later.
        </Fact>
        <Fact icon="images" title="Keep your trip">
          Open Activities, then your trips, and add all your photos. The app sorts them into days and makes a book of them.
        </Fact>
        <Fact icon="locate" title="See where you are">
          Tap the round target on the map. The footprints above it draw a line where you drive, to keep for later.
        </Fact>
        <View style={styles.button}>
          <SignButton label="Open the map" onPress={() => router.dismissTo('/map')} />
        </View>
      </View>
    </ScrollView>
    </View>
  );
}

const Heading = ({ children }: { children: string }) => (
  <Text accessibilityRole="header" style={styles.heading}>
    {children}
  </Text>
);

function Row({ mark, title, children }: { mark: ReactNode; title: string; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={styles.mark}>{mark}</View>
      <View style={styles.words}>
        <Text style={styles.name}>{title}</Text>
        <Text style={styles.text}>{children}</Text>
      </View>
    </View>
  );
}
const Fact = ({ icon, title, children }: { icon: Icon; title: string; children: ReactNode }) => (
  <Row title={title} mark={<Ionicons name={icon} size={24} color={Colors.sign} />}>
    {children}
  </Row>
);
const Road = ({ sign, gravel, title, children }: { sign: string; gravel?: boolean; title: string; children: ReactNode }) => (
  <Row title={title} mark={<Text style={[styles.sign, gravel && styles.gravel]}>{sign}</Text>}>
    {children}
  </Row>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.night },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center' },
  corner: { flexDirection: 'row', marginBottom: Spacing.lg },
  title: { fontFamily: Fonts.display, fontSize: 40, lineHeight: 44, letterSpacing: -1.3, color: Colors.text },
  intro: { marginTop: 10, fontFamily: Fonts.body, fontSize: 18, lineHeight: 26, color: Colors.textSoft },
  heading: { marginTop: 36, marginBottom: 6, fontFamily: Fonts.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.5, color: Colors.text },
  row: { flexDirection: 'row', gap: 14, paddingVertical: 12 },
  mark: { width: 54, alignItems: 'center', paddingTop: 2 },
  words: { flex: 1 },
  name: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, color: Colors.text },
  text: { marginTop: 2, fontFamily: Fonts.body, fontSize: 17, lineHeight: 25, color: Colors.textSoft },
  button: { flexDirection: 'row', marginTop: 10, marginLeft: 68 },
  sign: {
    overflow: 'hidden',
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 2,
    fontFamily: Fonts.bold,
    fontSize: 15,
    lineHeight: 20,
    color: Colors.sign,
    backgroundColor: '#1F5B3A',
  },
  gravel: { color: '#F6DDB3', backgroundColor: '#4A3524' },
});
