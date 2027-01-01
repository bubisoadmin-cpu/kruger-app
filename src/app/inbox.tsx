// The friends you write with, the newest first.
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { RoundButton } from '@/components/buttons';
import { ExampleTag } from '@/components/example-tag';
import { Page, Words } from '@/components/page';
import { needMe } from '@/components/social/parts';
import { Colors, Fonts } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { useChats } from '@/lib/chats';
import { ago } from '@/lib/sightings';

export default function InboxScreen() {
  const me = useMe();
  const chats = useChats();
  return (
    <Page title="Messages" home="/community" right={me?.child ? undefined : <RoundButton icon="add" label="Send a photo" onPress={() => needMe(() => router.push('/share'), me)} />}>
      <View style={styles.list}>
        {chats.map(({ person, last, fresh }) => (
          <Pressable key={person.id} accessibilityRole="link" accessibilityLabel={`${person.name}. ${last.words || 'A photo'}${fresh ? '. New' : ''}`} onPress={() => router.push({ pathname: '/chat', params: { id: person.id } })} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
            <Avatar picture={person.picture} photo={person.photo} size={54} />
            <View style={styles.words}>
              <View style={styles.top}>
                <Text numberOfLines={1} style={styles.name}>
                  {person.name}
                </Text>
                {person.sample ? <ExampleTag middle label="Sample" /> : null}
              </View>
              <Text numberOfLines={1} style={[styles.said, fresh && styles.new]}>
                {last.from === me?.id ? 'You: ' : ''}
                {last.words || 'A photo'}
              </Text>
            </View>
            <View style={styles.end}>
              <Text style={styles.small}>{ago(last.at)}</Text>
              {fresh ? <View style={styles.dot} /> : null}
            </View>
          </Pressable>
        ))}
        {chats.length ? null : <Words>{me?.child ? 'A child’s account has no messages.' : 'Nothing here yet. Tap the paper plane under a photo to send it to a friend.'}</Words>}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 80, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  words: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flexShrink: 1, fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, color: Colors.text },
  said: { fontFamily: Fonts.body, fontSize: 15.5, lineHeight: 21, color: Colors.textSoft },
  new: { fontFamily: Fonts.medium, color: Colors.text },
  end: { alignItems: 'flex-end', gap: 7 },
  small: { fontFamily: Fonts.body, fontSize: 13.5, lineHeight: 18, color: Colors.textSoft },
  dot: { width: 11, height: 11, borderRadius: 6, backgroundColor: Colors.sign },
});
