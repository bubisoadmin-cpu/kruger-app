// The small pieces every community screen uses.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image, type ImageProps } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { SideBySide, SignButton, SmallButton } from '@/components/buttons';
import { ExampleTag } from '@/components/example-tag';
import { ask } from '@/components/message';
import { OwnPhoto } from '@/components/photo';
import { RankCoin } from '@/components/rewards/rank';
import { Sheet } from '@/components/sheet';
import { toast } from '@/components/toast';
import { PEOPLE_WORD } from '@/constants/people-word';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { buzz } from '@/lib/buzz';
import { useTrusted } from '@/lib/rewards';
import { block, follow, isPrivate, REASONS, report, stateOf, unfollow, useFollows, type Shown } from '@/lib/social';
import type { Report } from '@/lib/social-store';

// A photo someone shared. Samples use a photo that comes with the app.
export function PostPicture({ photo, ...rest }: { photo: string } & Omit<ImageProps, 'source'>) {
  if (photo.startsWith('species:')) return <Image source={getSpecies(photo.slice(8))?.photo} contentFit="cover" recyclingKey={photo} {...rest} />;
  return <OwnPhoto name={photo} {...rest} />;
}

// Before you can follow, like, comment or share, you need a name.
export function needMe(then: () => void, me: unknown) {
  if (me) return then();
  ask('You need an account for this', 'Choose a username, a password and a picture. Nothing is shared unless you choose to.', 'Create my account', () => router.push('/account'));
}

export const openPerson = (id: string) => router.push({ pathname: '/profile', params: { id } });

// The username, with the coin of their rank. A profile shows the rank with its name instead.
export function Name({ person, size = 17, coin = true }: { person: Shown; size?: number; coin?: boolean }) {
  const trusted = useTrusted(person);
  return (
    <View style={styles.name}>
      <Text numberOfLines={1} style={[styles.nameText, { fontSize: size, lineHeight: size * 1.3 }]}>
        {person.name}
      </Text>
      {coin && person.rank && !person.quiet ? <RankCoin rank={person.rank} size={Math.round(size * 1.12)} /> : null}
      {trusted ? <Ionicons accessibilityLabel={`Trusted ${PEOPLE_WORD.one}`} name="shield-checkmark" size={size * 0.9} color={Colors.leaf} /> : null}
      {person.child ? <Ionicons accessibilityLabel="Child" name="happy-outline" size={size * 0.95} color={Colors.textSoft} /> : null}
    </View>
  );
}

export function PersonRow({ person, under, follow: can = true }: { person: Shown; under?: string; follow?: boolean }) {
  const me = useMe();
  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="link" accessibilityLabel={`Open the profile of ${person.name}`} onPress={() => openPerson(person.id)} style={({ pressed }) => [styles.who, pressed && { opacity: 0.6 }]}>
        <Avatar picture={person.picture} photo={person.photo} size={46} />
        <View style={styles.words}>
          <View style={[styles.name, { flexWrap: 'wrap' }]}>
            <Name person={person} />
            {person.sample ? <ExampleTag middle label="Sample" /> : null}
          </View>
          <Text numberOfLines={1} style={styles.small}>
            {under ?? person.bio ?? ''}
          </Text>
        </View>
      </Pressable>
      {can && person.id !== me?.id ? <FollowButton person={person} small /> : null}
    </View>
  );
}

export function FollowButton({ person, small }: { person: Shown; small?: boolean }) {
  const me = useMe();
  const state = stateOf(useFollows(), me?.id, person.id);
  const label = state === 'yes' ? 'Following' : state === 'asked' ? 'Asked' : isPrivate(person) ? 'Ask to follow' : 'Follow';
  const press = () =>
    needMe(() => {
      buzz();
      if (state === 'yes') ask(`Stop following ${person.name}?`, 'Their photos leave your Following page.', 'Stop following', () => unfollow(person.id));
      else if (state === 'asked') unfollow(person.id);
      else {
        follow(person);
        // Sample people answer by themselves. This makes the screen look again when they have.
        if (isPrivate(person)) setTimeout(() => refresh((old) => old + 1), 6200);
      }
    }, me);
  const [, refresh] = useState(0);
  if (small)
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${person.name}`} onPress={press} style={({ pressed }) => [styles.follow, state !== 'no' && styles.followed, pressed && { opacity: 0.7 }]}>
        <Text style={[styles.followText, state === 'no' && { color: Colors.sign }]}>{label}</Text>
      </Pressable>
    );
  return <SignButton quiet={state !== 'no'} label={label} onPress={press} />;
}

// Something is wrong with this: say why, and stop seeing it.
export function ReportSheet({ kind, what, who, onClose }: { kind: Report['kind']; what: string; who?: Shown; onClose: () => void }) {
  const me = useMe();
  const thing = { photo: 'photo', comment: 'comment', person: 'person', listing: 'listing', message: 'message' }[kind];
  const reasons = kind === 'listing' ? ['It looks like a scam', 'It isn’t theirs to sell', 'Something in it isn’t true', 'It asks for money or bank details', 'Something else'] : kind === 'message' ? ['They ask for money or bank details', 'It’s unkind or unsafe', 'It looks like a scam', 'Something else'] : REASONS;
  return (
    <Sheet title={`Report this ${thing}`} onClose={onClose}>
      <Text style={styles.about}>You won’t see it any more, and it’s hidden from everyone until someone has checked it. They’re not told it was you.</Text>
      {reasons.map((why) => (
        <Pressable
          key={why}
          accessibilityRole="button"
          onPress={() => {
            report(kind, what, why);
            onClose();
            toast('Thank you. It’s hidden until it’s been checked');
          }}
          style={({ pressed }) => [styles.reason, pressed && { opacity: 0.6 }]}>
          <Text style={styles.reasonText}>{why}</Text>
          <Ionicons name="chevron-forward" size={20} color={Colors.textSoft} />
        </Pressable>
      ))}
      {who && who.id !== me?.id ? (
        <View style={{ marginTop: 16 }}>
          <SideBySide>
            <SmallButton
              icon="ban-outline"
              label={`Block ${who.name}`}
              onPress={() => {
                onClose();
                askBlock(who, me);
              }}
            />
          </SideBySide>
        </View>
      ) : null}
    </Sheet>
  );
}

export const askBlock = (who: Shown, me: unknown, then?: () => void) =>
  needMe(
    () =>
      ask(`Block ${who.name}?`, 'You won’t see each other’s photos, comments or messages. They’re not told. You can undo this in Settings.', 'Block', () => {
        block(who.id);
        toast(`${who.name} is blocked`);
        then?.();
      }),
    me,
  );

const styles = StyleSheet.create({
  name: { flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 },
  nameText: { flexShrink: 1, fontFamily: Fonts.bold, paddingTop: 2, color: Colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  words: { flex: 1 },
  small: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  follow: { minHeight: 44, minWidth: 104, alignItems: 'center', justifyContent: 'center', borderRadius: 14, paddingHorizontal: 12, backgroundColor: Colors.raised },
  followed: { backgroundColor: 'transparent', borderWidth: 1, borderColor: Colors.hairline },
  followText: { fontFamily: Fonts.bold, fontSize: 15, lineHeight: 20, paddingTop: 2, color: Colors.text },
  about: { marginBottom: 8, fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
  reason: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  reasonText: { fontFamily: Fonts.medium, fontSize: 17, lineHeight: 23, color: Colors.text },
});
