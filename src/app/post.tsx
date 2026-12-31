// One shared photo, big, with the comments under it.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Chip, RoundButton, SideBySide } from '@/components/buttons';
import { ask } from '@/components/message';
import { Page, Words } from '@/components/page';
import { Comments, CommentBox } from '@/components/social/comments';
import { PersonRow, PostPicture, ReportSheet } from '@/components/social/parts';
import { LikeButton } from '@/components/social/post-card';
import { toast } from '@/components/toast';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { dropPhoto } from '@/lib/photo-files';
import { ago } from '@/lib/sightings';
import { changePost, dropPost, stateOf, useFollows, usePerson, usePosts } from '@/lib/social';

export default function PostScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const me = useMe();
  const post = usePosts().find((one) => one.id === id);
  const person = usePerson(post?.by);
  const follows = useFollows();
  const [wrong, setWrong] = useState(false);
  if (!post || !person)
    return (
      <Page title="This photo is gone" home="/community">
        <Words>It was taken down, or it isn’t shared with you.</Words>
      </Page>
    );
  const mine = post.by === me?.id;
  const species = getSpecies(post.species);
  const mayTalk = mine || !person.talk || person.talk === 'everyone' || (person.talk === 'followers' && stateOf(follows, me?.id, person.id) === 'yes');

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
      right={mine ? <RoundButton icon="trash-outline" label="Take this photo down" onPress={remove} /> : <RoundButton icon="flag-outline" label="Report this photo" onPress={() => setWrong(true)} />}
      foot={mayTalk ? <CommentBox id={post.id} hint="Say something kind" /> : <Words>{person.talk === 'nobody' ? `${person.name} has comments switched off.` : `Only people who follow ${person.name} can comment.`}</Words>}>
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
      <Comments id={post.id} mine={mine} />
      {wrong ? <ReportSheet kind="photo" what={post.id} who={person} onClose={() => setWrong(false)} /> : null}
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
});
