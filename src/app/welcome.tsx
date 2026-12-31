// Shown once, the first time the app is opened: hello, two questions, and off you go.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Chip, SideBySide, SignButton } from '@/components/buttons';
import { Scenes } from '@/constants/photos';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { people, useMe } from '@/lib/accounts';
import { PLACES } from '@/lib/geo';
import { changeSettings, useSettings, welcomed } from '@/lib/settings';

const CAMPS = PLACES.filter((place) => ['camp', 'small'].includes(place.kind));
const GATES = PLACES.filter((place) => place.kind === 'gate');

export default function WelcomeScreen() {
  const { insets, gutter, wide, height } = useLayout();
  const settings = useSettings();
  const me = useMe();
  const others = people.use().length > 0;

  function go(to?: '/guide') {
    welcomed.set(true);
    router.replace('/');
    if (to) router.push(to);
    else if (!me) router.push(others ? '/login' : { pathname: '/account', params: { first: 1 } });
  }

  const chips = (places: typeof PLACES) =>
    places.map((place) => (
      <Chip key={place.name} label={place.name} on={settings.camp === place.name} onPress={() => changeSettings({ camp: place.name })} />
    ));

  return (
    <View style={styles.screen}>
      <Image source={wide ? Scenes.sightings.wide : Scenes.sightings.tall} style={StyleSheet.absoluteFill} contentFit="cover" />
      <LinearGradient colors={['rgba(34,18,24,0.1)', 'rgba(34,18,24,0.86)', 'rgba(34,18,24,0.96)']} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      <ScrollView contentContainerStyle={{ minHeight: height, justifyContent: 'flex-end', paddingTop: insets.top + 90, paddingBottom: insets.bottom + 28 }}>
        <View style={styles.content}>
          <View style={{ paddingHorizontal: gutter }}>
            <Text accessibilityRole="header" style={styles.title}>
              Welcome to Kruger
            </Text>
            <Text style={styles.intro}>
              Find your way, see where to look for animals, remember what you saw, and be back before the gates close. It all works with no signal.
            </Text>
            <Text style={styles.question}>Where are you staying?</Text>
            <Text style={styles.text}>Here for the day? Choose the gate you’ll use. You can change it later.</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips, { paddingHorizontal: gutter }]}>
            {chips(CAMPS)}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips, { paddingHorizontal: gutter }]}>
            {chips(GATES)}
          </ScrollView>
          <View style={{ paddingHorizontal: gutter }}>
            <Text style={styles.question}>Kilometres or miles?</Text>
            <View style={[styles.chips, { flexDirection: 'row' }]}><SideBySide>
              <Chip label="Kilometres" on={!settings.miles} onPress={() => changeSettings({ miles: false })} />
              <Chip label="Miles" on={settings.miles} onPress={() => changeSettings({ miles: true })} />
            </SideBySide></View>
            <View style={styles.buttons}>
              <SignButton wide label="Start" onPress={() => go()} />
              <SignButton wide quiet label="It’s my first time in Kruger" onPress={() => go('/guide')} />
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.night },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center' },
  title: { fontFamily: Fonts.display, fontSize: 44, lineHeight: 47, letterSpacing: -1.4, color: Colors.text },
  intro: { marginTop: 10, fontFamily: Fonts.medium, fontSize: 18, lineHeight: 26, color: Colors.text },
  question: { marginTop: Spacing.lg, fontFamily: Fonts.bold, fontSize: 20, lineHeight: 26, letterSpacing: -0.3, color: Colors.text },
  text: { marginTop: 2, fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
  chips: { gap: 8, paddingTop: 10 },
  buttons: { gap: 10, marginTop: 28 },
});
