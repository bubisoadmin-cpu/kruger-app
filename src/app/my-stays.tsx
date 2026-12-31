// My Stays: the weeks you listed, the ones you saved, and your messages.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { SideBySide, SignButton, SmallButton } from '@/components/buttons';
import { ask } from '@/components/message';
import { Page, Words } from '@/components/page';
import { StayCard } from '@/components/stays/parts';
import { Switcher } from '@/components/switcher';
import { toast } from '@/components/toast';
import { Colors, Fonts } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { dropPhoto } from '@/lib/photo-files';
import { usePeople } from '@/lib/social';
import { changeStay, dropStay, saved, unread, useStays, useTalks, type Stay } from '@/lib/stays';

export default function MyStaysScreen() {
  const { part: first = 'mine' } = useLocalSearchParams<{ part?: string }>();
  const [part, setPart] = useState(first);
  const me = useMe();
  const all = useStays();
  const kept = saved.use();
  const talks = useTalks();
  const people = usePeople();
  const mine = all.filter((stay) => stay.by === me?.id);
  const wanted = all.filter((stay) => kept.includes(stay.id));
  const waiting = talks.filter((talk) => me && unread(talk, me.id)).length;

  const remove = (stay: Stay) =>
    ask('Delete this listing?', 'It’s gone for everyone. To take it down for a while, use Pause.', 'Delete', () => {
      const undo = dropStay(stay.id);
      toast('Listing deleted', { undo, otherwise: () => stay.photos.forEach((photo) => dropPhoto(photo)) });
    });

  return (
    <Page title="My Stays" home="/stays">
      <View style={{ marginTop: 14 }}>
        <Switcher
          options={[
            { id: 'mine', label: 'Listed' },
            { id: 'saved', label: 'Saved' },
            { id: 'talks', label: waiting ? `Messages (${waiting})` : 'Messages' },
          ]}
          on={part}
          onChange={setPart}
        />
      </View>
      {part === 'mine' ? (
        <>
          {mine.map((stay) => (
            <View key={stay.id} style={styles.mine}>
              <StayCard stay={stay} mine />
              <SideBySide gap={8}>
                <SmallButton label={stay.state === 'draft' ? 'Carry on' : 'Edit'} onPress={() => router.push({ pathname: '/list-stay', params: { id: stay.id } })} />
                {stay.state === 'live' ? <SmallButton label="Pause" onPress={() => changeStay(stay.id, { state: 'paused' })} /> : null}
                {stay.state === 'paused' || stay.state === 'sold' ? <SmallButton label="Put up" onPress={() => changeStay(stay.id, { state: 'live' })} /> : null}
                {stay.state === 'live' || stay.state === 'paused' ? <SmallButton label="Sold" onPress={() => (changeStay(stay.id, { state: 'sold' }), toast('Marked as sold'))} /> : null}
                <SmallButton label="Delete" onPress={() => remove(stay)} />
              </SideBySide>
            </View>
          ))}
          {mine.length ? null : <Words>You haven’t listed anything yet. It takes about five minutes, with your levy statement next to you.</Words>}
          <View style={{ marginTop: 20 }}>
            <SideBySide>
              <SignButton icon="add" label="List my week" onPress={() => router.push('/list-stay')} />
            </SideBySide>
          </View>
        </>
      ) : null}
      {part === 'saved' ? wanted.length ? wanted.map((stay) => <StayCard key={stay.id} stay={stay} />) : <Words>Tap the bookmark on a listing to keep it here.</Words> : null}
      {part === 'talks' ? (
        talks.length ? (
          talks.map((talk) => {
            const other = people.find((one) => one.id === (talk.asker === me?.id ? talk.owner : talk.asker));
            const last = talk.lines.at(-1);
            const fresh = me && unread(talk, me.id);
            return (
              <Pressable key={talk.id} accessibilityRole="link" accessibilityLabel={`Messages with ${other?.name ?? 'someone'} about ${talk.title}`} onPress={() => router.push({ pathname: '/talk', params: { id: talk.id } })} style={({ pressed }) => [styles.talk, pressed && { opacity: 0.6 }]}>
                <Avatar picture={other?.picture} photo={other?.photo} size={48} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{other?.name ?? 'Someone who left'}</Text>
                  <Text numberOfLines={1} style={styles.about}>
                    {talk.title}
                  </Text>
                  <Text numberOfLines={1} style={[styles.last, fresh && { color: Colors.text }]}>
                    {last?.words ?? 'No messages yet'}
                  </Text>
                </View>
                {fresh ? <View style={styles.dot} /> : <Ionicons name="chevron-forward" size={20} color={Colors.textSoft} />}
              </Pressable>
            );
          })
        ) : (
          <Words>Questions you ask an owner, and questions people ask you, show here.</Words>
        )
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  mine: { marginBottom: 26 },
  talk: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  name: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, color: Colors.text },
  about: { fontFamily: Fonts.medium, fontSize: 14.5, lineHeight: 19, color: Colors.sign },
  last: { fontFamily: Fonts.body, fontSize: 15.5, lineHeight: 21, color: Colors.textSoft },
  dot: { width: 11, height: 11, borderRadius: 6, backgroundColor: Colors.sign },
});
