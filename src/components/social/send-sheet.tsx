// Send a photo to one or more friends: a photo of your own, or one from the feed.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { SideBySide, SignButton } from '@/components/buttons';
import { tell } from '@/components/message';
import { Box, Words } from '@/components/page';
import { Sheet } from '@/components/sheet';
import { toast } from '@/components/toast';
import { isProtected } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { buzz } from '@/lib/buzz';
import { sendNote, useFriends } from '@/lib/chats';
import { keepPhoto, photoUri } from '@/lib/photo-files';
import { PROTECT, type ShownPost } from '@/lib/social';

// `picture` has been checked already when it gets here.
type Props = { post?: ShownPost; picture?: { uri: string; species?: string }; start?: string; onClose: () => void; onSent?: () => void };
export function SendSheet({ post, picture, start = '', onClose, onSent }: Props) {
  const me = useMe();
  const friends = useFriends();
  const [to, setTo] = useState<string[]>([]);
  const [words, setWords] = useState(start);
  const [busy, setBusy] = useState(false);

  async function send() {
    if (isProtected(words)) return tell(PROTECT.title, PROTECT.text);
    setBusy(true);
    try {
      // A photo of your own is sent as a copy: taking it off your profile doesn't take it back here.
      const own = picture ?? (post && post.by === me?.id ? { uri: await photoUri(post.photo), species: post.species } : undefined);
      if (own) {
        const kept = await keepPhoto(own.uri);
        sendNote(to, words.trim(), { picture: { photo: kept.name, width: kept.width, height: kept.height, species: own.species } });
      } else sendNote(to, words.trim(), { post: post!.id });
      buzz('done');
      const first = friends.find((one) => one.person.id === to[0])?.person.name;
      toast(to.length === 1 ? `Sent to ${first}` : `Sent to ${to.length} friends`);
      onClose();
      onSent?.();
    } catch {
      setBusy(false);
      tell('That photo couldn’t be sent', 'Check that your phone has some free space, then try again.');
    }
  }

  if (!friends.length)
    return (
      <Sheet title="Send to friends" onClose={onClose}>
        <Words>{me?.child ? 'A child’s account can’t send messages.' : 'You can send photos to anyone who follows you. Nobody does yet.'}</Words>
      </Sheet>
    );
  return (
    <Sheet title="Send to friends" onClose={onClose}>
      {friends.map(({ person, friend }) => {
        const on = to.includes(person.id);
        return (
          <Pressable key={person.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={person.name} onPress={() => setTo(on ? to.filter((one) => one !== person.id) : [...to, person.id])} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
            <Avatar picture={person.picture} photo={person.photo} size={44} />
            <View style={styles.who}>
              <Text style={styles.name}>{person.name}</Text>
              <Text style={styles.small}>{[friend ? 'You follow each other' : 'Follows you', person.sample ? 'Sample' : ''].filter(Boolean).join('. ')}</Text>
            </View>
            <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={28} color={on ? Colors.sign : Colors.textSoft} />
          </Pressable>
        );
      })}
      <Box label="Add a few words" value={words} onChangeText={setWords} maxLength={300} placeholder="You don’t have to" />
      <View style={styles.button}>
        <SideBySide>
          <SignButton icon="paper-plane-outline" disabled={!to.length || busy} label={busy ? 'Sending…' : to.length > 1 ? `Send to ${to.length}` : 'Send'} onPress={send} />
        </SideBySide>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 62 },
  who: { flex: 1 },
  name: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 22, color: Colors.text },
  small: { fontFamily: Fonts.body, fontSize: 14.5, lineHeight: 19, color: Colors.textSoft },
  button: { marginTop: 20 },
});
