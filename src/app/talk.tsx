// Messages between a buyer and an owner, always about one listing.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';

import { RoundButton } from '@/components/buttons';
import { ask } from '@/components/message';
import { Page, Words } from '@/components/page';
import { ReportSheet } from '@/components/social/parts';
import { openStay, SafetySheet } from '@/components/stays/parts';
import { Colors, Fonts, NoRing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useMe } from '@/lib/accounts';
import { clock } from '@/lib/sightings';
import { usePeople } from '@/lib/social';
import { markRead, RISKY, say, useTalks } from '@/lib/stays';

export default function TalkScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { insets, gutter } = useLayout();
  const me = useMe();
  const talk = useTalks().find((one) => one.id === id);
  const people = usePeople();
  const [words, setWords] = useState('');
  const [wrong, setWrong] = useState(false);
  const [safety, setSafety] = useState(false);
  const list = useRef<ScrollViewInstance>(null);
  const count = talk?.lines.length ?? 0;
  useEffect(() => {
    markRead(id);
    const timer = setTimeout(() => list.current?.scrollToEnd({ animated: count > 1 }), 60);
    return () => clearTimeout(timer);
  }, [id, count]);
  if (!talk || !me || me.child)
    return (
      <Page title="No messages here" home="/my-stays">
        <Words>This conversation is gone, or you blocked each other.</Words>
      </Page>
    );
  const other = people.find((one) => one.id === (talk.asker === me.id ? talk.owner : talk.asker));
  const risky = talk.lines.some((line) => RISKY.test(line.words));

  function send() {
    const clean = words.trim();
    if (!clean) return;
    const go = () => {
      say(id, clean);
      setWords('');
    };
    if (RISKY.test(clean)) ask('Wait a moment', 'This looks like it’s about paying, or it has a number in it. Never send bank details, codes or money through messages. Payments go through the resort’s office or your own lawyer.', 'Send it anyway', go);
    else go();
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
      <View style={[styles.top, { paddingTop: insets.top + 12, paddingHorizontal: gutter }]}>
        <RoundButton icon="chevron-back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/my-stays'))} />
        <Pressable accessibilityRole="link" accessibilityLabel={`Open the listing ${talk.title}`} onPress={() => openStay(talk.stay)} style={{ flex: 1 }}>
          <Text numberOfLines={1} style={styles.name}>
            {other?.name ?? 'Someone who left'}
          </Text>
          <Text numberOfLines={1} style={styles.about}>
            {talk.title}
          </Text>
        </Pressable>
        <RoundButton icon="flag-outline" label="Report or block" onPress={() => setWrong(true)} />
      </View>
      <ScrollView ref={list} contentContainerStyle={[styles.lines, { paddingHorizontal: gutter }]}>
        <Pressable accessibilityRole="button" onPress={() => setSafety(true)} style={styles.safe}>
          <Ionicons name="shield-checkmark-outline" size={22} color={risky ? Colors.sign : Colors.leaf} />
          <Text style={styles.safeText}>{risky ? 'Someone here is talking about paying. Read this first.' : 'Never pay before the resort’s office has checked everything. Read why.'}</Text>
        </Pressable>
        {talk.lines.map((line, index) => {
          const mine = line.by === me.id;
          return (
            <View key={index} style={[styles.line, mine ? styles.mine : styles.theirs]}>
              <Text style={[styles.words, mine && { color: Colors.ink }]}>{line.words}</Text>
              <Text style={[styles.time, mine && { color: 'rgba(36,20,24,0.7)' }]}>{clock(line.at)}</Text>
            </View>
          );
        })}
        {talk.lines.length ? null : <Words>Ask about the unit, the levies, or why they’re selling.</Words>}
      </ScrollView>
      <View style={[styles.write, { paddingBottom: insets.bottom + 12, paddingHorizontal: gutter }]}>
        <TextInput accessibilityLabel="Write a message" value={words} onChangeText={setWords} onSubmitEditing={send} maxLength={800} placeholder="Write a message" placeholderTextColor={Colors.textSoft} returnKeyType="send" style={[styles.input, NoRing]} />
        <Pressable accessibilityRole="button" accessibilityLabel="Send" disabled={!words.trim()} onPress={send} style={[styles.send, !words.trim() && { opacity: 0.4 }]}>
          <Ionicons name="arrow-up" size={24} color={Colors.ink} />
        </Pressable>
      </View>
      {wrong ? <ReportSheet kind="message" what={talk.id} who={other} onClose={() => setWrong(false)} /> : null}
      {safety ? <SafetySheet onClose={() => setSafety(false)} /> : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ground },
  top: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  name: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, color: Colors.text },
  about: { fontFamily: Fonts.medium, fontSize: 14.5, lineHeight: 19, color: Colors.sign },
  lines: { width: '100%', maxWidth: 720, alignSelf: 'center', gap: 8, paddingVertical: 16 },
  safe: { flexDirection: 'row', alignItems: 'center', gap: 11, borderRadius: 14, padding: 14, marginBottom: 10, backgroundColor: Colors.panel },
  safeText: { flex: 1, fontFamily: Fonts.body, fontSize: 15.5, lineHeight: 21, color: Colors.text },
  line: { maxWidth: '82%', borderRadius: 18, paddingHorizontal: 15, paddingTop: 11, paddingBottom: 7 },
  mine: { alignSelf: 'flex-end', backgroundColor: Colors.sign, borderBottomRightRadius: 5 },
  theirs: { alignSelf: 'flex-start', backgroundColor: Colors.raised, borderBottomLeftRadius: 5 },
  words: { fontFamily: Fonts.body, fontSize: 17, lineHeight: 24, color: Colors.text },
  time: { alignSelf: 'flex-end', fontFamily: Fonts.body, fontSize: 12.5, lineHeight: 17, color: Colors.textSoft },
  write: { flexDirection: 'row', gap: 10, paddingTop: 12, width: '100%', maxWidth: 760, alignSelf: 'center' },
  input: { flex: 1, minWidth: 0, height: 50, borderRadius: 25, paddingHorizontal: 18, paddingTop: 4, backgroundColor: Colors.panel, fontFamily: Fonts.body, fontSize: 17, color: Colors.text },
  send: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.sign },
});
