// Messages between a buyer and an owner, always about one listing.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { ask } from '@/components/message';
import { Page, Words } from '@/components/page';
import { Bubble, ChatFrame, WriteBar } from '@/components/social/chat-parts';
import { ReportSheet } from '@/components/social/parts';
import { openStay, SafetySheet } from '@/components/stays/parts';
import { Colors, Fonts } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { usePeople } from '@/lib/social';
import { markRead, RISKY, say, useTalks } from '@/lib/stays';

export default function TalkScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const me = useMe();
  const talk = useTalks().find((one) => one.id === id);
  const people = usePeople();
  const [wrong, setWrong] = useState(false);
  const [safety, setSafety] = useState(false);
  const count = talk?.lines.length ?? 0;
  useEffect(() => markRead(id), [id, count]);
  if (!talk || !me || me.child)
    return (
      <Page title="No messages here" home="/my-stays">
        <Words>This conversation is gone, or you blocked each other.</Words>
      </Page>
    );
  const other = people.find((one) => one.id === (talk.asker === me.id ? talk.owner : talk.asker));
  const risky = talk.lines.some((line) => RISKY.test(line.words));

  function send(words: string, done: () => void) {
    const go = () => {
      say(id, words);
      done();
    };
    if (RISKY.test(words)) ask('Wait a moment', 'This looks like it’s about paying, or it has a number in it. Never send bank details, codes or money through messages. Payments go through the resort’s office or your own lawyer.', 'Send it anyway', go);
    else go();
  }

  return (
    <ChatFrame name={other?.name ?? 'Someone who left'} about={talk.title} label={`Open the listing ${talk.title}`} onName={() => openStay(talk.stay)} onFlag={() => setWrong(true)} home="/my-stays" count={count} write={<WriteBar onSend={send} />}>
      <Pressable accessibilityRole="button" onPress={() => setSafety(true)} style={styles.safe}>
        <Ionicons name="shield-checkmark-outline" size={22} color={risky ? Colors.sign : Colors.leaf} />
        <Text style={styles.safeText}>{risky ? 'Someone here is talking about paying. Read this first.' : 'Never pay before the resort’s office has checked everything. Read why.'}</Text>
      </Pressable>
      {talk.lines.map((line, index) => (
        <Bubble key={index} mine={line.by === me.id} words={line.words} at={line.at} />
      ))}
      {talk.lines.length ? null : <Words>Ask about the unit, the levies, or why they’re selling.</Words>}
      {wrong ? <ReportSheet kind="message" what={talk.id} who={other} onClose={() => setWrong(false)} /> : null}
      {safety ? <SafetySheet onClose={() => setSafety(false)} /> : null}
    </ChatFrame>
  );
}

const styles = StyleSheet.create({
  safe: { flexDirection: 'row', alignItems: 'center', gap: 11, borderRadius: 14, padding: 14, marginBottom: 10, backgroundColor: Colors.panel },
  safeText: { flex: 1, fontFamily: Fonts.body, fontSize: 15.5, lineHeight: 21, color: Colors.text },
});
