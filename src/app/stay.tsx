// One listing: the post itself, a way to ask the owner, whatever else they filled in, and comments.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RoundButton, SideBySide, SignButton } from '@/components/buttons';
import { ask } from '@/components/message';
import { Page, Words } from '@/components/page';
import { CommentBox, Comments } from '@/components/social/comments';
import { needMe, ReportSheet } from '@/components/social/parts';
import { callOwner, SafetySheet, SaveButton, StayPost } from '@/components/stays/parts';
import { Colors, Fonts } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { usePerson } from '@/lib/social';
import { askAbout, openTalk, rand, RISKY, useChecking, useStay } from '@/lib/stays';
import { dateText } from '@/lib/dates';

const day = (at: number) => dateText(at, { day: 'numeric', month: 'long', year: 'numeric' });
const listed = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0]);

export default function StayScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const me = useMe();
  const stay = useStay(id);
  const owner = usePerson(stay?.by);
  const checking = useChecking(id);
  const [wrong, setWrong] = useState(false);
  const [safety, setSafety] = useState(false);
  if (!stay || me?.child)
    return (
      <Page title="This listing is gone" home="/stays">
        <Words>It was sold, paused, or it’s being checked.</Words>
      </Page>
    );
  const mine = stay.by === me?.id;
  const facts = [
    ['Where', stay.address || stay.area],
    ['They own', stay.holds],
    ['Years left', stay.left],
    ['Yearly levy', [stay.levy ? rand(stay.levy) : '', stay.paid ? (stay.paid === 'yes' ? 'paid up' : 'not paid up yet') : ''].filter(Boolean).join(', ')],
    ['Special levy', stay.special.trim()],
    ['Transfer', [stay.transfer, stay.pays ? `paid by ${stay.pays.toLowerCase().replace('half each', 'both, half each')}` : ''].filter(Boolean).join(', ')],
  ].filter(([, value]) => value);
  const open = askAbout(stay);

  return (
    <Page
      home="/stays"
      right={
        <View style={styles.right}>
          {mine ? null : <SaveButton id={stay.id} />}
          {mine ? <RoundButton icon="pencil-outline" label="Change this listing" onPress={() => router.push({ pathname: '/list-stay', params: { id: stay.id } })} /> : <RoundButton icon="flag-outline" label="Report this listing" onPress={() => setWrong(true)} />}
        </View>
      }
      foot={<CommentBox id={stay.id} hint="Write a comment" careful={(words, send) => (RISKY.test(words) ? ask('Everyone can read this', 'It looks like it has a number or something about paying in it. Better to send that to the owner in a message.', 'Post it anyway', send) : send())} />}>
      {checking ? <Text style={styles.checking}>Someone reported this listing. Only you see it until it has been checked.</Text> : null}
      <StayPost stay={stay} whole />
      {mine ? null : (
        <View style={styles.buttons}>
          <SideBySide>
            <SignButton icon="chatbubble-outline" label="Message" onPress={() => needMe(() => router.push({ pathname: '/talk', params: { id: openTalk(stay) } }), me)} />
            {stay.phone ? <SignButton quiet icon="call-outline" label="Call" onPress={() => callOwner(stay)} /> : null}
          </SideBySide>
        </View>
      )}
      {facts.length ? (
        <View style={styles.facts}>
          {facts.map(([label, value]) => (
            <View key={label} style={styles.fact}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.value}>{value}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <View style={styles.notes}>
        {open.length && !mine ? <Words>Ask about {listed(open)}.</Words> : null}
        <Words>{stay.checks?.length ? `${stay.checks.map((check) => `${check.what} on ${day(check.at)}`).join('. ')}. Nothing else was checked.` : 'Nothing in this listing has been checked.'}</Words>
        <Pressable accessibilityRole="button" onPress={() => setSafety(true)} style={({ pressed }) => [styles.safe, pressed && { opacity: 0.6 }]}>
          <Ionicons name="shield-checkmark-outline" size={20} color={Colors.leaf} />
          <Text style={styles.safeText}>Before you pay anyone, read this</Text>
        </Pressable>
      </View>
      <Comments id={stay.id} mine={mine} />
      {wrong ? <ReportSheet kind="listing" what={stay.id} who={owner} onClose={() => setWrong(false)} /> : null}
      {safety ? <SafetySheet onClose={() => setSafety(false)} /> : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  right: { flexDirection: 'row', gap: 10 },
  checking: { marginBottom: 14, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 23, color: Colors.sign },
  buttons: { marginBottom: 22 },
  facts: { marginBottom: 14, borderTopWidth: 1, borderTopColor: Colors.hairline },
  fact: { flexDirection: 'row', gap: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  label: { width: 104, fontFamily: Fonts.body, fontSize: 15.5, lineHeight: 22, color: Colors.textSoft },
  value: { flex: 1, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
  notes: { gap: 8 },
  safe: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 44 },
  safeText: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, paddingTop: 2, color: Colors.text },
});
