// The Community tab: photos people chose to share, and the people themselves.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Heading, Words } from '@/components/page';
import { Scene } from '@/components/scene';
import { needMe, openPerson, PersonRow } from '@/components/social/parts';
import { PostCard } from '@/components/social/post-card';
import { MonthCard } from '@/components/social/month-card';
import { Switcher } from '@/components/switcher';
import { MANY, PEOPLE_WORD } from '@/constants/people-word';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useMe } from '@/lib/accounts';
import { useChats } from '@/lib/chats';
import { themeNow } from '@/lib/rewards';
import { followedBy, useAsking, useBlocked, useFollows, usePeople, usePosts } from '@/lib/social';

type Part = 'all' | 'mine' | 'theme';

export default function CommunityScreen() {
  const { wide, gutter } = useLayout();
  const me = useMe();
  const posts = usePosts();
  const follows = useFollows();
  const people = usePeople();
  const blocked = useBlocked();
  const asking = useAsking();
  const chats = useChats();
  const fresh = chats.filter((one) => one.fresh);
  const [part, setPart] = useState<Part>('all');
  const [limit, setLimit] = useState(8);
  const [theme] = useState(() => themeNow());

  const following = useMemo(() => new Set(me ? followedBy(follows, me.id) : []), [follows, me]);
  const shown = useMemo(
    () => posts.filter((post) => (part === 'all' ? true : part === 'mine' ? following.has(post.by) || post.by === me?.id : post.theme === theme.id)),
    [posts, part, following, me?.id, theme],
  );
  const others = people.filter((one) => one.id !== me?.id && !one.child && !blocked.has(one.id));

  const more = () => setLimit((old) => (old < shown.length ? old + 6 : old));

  return (
    <Scene scene="create" tiny title="Community" onEnd={more}>
      {asking.length ? (
        <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/people', params: { show: 'asking' } })} style={({ pressed }) => [styles.asking, pressed && { opacity: 0.7 }]}>
          <Ionicons name="person-add-outline" size={22} color={Colors.sign} />
          <Text style={styles.askingText}>{asking.length === 1 ? `${asking[0].name} asks to follow you` : `${asking.length} ${PEOPLE_WORD.many} ask to follow you`}</Text>
          <Ionicons name="chevron-forward" size={20} color={Colors.textSoft} />
        </Pressable>
      ) : null}
      {chats.length ? (
        <Pressable accessibilityRole="link" onPress={() => router.push('/inbox')} style={({ pressed }) => [styles.asking, pressed && { opacity: 0.7 }]}>
          <Ionicons name="paper-plane-outline" size={22} color={Colors.sign} />
          <Text style={styles.askingText}>{fresh.length === 1 ? `${fresh[0].person.name} sent you ${fresh[0].last.photo || fresh[0].last.post ? 'a photo' : 'a message'}` : fresh.length ? `${fresh.length} friends wrote to you` : 'Messages'}</Text>
          {fresh.length ? <View style={styles.dot} /> : null}
          <Ionicons name="chevron-forward" size={20} color={Colors.textSoft} />
        </Pressable>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -gutter, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: gutter, gap: 14 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Share a photo" onPress={() => needMe(() => router.push('/share'), me)} style={({ pressed }) => [styles.face, pressed && { opacity: 0.7 }]}>
            <View style={styles.add}>
              <Ionicons name="add" size={34} color={Colors.ink} />
            </View>
            <Text numberOfLines={1} style={styles.faceName}>
              Share
            </Text>
          </Pressable>
          {others.map((one) => (
            <Pressable key={one.id} accessibilityRole="link" accessibilityLabel={`Open the profile of ${one.name}`} onPress={() => openPerson(one.id)} style={({ pressed }) => [styles.face, pressed && { opacity: 0.7 }]}>
              <View style={[styles.ring, following.has(one.id) && styles.ringOn]}>
                <Avatar picture={one.picture} photo={one.photo} size={62} />
              </View>
              <Text numberOfLines={1} style={styles.faceName}>
                {one.name}
              </Text>
            </Pressable>
          ))}
      </ScrollView>
      <View style={styles.switch}>
        <Switcher
          options={[
            { id: 'all', label: 'Everyone' },
            { id: 'mine', label: 'Following' },
            { id: 'theme', label: 'Theme' },
          ]}
          on={part}
          onChange={(id) => (setPart(id as Part), setLimit(8))}
        />
      </View>
      <View style={wide ? styles.columns : null}>
        <View style={styles.feed}>
          {part === 'theme' ? (
            <View style={styles.theme}>
              <Text style={styles.themeTitle}>This week’s theme: {theme.title.toLowerCase()}</Text>
              <Words>{theme.text}</Words>
            </View>
          ) : null}
          {part === 'theme' && !wide ? <MonthCard /> : null}
          {shown.slice(0, limit).map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
          {shown.length ? null : (
            <View style={styles.none}>
              <Text style={styles.themeTitle}>{part === 'mine' ? `Follow a few ${PEOPLE_WORD.many}` : 'No photos here yet'}</Text>
              <Words>{part === 'mine' ? 'Their photos show here. Tap a face above to have a look.' : 'Yours can be the first.'}</Words>
            </View>
          )}
          {shown.length > 3 && shown.length <= limit ? <Text style={styles.end}>That’s everything. New photos come in at the top.</Text> : null}
        </View>
        {wide ? (
          <View style={styles.side}>
            <MonthCard />
            {others.length ? <Heading>{MANY}</Heading> : null}
            {others.map((one) => (
              <PersonRow key={one.id} person={one} />
            ))}
          </View>
        ) : null}
      </View>
    </Scene>
  );
}

const styles = StyleSheet.create({
  asking: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, borderRadius: 16, paddingHorizontal: 16, marginBottom: Spacing.md, backgroundColor: Colors.panel },
  askingText: { flex: 1, fontFamily: Fonts.medium, fontSize: 16.5, lineHeight: 22, color: Colors.text },
  dot: { width: 11, height: 11, borderRadius: 6, backgroundColor: Colors.sign },
  face: { width: 72, alignItems: 'center', gap: 5 },
  ring: { padding: 3, borderRadius: 40, borderWidth: 2, borderColor: Colors.hairline },
  ringOn: { borderColor: Colors.sign },
  add: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.sign },
  faceName: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 18, color: Colors.text },
  switch: { marginTop: Spacing.md },
  columns: { flexDirection: 'row', gap: 64 },
  feed: { flex: 1, maxWidth: 600 },
  side: { width: 380 },
  theme: { marginBottom: Spacing.lg },
  themeTitle: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 26, color: Colors.text },
  end: { paddingVertical: Spacing.md, textAlign: 'center', fontFamily: Fonts.body, fontSize: 16, lineHeight: 22, color: Colors.textSoft },
  none: { paddingVertical: Spacing.lg },
});
