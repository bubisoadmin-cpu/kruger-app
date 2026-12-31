// Rewards: where you are, what is next, and everything you can earn.
import { router } from 'expo-router';
import { useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { SideBySide, SignButton } from '@/components/buttons';
import { ExampleTag } from '@/components/example-tag';
import { Bar, Heading, Line, Page, Words, type IconName } from '@/components/page';
import { Badges } from '@/components/rewards/badges';
import { Weekly } from '@/components/rewards/weekly';
import { RULES } from '@/constants/rules';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { hasExamples } from '@/lib/examples';
import { LEVELS, STOPS, themeNow, useRewards } from '@/lib/rewards';

// Made-up lodges and offers. Nothing here can be used anywhere, so there is no code to copy.
const OFFERS = [
  { name: 'Slow Elephant Bend', what: '10% off two nights, Sunday to Thursday', need: 200 },
  { name: 'Red Grass Rondavels', what: 'A guided morning walk with your stay', need: 450 },
  { name: 'The Dusty Warthog Shop', what: 'A free coffee with a field guide', need: 60 },
];

export default function RewardsScreen() {
  const me = useMe();
  const { points, parts, level, badges, stamps, streak, season, photos } = useRewards(me?.id);
  const [all, setAll] = useState(false);
  const [theme] = useState(() => themeNow());
  const got = badges.filter((one) => one.have >= one.of).length;
  return (
    <Page title="Rewards">
      <View style={styles.level}>
        <Text style={styles.levelName}>{level.name}</Text>
        <Words>{level.text}. Level {level.number} of {LEVELS.length}.</Words>
        <View style={styles.bar}>
          <Bar part={level.part} />
        </View>
        <View style={styles.between}>
          <Text style={styles.points}>{points} points</Text>
          {level.next ? <Text style={styles.next}>{level.next.from - points} to “{level.next.name}”</Text> : null}
        </View>
        {streak > 1 ? <Words>{streak} weeks in a row. A quiet week in between doesn’t break it.</Words> : null}
      </View>

      <Heading>This week’s goal</Heading>
      <Weekly />

      <Heading>More to do</Heading>
      <Line icon="help-circle" title="Daily quiz" text="Three questions: a track, a photo, a clue" onPress={() => router.push('/quiz')} />
      <Line icon="ribbon" title="Park passport" text={`${stamps.size} of ${STOPS.length} stamps`} onPress={() => router.push('/passport')} />
      <Line icon="heart" title="Good for the park" text="Points for the things that really count" onPress={() => router.push('/care')} />
      <Line icon="people" title="Family team" text="Find animals together" onPress={() => router.push('/team')} />
      <Line icon="grid" title="Bingo winner of the day" text="Whoever finds the most animals on their card" onPress={() => router.push('/bingo')} />
      <Line icon="image" title={`Photo theme: ${theme.title}`} text={theme.text} onPress={() => router.push('/community')} />
      <Line icon="calendar" title="My year in the bush" text="Everything you saw, looked back on" onPress={() => router.push('/my-year')} />

      <Heading>{season.title}</Heading>
      <Words>{season.text}. {season.have.length} of {season.wanted.length} seen this season.</Words>
      <View style={styles.season}>
        {season.wanted.map((id) => {
          const species = getSpecies(id);
          const seen = season.have.includes(id);
          return species ? (
            <View key={id} style={styles.wanted}>
              <Image source={species.photo} style={[styles.wantedPhoto, !seen && { opacity: 0.45 }, seen && styles.wantedSeen]} contentFit="cover" />
              <Text numberOfLines={2} style={styles.wantedName}>
                {species.name}
              </Text>
            </View>
          ) : null;
        })}
      </View>

      <Heading more={all ? 'Show fewer' : 'Show all'} onMore={() => setAll(!all)}>{`Badges, ${got} of ${badges.length}`}</Heading>
      <Badges list={badges} most={all ? undefined : 4} />

      <Heading>Trusted spotter</Heading>
      <Words>
        A small green shield next to your name. You get it with {RULES.trustedAfter} sightings that have a photo, and when nothing you shared had to be taken down. You have {photos}.
      </Words>

      {hasExamples() ? (
        <>
          <Heading>Offers from partners</Heading>
          <Words>These lodges and offers are made up, to show how it will look. None of them can be used.</Words>
          {OFFERS.map((offer) => (
            <View key={offer.name} style={styles.offer}>
              <ExampleTag label="Sample" />
              <Text style={styles.offerName}>{offer.what}</Text>
              <Words>{offer.name}. {points >= offer.need ? 'You earned this one.' : `From ${offer.need} points, ${offer.need - points} to go.`}</Words>
            </View>
          ))}
        </>
      ) : null}

      <Heading>Invite a friend</Heading>
      <Words>Once there’s a paid version, you and a friend who joins through you both get {RULES.invite}. It isn’t switched on yet.</Words>

      <Heading>Where your points come from</Heading>
      {parts.length ? parts.map((one) => <Line key={one.label} icon={one.icon as IconName} title={one.label} end={String(one.points)} />) : <Words>Nothing yet. Your first sighting starts it.</Words>}
      <View style={{ marginTop: 14 }}>
        <Words>There are no points for being first or fast. Drive slowly, and you’ll see more.</Words>
      </View>
      {me ? null : (
        <View style={{ marginTop: 22 }}>
          <SideBySide>
            <SignButton quiet label="Make a profile to show your badges" onPress={() => router.push('/account')} />
          </SideBySide>
        </View>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  level: { marginTop: 14, gap: 4 },
  levelName: { fontFamily: Fonts.bold, fontSize: 24, lineHeight: 31, letterSpacing: -0.5, color: Colors.sign },
  bar: { marginTop: 10 },
  between: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 6 },
  points: { fontFamily: Fonts.bold, fontSize: 16, lineHeight: 21, color: Colors.text },
  next: { flexShrink: 1, fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
  season: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  wanted: { width: '30%', flexGrow: 1 },
  wantedPhoto: { width: '100%', aspectRatio: 1.25, borderRadius: 12 },
  wantedSeen: { borderWidth: 2, borderColor: Colors.sign },
  wantedName: { marginTop: 5, fontFamily: Fonts.medium, fontSize: 14, lineHeight: 18, color: Colors.text },
  offer: { gap: 3, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  offerName: { marginTop: 5, fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, color: Colors.text },
});
