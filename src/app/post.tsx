// One shared photo, big, with the comments under it.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Chip, RoundButton, SideBySide } from '@/components/buttons';
import { ask, tell } from '@/components/message';
import { Page, Words } from '@/components/page';
import { needMe, Name, openPerson, PersonRow, PostPicture, ReportSheet } from '@/components/social/parts';
import { LikeButton } from '@/components/social/post-card';
import { toast } from '@/components/toast';
import { getSpecies, isProtected } from '@/constants/species';
import { Colors, Fonts, NoRing } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { dropPhoto } from '@/lib/photo-files';
import { ago } from '@/lib/sightings';
import { addComment, changePost, dropComment, dropPost, useComments, usePeople, usePerson, usePosts } from '@/lib/social';

export default function PostScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const me = useMe();
  const post = usePosts().find((one) => one.id === id);
  const person = usePerson(post?.by);
  const everyone = usePeople();
  const talk = useComments(id);
  const [words, setWords] = useState('');
  const [wrong, setWrong] = useState<{ kind: 'photo' | 'comment'; what: string; by: string }>();
  if (!post || !person)
    return (
      <Page title="This photo is gone" home="/community">
        <Words>It was taken down, or it isn’t shared with you.</Words>
      </Page>
    );
  const mine = post.by === me?.id;
  const species = getSpecies(post.species);

  function send() {
    const clean = words.trim();
    if (!clean) return;
    if (isProtected(clean)) return tell('Let’s keep that one quiet', 'Please don’t write about rhinos or pangolins here, not even without a place. It helps keep them safe.');
    needMe(() => {
      addComment(id, clean);
      setWords('');
    }, me);
  }
  const remove = () =>
    ask('Take this photo down?', 'Its likes and comments go too. The photo in your trip stays.', 'Take it down', () => {
      const undo = dropPost(post.id);
      toast('Photo taken down', { undo, otherwise: () => dropPhoto(post.photo) });
      if (router.canGoBack()) router.back();
      else router.replace('/community');
    });

  return (
    <Page
      home="/community"
      most={760}
      right={mine ? <RoundButton icon="trash-outline" label="Take this photo down" onPress={remove} /> : <RoundButton icon="flag-outline" label="Report this photo" onPress={() => setWrong({ kind: 'photo', what: post.id, by: post.by })} />}
      foot={
        <View style={styles.write}>
          <TextInput accessibilityLabel="Write a comment" value={words} onChangeText={setWords} onSubmitEditing={send} maxLength={300} placeholder="Say something kind" placeholderTextColor={Colors.textSoft} returnKeyType="send" style={[styles.input, NoRing]} />
          <Pressable accessibilityRole="button" accessibilityLabel="Send" disabled={!words.trim()} onPress={send} style={[styles.send, !words.trim() && { opacity: 0.4 }]}>
            <Ionicons name="arrow-up" size={24} color={Colors.ink} />
          </Pressable>
        </View>
      }>
      <PostPicture photo={post.photo} contentFit="contain" style={[styles.photo, { aspectRatio: Math.max(0.7, post.width / post.height) }]} />
      <PersonRow person={person} under={ago(post.at)} />
      {post.words ? <Text style={styles.words}>{post.words}</Text> : null}
      <View style={styles.tools}>
        <LikeButton post={post} size={28} />
        {species ? (
          <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/species', params: { id: species.id } })} style={styles.animal}>
            <Text style={styles.animalText}>About the {species.name.toLowerCase()}</Text>
          </Pressable>
        ) : null}
      </View>
      {mine ? (
        <View style={styles.who}>
          <Text style={styles.label}>Who sees it</Text>
          <SideBySide>
            {me?.child ? null : <Chip label="Everyone" on={post.audience === 'everyone'} onPress={() => changePost(post.id, { audience: 'everyone' })} />}
            <Chip label="Followers" on={post.audience === 'followers'} onPress={() => changePost(post.id, { audience: 'followers' })} />
            <Chip label="Only me" on={post.audience === 'me'} onPress={() => changePost(post.id, { audience: 'me' })} />
          </SideBySide>
          <Words>{post.hidden ? 'Somebody reported this photo. Only you see it until it has been checked.' : 'Where and when it was taken is never shown.'}</Words>
        </View>
      ) : null}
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
              onPress={() => (one.by === me?.id || mine ? ask('Delete this comment?', one.words, 'Delete', () => dropComment(one.id)) : setWrong({ kind: 'comment', what: one.id, by: one.by }))}
              style={styles.dots}>
              <Ionicons name="ellipsis-horizontal" size={20} color={Colors.textSoft} />
            </Pressable>
          </View>
        );
      })}
      {wrong ? <ReportSheet kind={wrong.kind} what={wrong.what} who={everyone.find((one) => one.id === wrong.by)} onClose={() => setWrong(undefined)} /> : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', borderRadius: 16, marginBottom: 8, backgroundColor: Colors.panel },
  words: { marginTop: 2, fontFamily: Fonts.body, fontSize: 18, lineHeight: 26, color: Colors.text },
  tools: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  animal: { minHeight: 48, flexShrink: 1, paddingLeft: 12, justifyContent: 'center' },
  animalText: { textAlign: 'right', fontFamily: Fonts.medium, fontSize: 16, lineHeight: 21, color: Colors.sign },
  who: { marginTop: 10, gap: 8 },
  label: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
  heading: { marginTop: 20, marginBottom: 6, fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, color: Colors.text },
  comment: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, paddingVertical: 8 },
  said: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 22, color: Colors.text },
  dots: { width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' },
  write: { flexDirection: 'row', gap: 10 },
  input: { flex: 1, minWidth: 0, height: 50, borderRadius: 25, paddingHorizontal: 18, paddingTop: 4, backgroundColor: Colors.panel, fontFamily: Fonts.body, fontSize: 17, color: Colors.text },
  send: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.sign },
});
