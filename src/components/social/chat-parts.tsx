// What a conversation is made of: the top with who it is, the bubbles, and the box to write in.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';

import { RoundButton } from '@/components/buttons';
import { Colors, Fonts, NoRing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { clock } from '@/lib/sightings';

type FrameProps = { name: string; about?: string; label: string; onName: () => void; onFlag: () => void; home: Href; count: number; write: ReactNode; children: ReactNode };
export function ChatFrame({ name, about, label, onName, onFlag, home, count, write, children }: FrameProps) {
  const { insets, gutter } = useLayout();
  const list = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    const timer = setTimeout(() => list.current?.scrollToEnd({ animated: count > 1 }), 60);
    return () => clearTimeout(timer);
  }, [count]);
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
      <View style={[styles.top, { paddingTop: insets.top + 12, paddingHorizontal: gutter }]}>
        <RoundButton icon="chevron-back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace(home))} />
        <Pressable accessibilityRole="link" accessibilityLabel={label} onPress={onName} style={styles.who}>
          <Text numberOfLines={1} style={styles.name}>
            {name}
          </Text>
          {about ? (
            <Text numberOfLines={1} style={styles.about}>
              {about}
            </Text>
          ) : null}
        </Pressable>
        <RoundButton icon="flag-outline" label="Report or block" onPress={onFlag} />
      </View>
      <ScrollView ref={list} style={styles.fill} contentContainerStyle={[styles.lines, { paddingHorizontal: gutter }]}>
        {children}
      </ScrollView>
      <View style={[styles.write, { paddingBottom: insets.bottom + 12, paddingHorizontal: gutter }]}>{write}</View>
    </KeyboardAvoidingView>
  );
}

export function Bubble({ mine, words, at, children }: { mine: boolean; words: string; at: number; children?: ReactNode }) {
  return (
    <View style={[styles.line, mine ? styles.mine : styles.theirs]}>
      {children}
      {words ? <Text style={[styles.words, mine && { color: Colors.ink }]}>{words}</Text> : null}
      <Text style={[styles.time, mine && { color: 'rgba(36,20,24,0.7)' }]}>{clock(at)}</Text>
    </View>
  );
}

// `onSend` calls `done` once the words are on their way, and the box is emptied.
export function WriteBar({ onSend, before }: { onSend: (words: string, done: () => void) => void; before?: ReactNode }) {
  const [words, setWords] = useState('');
  const send = () => {
    const clean = words.trim();
    if (clean) onSend(clean, () => setWords(''));
  };
  return (
    <>
      {before}
      <TextInput accessibilityLabel="Write a message" value={words} onChangeText={setWords} onSubmitEditing={send} maxLength={800} placeholder="Write a message" placeholderTextColor={Colors.textSoft} returnKeyType="send" style={[styles.input, NoRing]} />
      <Pressable accessibilityRole="button" accessibilityLabel="Send" disabled={!words.trim()} onPress={send} style={[styles.send, !words.trim() && { opacity: 0.4 }]}>
        <Ionicons name="arrow-up" size={24} color={Colors.ink} />
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ground },
  fill: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  who: { flex: 1, minHeight: 46, justifyContent: 'center' },
  name: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, color: Colors.text },
  about: { fontFamily: Fonts.medium, fontSize: 14.5, lineHeight: 19, color: Colors.sign },
  lines: { width: '100%', maxWidth: 720, alignSelf: 'center', gap: 8, paddingVertical: 16 },
  line: { maxWidth: '82%', borderRadius: 18, paddingHorizontal: 15, paddingTop: 11, paddingBottom: 7 },
  mine: { alignSelf: 'flex-end', backgroundColor: Colors.sign, borderBottomRightRadius: 5 },
  theirs: { alignSelf: 'flex-start', backgroundColor: Colors.raised, borderBottomLeftRadius: 5 },
  words: { fontFamily: Fonts.body, fontSize: 17, lineHeight: 24, color: Colors.text },
  time: { alignSelf: 'flex-end', fontFamily: Fonts.body, fontSize: 12.5, lineHeight: 17, color: Colors.textSoft },
  write: { flexDirection: 'row', gap: 10, paddingTop: 12, width: '100%', maxWidth: 760, alignSelf: 'center' },
  input: { flex: 1, minWidth: 0, height: 50, borderRadius: 25, paddingHorizontal: 18, paddingTop: 4, backgroundColor: Colors.panel, fontFamily: Fonts.body, fontSize: 17, color: Colors.text },
  send: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.sign },
});
