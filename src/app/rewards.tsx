// Rewards: your level and badges first, this week's goals next to it, and the rest under More.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ExampleTag } from '@/components/example-tag';
import { Heading, Line, Page, Words, type IconName } from '@/components/page';
import { Badges, BadgeSheet } from '@/components/rewards/badges';
import { LevelRing } from '@/components/rewards/level-ring';
import { Medal } from '@/components/rewards/medal';
import { Weekly } from '@/components/rewards/weekly';
import { Switcher } from '@/components/switcher';
import { RULES } from '@/constants/rules';
import { getSpecies } from '@/constants/species';
import { PEOPLE_WORD } from '@/constants/people-word';
import { Colors, Fonts } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { hasExamples } from '@/lib/examples';
import { isSpecial, metalOf, partOf, STOPS, themeNow, tierOf, TIERS, useRewards, type Badge } from '@/lib/rewards';

// Made-up lodges and offers. Nothing here can be used anywhere, so there is no code to copy.
const OFFERS = [
  { name: 'Slow Elephant Bend', what: '10% off two nights, Sunday to Thursday', need: 300 },
  { name: 'Red Grass Rondavels', what: 'A guided morning walk with your stay', need: 1500 },
  { name: 'The Dusty Warthog Shop', what: 'A free coffee with a field guide', need: 100 },
];

export default function RewardsScreen() {
  const me = useMe();
  const { points, parts, level, badges, stamps, streak, season, photos } = useRewards(me?.id);
  const [tab, setTab] = useState('badges');
  const [near, setNear] = useState<Badge>();
  const [theme] = useState(() => themeNow());
  // The tier you are closest to, of the badges you already started.
  const next = badges.filter((one) => !isSpecial(one) && one.have > 0 && tierOf(one) < 5).sort((a, b) => partOf(b) - partOf(a))[0];
  return (
    <Page title="Rewards">
      <View style={styles.level}>
        <LevelRing points={points} part={level.part} />
        <View style={{ flex: 1 }}>
          <Text style={styles.levelName}>{level.name}</Text>
          {level.next ? <Words>{level.next.from - points} points to {level.next.name}</Words> : <Words>The highest level there is</Words>}
          {streak > 1 ? <Words>{streak} weeks in a row</Words> : null}
        </View>
      </View>

      <Switcher
        options={[
          { id: 'badges', label: 'Badges' },
          { id: 'week', label: 'This week' },
          { id: 'more', label: 'More' },
        ]}
        on={tab}
        onChange={setTab}
      />

      {tab === 'badges' ? (
        <>
          {next ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Closest: ${next.name}`} onPress={() => setNear(next)} style={({ pressed }) => [styles.near, pressed && { opacity: 0.8 }]}>
              <Medal emblem={next.id} tier={TIERS[tierOf(next)]} size={62} />
              <View style={{ flex: 1 }}>
                <Text style={styles.nearTitle}>Almost {TIERS[tierOf(next)]}</Text>
                <Words>
                  {next.name}, {next.steps[tierOf(next)] - next.have} to go
                </Words>
              </View>
            </Pressable>
          ) : null}
          <Badges list={badges} />
          {near ? <BadgeSheet badge={near} onClose={() => setNear(undefined)} /> : null}
          {badges.some(metalOf) ? null : (
            <View style={{ marginTop: 26 }}>
              <Words>Your first sighting starts it all.</Words>
            </View>
          )}
        </>
      ) : null}

      {tab === 'week' ? (
        <>
          <Weekly />
          <Heading>{season.title}</Heading>
          <Words>
            {season.text}. {season.have.length} of {season.wanted.length} seen.
          </Words>
          <View style={styles.season}>
            {season.wanted.map((id) => {
              const species = getSpecies(id);
              const seen = season.have.includes(id);
              return species ? (
                <Pressable key={id} accessibilityRole="link" accessibilityLabel={seen ? `${species.name}, seen` : species.name} onPress={() => router.push({ pathname: '/species', params: { id } })} style={styles.wanted}>
                  <Image source={species.photo} style={[styles.wantedPhoto, seen ? styles.wantedSeen : { opacity: 0.5 }]} contentFit="cover" />
                  <Text numberOfLines={2} style={styles.wantedName}>
                    {species.name}
                  </Text>
                </Pressable>
              ) : null;
            })}
          </View>
        </>
      ) : null}

      {tab === 'more' ? (
        <>
          <Line icon="help-circle-outline" title="Daily quiz" onPress={() => router.push('/quiz')} />
          <Line icon="compass-outline" title="Park passport" text={`${stamps.size} of ${STOPS.length} stamps`} onPress={() => router.push('/passport')} />
          <Line icon="heart-outline" title="Good for the park" onPress={() => router.push('/care')} />
          <Line icon="people-outline" title="Family team" onPress={() => router.push('/team')} />
          <Line icon="image-outline" title={`Photo theme: ${theme.title.toLowerCase()}`} onPress={() => router.push('/community')} />
          <Line icon="calendar-outline" title="My year in the bush" onPress={() => router.push('/my-year')} />

          <Heading>Where your points come from</Heading>
          {parts.map((one) => (
            <Line key={one.label} icon={one.icon as IconName} title={one.label} text={one.text} end={String(one.points)} />
          ))}
          <View style={{ marginTop: 12 }}>
            <Words>There are none for being first or fast. Drive slowly, and you’ll see more.</Words>
          </View>

          {hasExamples() ? (
            <>
              <Heading>Offers from lodges</Heading>
              <Words>Made up, to show how it will look. None of them can be used.</Words>
              {OFFERS.map((offer) => (
                <View key={offer.name} style={styles.offer}>
                  <Text style={styles.offerName}>{offer.what}</Text>
                  <Words>
                    {offer.name}. {points >= offer.need ? 'You earned this one' : `From ${offer.need} points`}
                  </Words>
                  <ExampleTag label="Sample" />
                </View>
              ))}
            </>
          ) : null}

          <Heading>{`Trusted ${PEOPLE_WORD.one}`}</Heading>
          <Words>
            A green shield next to your name, after {RULES.trustedAfter} sightings with a photo and nothing taken down. You have {photos}.
          </Words>
          <Heading>Invite a friend</Heading>
          <Words>Once there’s a paid version, you and your friend both get {RULES.invite}. It isn’t switched on yet.</Words>
        </>
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  level: { flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 18, marginBottom: 14 },
  levelName: { fontFamily: Fonts.display, fontSize: 26, lineHeight: 33, letterSpacing: -0.6, color: Colors.text },
  near: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 26, borderRadius: 20, padding: 14, backgroundColor: Colors.panel },
  nearTitle: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, color: Colors.text },
  season: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  wanted: { width: '30%', flexGrow: 1 },
  wantedPhoto: { width: '100%', aspectRatio: 1.25, borderRadius: 12 },
  wantedSeen: { borderWidth: 2, borderColor: Colors.sign },
  wantedName: { marginTop: 5, fontFamily: Fonts.medium, fontSize: 14, lineHeight: 18, color: Colors.text },
  offer: { gap: 3, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  offerName: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, color: Colors.text },
});
