// One shared photo in the feed: who, the photo, a heart, the comments.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { memo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { needMe, Name, openPerson, PostPicture, ReportSheet } from '@/components/social/parts';
import { SendSheet } from '@/components/social/send-sheet';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { buzz } from '@/lib/buzz';
import { maySend } from '@/lib/chats';
import { ago } from '@/lib/sightings';
import { switchLike, useComments, useLikes, usePerson, type ShownPost } from '@/lib/social';

export const openPost = (id: string) => router.push({ pathname: '/post', params: { id } });

export function LikeButton({ post, size = 26 }: { post: ShownPost; size?: number }) {
  const me = useMe();
  const { count, mine } = useLikes(post);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${mine ? 'Take back your like' : 'Like'}. ${count} ${count === 1 ? 'like' : 'likes'}`}
      onPress={() => needMe(() => (buzz(), switchLike(post.id)), me)}
      style={({ pressed }) => [styles.tool, pressed && { transform: [{ scale: 0.88 }] }]}>
      <Ionicons name={mine ? 'heart' : 'heart-outline'} size={size} color={mine ? '#FF6B5E' : Colors.text} />
      <Text style={styles.count}>{count}</Text>
    </Pressable>
  );
}

export const PostCard = memo(function PostCard({ post }: { post: ShownPost }) {
  const person = usePerson(post.by);
  const talk = useComments(post.id).length;
  const [wrong, setWrong] = useState(false);
  const [sending, setSending] = useState(false);
  const me = useMe();
  if (!person) return null;
  const species = getSpecies(post.species);
  return (
    <View style={[styles.card, LATER]}>
      <View style={styles.top}>
        <Pressable accessibilityRole="link" accessibilityLabel={`Open the profile of ${person.name}`} onPress={() => openPerson(person.id)} style={({ pressed }) => [styles.who, pressed && { opacity: 0.6 }]}>
          <Avatar picture={person.picture} photo={person.photo} size={40} />
          <View style={{ flex: 1 }}>
            <Name person={person} size={16} />
            <Text style={styles.small}>
              {ago(post.at)}
              {person.sample ? '. Sample' : ''}
            </Text>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={post.by === me?.id ? 'Open your photo' : `Report this photo by ${person.name}`}
          onPress={() => (post.by === me?.id ? openPost(post.id) : setWrong(true))}
          style={styles.more}>
          <Ionicons name="ellipsis-horizontal" size={22} color={Colors.textSoft} />
        </Pressable>
      </View>
      <Pressable accessibilityRole="link" accessibilityLabel={`Open this photo by ${person.name}`} onPress={() => openPost(post.id)}>
        <PostPicture photo={post.photo} style={[styles.photo, { aspectRatio: Math.max(0.8, Math.min(1.6, post.width / post.height)) }]} />
      </Pressable>
      <View style={styles.tools}>
        <LikeButton post={post} />
        <Pressable accessibilityRole="link" accessibilityLabel={`${talk} ${talk === 1 ? 'comment' : 'comments'}`} onPress={() => openPost(post.id)} style={styles.tool}>
          <Ionicons name="chatbubble-outline" size={24} color={Colors.text} />
          <Text style={styles.count}>{talk}</Text>
        </Pressable>
        {maySend(post, person, me?.id) ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Send this photo to friends" onPress={() => needMe(() => setSending(true), me)} style={styles.tool}>
            <Ionicons name="paper-plane-outline" size={24} color={Colors.text} />
          </Pressable>
        ) : null}
        {species ? (
          <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/species', params: { id: species.id } })} style={[styles.tool, styles.animal]}>
            <Text numberOfLines={1} style={styles.animalText}>
              {species.name}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {post.words ? <Text style={styles.words}>{post.words}</Text> : null}
      {sending ? <SendSheet post={post} onClose={() => setSending(false)} /> : null}
      {wrong ? <ReportSheet kind="photo" what={post.id} who={person} onClose={() => setWrong(false)} /> : null}
    </View>
  );
});

// Browsers can leave out what is far from the screen, however long the feed gets.
const LATER = Platform.OS === 'web' ? ({ contentVisibility: 'auto', containIntrinsicSize: 'auto 470px' } as object) : null;

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 600, paddingBottom: 22, marginBottom: 14, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  top: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 48 },
  small: { fontFamily: Fonts.body, fontSize: 14, lineHeight: 18, color: Colors.textSoft },
  more: { width: 48, height: 48, alignItems: 'flex-end', justifyContent: 'center' },
  photo: { width: '100%', borderRadius: 16, backgroundColor: Colors.panel },
  tools: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 4 },
  tool: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, minWidth: 44 },
  count: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 21, paddingTop: 3, color: Colors.text },
  animal: { flex: 1, justifyContent: 'flex-end' },
  animalText: { fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, color: Colors.sign },
  words: { fontFamily: Fonts.body, fontSize: 17, lineHeight: 24, color: Colors.text },
});
