// One listing: the photos, everything the owner filled in, what was checked, and a way to ask.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { RoundButton, SideBySide, SignButton } from '@/components/buttons';
import { ExampleTag } from '@/components/example-tag';
import { Heading, Page, Words } from '@/components/page';
import { needMe, PersonRow, ReportSheet } from '@/components/social/parts';
import { SafetySheet, SaveButton, StayPicture } from '@/components/stays/parts';
import { Colors, Fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useMe } from '@/lib/accounts';
import { isMadeUp, usePerson } from '@/lib/social';
import { KINDS, openTalk, rand, useChecking, useStay } from '@/lib/stays';

const day = (at: number) => new Date(at).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' });

export default function StayScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { width, gutter } = useLayout();
  const me = useMe();
  const stay = useStay(id);
  const owner = usePerson(stay?.by);
  const checking = useChecking(id);
  const [wrong, setWrong] = useState(false);
  const [safety, setSafety] = useState(false);
  const [at, setAt] = useState(0);
  if (!stay || me?.child)
    return (
      <Page title="This listing is gone" home="/stays">
        <Words>It was sold, paused, or it’s being checked.</Words>
      </Page>
    );
  const mine = stay.by === me?.id;
  const across = Math.min(width, 760 + gutter * 2);
  const facts: [string, string][] = [
    ['Where', stay.address],
    ['Unit', `${stay.unit}, sleeps ${stay.sleeps}`],
    ['Week', `Week ${stay.week}, ${stay.dates}`],
    ['Season', stay.season],
    ['What the owner holds', stay.holds],
    ['Years left', stay.left],
    ['Yearly levy', `${rand(stay.levy)}, ${stay.paid === 'yes' ? 'paid up' : 'not paid up yet'}`],
    ['Special levy', stay.special],
    ['Transfer', `${stay.transfer}. Paid by ${stay.pays.toLowerCase().replace('half each', 'both, half each')}`],
  ];
  return (
    <Page
      home="/stays"
      most={760}
      right={
        <View style={styles.right}>
          {mine ? null : <SaveButton id={stay.id} />}
          {mine ? <RoundButton icon="pencil-outline" label="Change this listing" onPress={() => router.push({ pathname: '/list-stay', params: { id: stay.id } })} /> : <RoundButton icon="flag-outline" label="Report this listing" onPress={() => setWrong(true)} />}
        </View>
      }
      foot={
        mine ? undefined : (
          <SideBySide>
            <SignButton
              icon="chatbubble-outline"
              label="Ask the owner"
              onPress={() =>
                needMe(() => {
                  const talk = openTalk(stay);
                  router.push({ pathname: '/talk', params: { id: talk } });
                }, me)
              }
            />
          </SideBySide>
        )
      }>
      {checking ? <Text style={styles.checking}>Someone reported this listing. Only you see it until it has been checked.</Text> : null}
      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32} onScroll={(event) => setAt(Math.round(event.nativeEvent.contentOffset.x / across))} style={{ marginHorizontal: -gutter }}>
        {(stay.photos.length ? stay.photos : ['']).map((photo, index) => (
          <View key={index} style={{ width: across, paddingHorizontal: gutter }}>
            <StayPicture photo={photo || undefined} style={styles.photo} />
          </View>
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {stay.photos.length > 1 ? stay.photos.map((photo, index) => <View key={photo} style={[styles.dot, index === at && styles.dotOn]} />) : null}
      </View>
      {isMadeUp(stay.id) ? (
        <View style={styles.sample}>
          <ExampleTag middle label="Sample" />
          <Words>A made-up resort with made-up pictures.</Words>
        </View>
      ) : null}
      <Text accessibilityRole="header" style={styles.title}>
        {stay.resort}
      </Text>
      <Text style={styles.price}>
        {rand(stay.price)} <Text style={styles.per}>{KINDS.find((one) => one.kind === stay.kind)?.label.toLowerCase()}, the owner’s asking price</Text>
      </Text>
      {stay.words ? <Text style={styles.words}>{stay.words}</Text> : null}
      <View style={styles.facts}>
        {facts.map(([label, value]) => (
          <View key={label} style={styles.fact}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.value}>{value}</Text>
          </View>
        ))}
      </View>
      <Heading>Listed by the owner</Heading>
      {owner ? <PersonRow person={owner} follow={false} /> : null}
      {stay.checks?.length ? (
        stay.checks.map((check) => (
          <View key={check.what} style={styles.check}>
            <Ionicons name="document-text-outline" size={22} color={Colors.leaf} />
            <Text style={styles.checkText}>
              {check.what} on {day(check.at)}. Nothing else was checked.
            </Text>
          </View>
        ))
      ) : (
        <View style={styles.check}>
          <Ionicons name="alert-circle-outline" size={22} color={Colors.sign} />
          <Text style={styles.checkText}>Nothing in this listing has been checked yet. Ask to see the papers.</Text>
        </View>
      )}
      <View style={{ marginTop: 14 }}>
        <SideBySide>
          <SignButton quiet icon="shield-checkmark-outline" label="Before you pay anyone" onPress={() => setSafety(true)} />
        </SideBySide>
      </View>
      <View style={{ marginTop: 14 }}>
        <Words>Put up on {day(stay.at)}. You and the owner agree on everything yourselves. This app isn’t part of the sale.</Words>
      </View>
      {wrong ? (
        <ReportSheet
          kind="listing"
          what={stay.id}
          who={owner}
          onClose={() => {
            setWrong(false);
          }}
        />
      ) : null}
      {safety ? <SafetySheet onClose={() => setSafety(false)} /> : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  right: { flexDirection: 'row', gap: 10 },
  checking: { marginBottom: 14, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 23, color: Colors.sign },
  photo: { width: '100%', aspectRatio: 1.4, borderRadius: 20, backgroundColor: Colors.panel },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 7, height: 24, alignItems: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.raised },
  dotOn: { backgroundColor: Colors.sign },
  sample: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 8 },
  title: { fontFamily: Fonts.display, fontSize: 32, lineHeight: 37, letterSpacing: -0.9, color: Colors.text },
  price: { marginTop: 4, fontFamily: Fonts.bold, fontSize: 24, lineHeight: 31, color: Colors.sign },
  per: { fontFamily: Fonts.body, fontSize: 16, color: Colors.textSoft },
  words: { marginTop: 12, fontFamily: Fonts.body, fontSize: 17.5, lineHeight: 26, color: Colors.text },
  facts: { marginTop: 20, borderTopWidth: 1, borderTopColor: Colors.hairline },
  fact: { flexDirection: 'row', gap: 16, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  label: { width: 112, fontFamily: Fonts.body, fontSize: 15.5, lineHeight: 22, color: Colors.textSoft },
  value: { flex: 1, fontFamily: Fonts.medium, fontSize: 16.5, lineHeight: 23, color: Colors.text },
  check: { flexDirection: 'row', gap: 12, marginTop: 8 },
  checkText: { flex: 1, fontFamily: Fonts.body, fontSize: 16.5, lineHeight: 23, color: Colors.text },
});
