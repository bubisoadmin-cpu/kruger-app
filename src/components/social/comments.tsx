// The comments under a photo or a listing, and the box to write one.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { ask, tell } from '@/components/message';
import { needMe, Name, openPerson, ReportSheet } from '@/components/social/parts';
import { isProtected } from '@/constants/species';
import { Colors, Fonts, NoRing } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { addComment, dropComment, useComments, usePeople } from '@/lib/social';

// `mine`: it's your photo or listing, so you may take away any comment under it.
export function Comments({ id, mine }: { id: string; mine: boolean }) {
  const me = useMe();
  const everyone = usePeople();
  const talk = useComments(id);
  const [wrong, setWrong] = useState<{ what: string; by: string }>();
  return (
    <View>
      <Text accessibilityRole="header" style={styles.heading}>
        {talk.length ? (talk.length === 1 ? '1 comment' : `${talk.length} comments`) : 'No comments yet'}
      </Text>
      {talk.map((one) => {
        const by = everyone.find((other) => other.id === one.by);
        if (!by) return null;
        return (
          <View key={one.id} style={styles.comment}>
            <Pressable accessibilityRole="link" accessibilityLabel={`Open the profile of ${by.name}`} onPress={() => openPerson(by.id)}>
              <Avatar picture={by.picture} photo={by.photo} size={38} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Name person={by} size={15} />
              <Text style={styles.said}>{one.words}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={one.by === me?.id ? 'Delete your comment' : `Report this comment by ${by.name}`}
              onPress={() => (one.by === me?.id || mine ? ask('Delete this comment?', one.words, 'Delete', () => dropComment(one.id)) : setWrong({ what: one.id, by: one.by }))}
              style={styles.dots}>
              <Ionicons name="ellipsis-horizontal" size={20} color={Colors.textSoft} />
            </Pressable>
          </View>
        );
      })}
      {wrong ? <ReportSheet kind="comment" what={wrong.what} who={everyone.find((one) => one.id === wrong.by)} onClose={() => setWrong(undefined)} /> : null}
    </View>
  );
}

// `careful` may stop a comment first, for example when it has bank details in it.
export function CommentBox({ id, hint, careful }: { id: string; hint: string; careful?: (words: string, send: () => void) => void }) {
  const me = useMe();
  const [words, setWords] = useState('');
  function send() {
    const clean = words.trim();
    if (!clean) return;
    if (isProtected(clean)) return tell('Let’s keep that one quiet', 'Please don’t write about rhinos or pangolins here, not even without a place. It helps keep them safe.');
    const go = () => {
      addComment(id, clean);
      setWords('');
    };
    needMe(() => (careful ? careful(clean, go) : go()), me);
  }
  return (
    <View style={styles.write}>
      <TextInput accessibilityLabel="Write a comment" value={words} onChangeText={setWords} onSubmitEditing={send} maxLength={300} placeholder={hint} placeholderTextColor={Colors.textSoft} returnKeyType="send" style={[styles.input, NoRing]} />
      <Pressable accessibilityRole="button" accessibilityLabel="Send" disabled={!words.trim()} onPress={send} style={[styles.send, !words.trim() && { opacity: 0.4 }]}>
        <Ionicons name="arrow-up" size={24} color={Colors.ink} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { marginTop: 20, marginBottom: 6, fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, color: Colors.text },
  comment: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, paddingVertical: 8 },
  said: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 22, color: Colors.text },
  dots: { width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' },
  write: { flexDirection: 'row', gap: 10 },
  input: { flex: 1, minWidth: 0, height: 50, borderRadius: 25, paddingHorizontal: 18, paddingTop: 4, backgroundColor: Colors.panel, fontFamily: Fonts.body, fontSize: 17, color: Colors.text },
  send: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.sign },
});
