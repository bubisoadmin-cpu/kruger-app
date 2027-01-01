// You and one friend: the photos and words you sent each other.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { ask, tell } from '@/components/message';
import { Page, Words } from '@/components/page';
import { Bubble, ChatFrame, WriteBar } from '@/components/social/chat-parts';
import { openPerson, PostPicture, ReportSheet } from '@/components/social/parts';
import { openPost } from '@/components/social/post-card';
import { whenSafe } from '@/components/social/safe';
import { isProtected } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { buzz, NoMenu } from '@/lib/buzz';
import { markChat, sendNote, takeBack, useChats, useFriends, useSentPost } from '@/lib/chats';
import { keepPhoto } from '@/lib/photo-files';
import { usePerson } from '@/lib/social';
import type { Note } from '@/lib/social-store';
import { choosePhoto } from '@/lib/take-photo';

export default function ChatScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const me = useMe();
  const person = usePerson(id);
  const chat = useChats().find((one) => one.person.id === id);
  const friend = useFriends().some((one) => one.person.id === id);
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);
  const notes = chat?.notes ?? [];
  const count = notes.length;
  useEffect(() => markChat(id), [id, count]);
  // You can write to who follows you, and answer who wrote to you.
  const may = friend || notes.some((one) => one.from === id);
  if (!me || me.child || !person || (!may && !count))
    return (
      <Page title="No messages here" home="/inbox">
        <Words>You can write to people who follow you.</Words>
      </Page>
    );

  function send(words: string, done: () => void) {
    if (isProtected(words)) return tell('Let’s keep that one quiet', 'Please don’t write about rhinos or pangolins here, not even without a place. It helps keep them safe.');
    sendNote([id], words);
    done();
  }
  async function photo() {
    const uri = await choosePhoto();
    if (!uri) return;
    setBusy(true);
    await whenSafe([uri], '', async () => {
      try {
        const kept = await keepPhoto(uri);
        sendNote([id], '', { picture: { photo: kept.name, width: kept.width, height: kept.height } });
      } catch {
        tell('That photo couldn’t be sent', 'Check that your phone has some free space, then try again.');
      }
    });
    setBusy(false);
  }

  return (
    <ChatFrame
      name={person.name}
      about={person.sample ? 'Sample' : undefined}
      label={`Open the profile of ${person.name}`}
      onName={() => openPerson(person.id)}
      onFlag={() => setWrong(true)}
      home="/inbox"
      count={count}
      write={
        may ? (
          <WriteBar
            onSend={send}
            before={
              <Pressable accessibilityRole="button" accessibilityLabel={busy ? 'Checking the photo' : 'Send a photo'} disabled={busy} onPress={photo} style={({ pressed }) => [styles.add, pressed && { opacity: 0.7 }]}>
                {busy ? <ActivityIndicator color={Colors.sign} /> : <Ionicons name="image-outline" size={26} color={Colors.text} />}
              </Pressable>
            }
          />
        ) : (
          <Words>{`${person.name} has to follow you before you can write again.`}</Words>
        )
      }>
      {notes.map((note) => (
        <Bubble key={note.id} mine={note.from === me.id} words={note.words} at={note.at}>
          {note.photo || note.post ? <Sent note={note} mine={note.from === me.id} /> : null}
        </Bubble>
      ))}
      {count ? null : <Words>{`Send ${person.name} a photo, or just say hello.`}</Words>}
      {wrong ? <ReportSheet kind={count ? 'message' : 'person'} what={notes.findLast((one) => one.from === id)?.id ?? id} who={person} onClose={() => setWrong(false)} /> : null}
    </ChatFrame>
  );
}

function Sent({ note, mine }: { note: Note; mine: boolean }) {
  const held = useRef(false);
  const post = useSentPost(note.post);
  const photo = note.photo ?? post?.photo;
  if (!photo) return <Text style={[styles.gone, mine && { color: Colors.ink }]}>This photo was taken down.</Text>;
  const [w, h] = post ? [post.width, post.height] : [note.width ?? 4, note.height ?? 3];
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={post ? 'Open this photo' : mine ? 'Your photo. Press and hold to take it back' : 'A photo'}
      onPress={() => (post ? openPost(post.id) : note.species && photo.startsWith('species:') ? router.push({ pathname: '/species', params: { id: note.species } }) : router.push({ pathname: '/look', params: { photo } }))}
      onLongPress={() => {
        if (!mine) return;
        held.current = true;
        buzz();
      }}
      onPressOut={() => {
        // Asked once the finger is up, or letting go would close the question again.
        if (!held.current) return;
        held.current = false;
        setTimeout(() => ask('Take this photo back?', 'It goes away for both of you.', 'Take it back', () => takeBack(note)), 60);
      }}
      style={NoMenu}>
      <PostPicture photo={photo} style={[styles.photo, { aspectRatio: Math.max(0.75, Math.min(1.7, w / h)) }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  add: { width: 46, height: 50, alignItems: 'center', justifyContent: 'center' },
  photo: { width: 248, maxWidth: '100%', marginHorizontal: -7, marginTop: -3, marginBottom: 7, borderRadius: 13 },
  gone: { fontFamily: Fonts.body, fontStyle: 'italic', fontSize: 16, lineHeight: 23, color: Colors.textSoft },
});
