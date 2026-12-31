// The pieces the Stays screens share: a listing as a plain post, a short row for your own lists,
// and the safety advice.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image, type ImageProps } from 'expo-image';
import { openURL } from 'expo-linking';
import { router } from 'expo-router';
import { memo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { ExampleTag } from '@/components/example-tag';
import { tell } from '@/components/message';
import type { IconName } from '@/components/page';
import { OwnPhoto } from '@/components/photo';
import { Sheet } from '@/components/sheet';
import { needMe, Name, openPerson, ReportSheet } from '@/components/social/parts';
import { STAY_PICTURES } from '@/constants/stay-pictures';
import { Colors, Fonts } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { buzz } from '@/lib/buzz';
import { shareText } from '@/lib/share-text';
import { ago } from '@/lib/sightings';
import { isMadeUp, switchLike, useComments, useLikes, usePerson } from '@/lib/social';
import { linesOf, rand, SAFETY, saved, switchSaved, titleOf, type Stay } from '@/lib/stays';

export function StayPicture({ photo, ...rest }: { photo?: string } & Omit<ImageProps, 'source'>) {
  if (photo && !photo.startsWith('stay:')) return <OwnPhoto name={photo} {...rest} />;
  return <Image source={photo ? STAY_PICTURES[photo.slice(5)] : undefined} contentFit="cover" {...rest} />;
}

export function SaveButton({ id }: { id: string }) {
  const on = saved.use().includes(id);
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={on ? 'Take off your saved list' : 'Save this listing'} onPress={() => (buzz(), switchSaved(id))} style={({ pressed }) => [styles.save, pressed && { transform: [{ scale: 0.88 }] }]}>
      <Ionicons name={on ? 'bookmark' : 'bookmark-outline'} size={22} color={on ? Colors.sign : Colors.text} />
    </Pressable>
  );
}

export const openStay = (id: string) => router.push({ pathname: '/stay', params: { id } });
export function callOwner(stay: Stay) {
  if (isMadeUp(stay.id)) return tell('A sample number', 'This listing is made up, and so is its phone number.');
  openURL(`tel:${stay.phone!.replace(/[^\d+]/g, '')}`).catch(() => tell('Calling isn’t possible here', stay.phone!));
}

// One listing, the way people already write them: who, when, and one short fact on each line.
export const StayPost = memo(function StayPost({ stay, whole }: { stay: Stay; whole?: boolean }) {
  const person = usePerson(stay.by);
  const me = useMe();
  const [wrong, setWrong] = useState(false);
  if (!person) return null;
  const mine = stay.by === me?.id;
  const lines = linesOf(stay);
  const shown = whole ? lines : lines.slice(0, 9);
  const text = (
    <View style={styles.lines}>
      {shown.map((line, i) => (
        <Text key={i} style={styles.line}>
          {line}
        </Text>
      ))}
      {shown.length < lines.length ? <Text style={styles.more}>See more</Text> : null}
    </View>
  );
  return (
    <View style={[styles.post, !whole && LATER, whole && { borderBottomWidth: 0, paddingBottom: 0 }]}>
      <View style={styles.top}>
        <Pressable accessibilityRole="link" accessibilityLabel={`Open the profile of ${person.name}`} onPress={() => openPerson(person.id)} style={({ pressed }) => [styles.who, pressed && { opacity: 0.6 }]}>
          <Avatar picture={person.picture} photo={person.photo} size={44} />
          <View style={{ flex: 1 }}>
            <Name person={person} size={17} />
            <View style={styles.when}>
              <Text style={styles.small}>{ago(stay.at)}</Text>
              <Ionicons accessibilityLabel="Everyone can see this" name="earth" size={14} color={Colors.textSoft} />
              {isMadeUp(stay.id) ? <ExampleTag middle label="Sample" /> : null}
            </View>
          </View>
        </Pressable>
        {whole ? null : (
          <Pressable accessibilityRole="button" accessibilityLabel={mine ? 'Change your listing' : `Report this listing by ${person.name}`} onPress={() => (mine ? router.push({ pathname: '/list-stay', params: { id: stay.id } }) : setWrong(true))} style={styles.dots}>
            <Ionicons name="ellipsis-horizontal" size={22} color={Colors.textSoft} />
          </Pressable>
        )}
      </View>
      {whole ? (
        text
      ) : (
        <Pressable accessibilityRole="link" accessibilityLabel={`Open the listing ${titleOf(stay)}, ${rand(stay.price)}`} onPress={() => openStay(stay.id)} style={({ pressed }) => pressed && { opacity: 0.7 }}>
          {text}
        </Pressable>
      )}
      {stay.phone ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Call ${person.name}`} onPress={() => callOwner(stay)} style={({ pressed }) => [styles.phone, pressed && { opacity: 0.6 }]}>
          <Text style={[styles.line, { color: Colors.sign }]}>
            {person.name}, {stay.phone}
          </Text>
        </Pressable>
      ) : null}
      {whole ? stay.photos.map((photo) => <StayPicture key={photo} photo={photo} style={styles.photo} />) : <Pictures photos={stay.photos} onPress={() => openStay(stay.id)} />}
      <Tools stay={stay} whole={whole} />
      {wrong ? <ReportSheet kind="listing" what={stay.id} who={person} onClose={() => setWrong(false)} /> : null}
    </View>
  );
});

function Pictures({ photos, onPress }: { photos: string[]; onPress: () => void }) {
  if (!photos.length) return null;
  const [first, ...others] = photos;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`See the ${photos.length === 1 ? 'photo' : `${photos.length} photos`}`} onPress={onPress} style={({ pressed }) => [styles.pictures, pressed && { opacity: 0.85 }]}>
      <StayPicture photo={first} style={{ flex: others.length ? 2 : 1, height: '100%', backgroundColor: Colors.panel }} />
      {others.length ? (
        <View style={{ flex: 1, gap: 3 }}>
          {others.slice(0, 2).map((photo) => (
            <StayPicture key={photo} photo={photo} style={{ flex: 1, backgroundColor: Colors.panel }} />
          ))}
          {others.length > 2 ? (
            <View style={styles.rest}>
              <Text style={styles.restText}>+{others.length - 2}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

function Tools({ stay, whole }: { stay: Stay; whole?: boolean }) {
  const me = useMe();
  const { count, mine } = useLikes(stay);
  const talk = useComments(stay.id).length;
  const share = () => shareText([isMadeUp(stay.id) ? '(A made-up sample listing)' : '', ...linesOf(stay), stay.phone ?? ''].filter(Boolean).join('\n'));
  return (
    <>
      {count || talk ? (
        <View style={styles.counts}>
          <Text style={styles.small}>{count ? `${count} ${count === 1 ? 'like' : 'likes'}` : ''}</Text>
          <Text style={styles.small}>{talk ? `${talk} ${talk === 1 ? 'comment' : 'comments'}` : ''}</Text>
        </View>
      ) : null}
      <View style={styles.tools}>
        <Tool icon={mine ? 'heart' : 'heart-outline'} color={mine ? '#FF6B5E' : undefined} label="Like" spoken={mine ? 'Take back your like' : 'Like'} onPress={() => needMe(() => (buzz(), switchLike(stay.id)), me)} />
        {whole ? null : <Tool icon="chatbubble-outline" label="Comment" onPress={() => openStay(stay.id)} />}
        <Tool icon="arrow-redo-outline" label="Share" onPress={share} />
      </View>
    </>
  );
}
const Tool = ({ icon, label, spoken = label, color = Colors.textSoft, onPress }: { icon: IconName; label: string; spoken?: string; color?: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={spoken} onPress={onPress} style={({ pressed }) => [styles.tool, pressed && { opacity: 0.6 }]}>
    <Ionicons name={icon} size={21} color={color} />
    <Text maxFontSizeMultiplier={1.2} style={styles.toolText}>
      {label}
    </Text>
  </Pressable>
);

// A listing in one of your own lists: just its name, and how it stands.
const STATE = { draft: 'Not up yet', live: 'Up', paused: 'Paused', sold: 'Sold' };
export const StayRow = ({ stay, mine }: { stay: Stay; mine?: boolean }) => (
  <Pressable accessibilityRole="link" accessibilityLabel={titleOf(stay) || 'Your listing'} onPress={() => (mine && stay.state === 'draft' ? router.push({ pathname: '/list-stay', params: { id: stay.id } }) : openStay(stay.id))} style={({ pressed }) => [styles.short, pressed && { opacity: 0.7 }]}>
    {stay.photos.length ? <StayPicture photo={stay.photos[0]} style={styles.thumb} /> : null}
    <View style={{ flex: 1 }}>
      <Text numberOfLines={2} style={styles.name}>
        {stay.resort ? titleOf(stay) : 'No name yet'}
      </Text>
      <Text numberOfLines={1} style={styles.about}>
        {[stay.dates, stay.price ? rand(stay.price) : ''].filter(Boolean).join(', ')}
      </Text>
      {mine ? <Text style={[styles.about, stay.state === 'live' && { color: Colors.leaf }]}>{STATE[stay.state]}</Text> : null}
    </View>
    <Ionicons name="chevron-forward" size={20} color={Colors.textSoft} />
  </Pressable>
);

export const SafetySheet = ({ onClose }: { onClose: () => void }) => (
  <Sheet title="Before you pay anyone" onClose={onClose}>
    <Safety />
  </Sheet>
);
export const Safety = () => (
  <View style={styles.safety}>
    {SAFETY.map((one) => (
      <View key={one} style={styles.advice}>
        <Ionicons name="shield-outline" size={22} color={Colors.leaf} />
        <Text style={styles.adviceText}>{one}</Text>
      </View>
    ))}
    <Text style={styles.about}>This app is only the notice board. Owners write their own listings and sell their own weeks. The app isn’t part of any sale, doesn’t hold money and can’t promise that a listing is true.</Text>
  </View>
);

// Browsers can leave out what is far from the screen.
const LATER = Platform.OS === 'web' ? ({ contentVisibility: 'auto', containIntrinsicSize: 'auto 420px' } as object) : null;

const styles = StyleSheet.create({
  post: { paddingBottom: 6, marginBottom: 20, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  top: { flexDirection: 'row', alignItems: 'center' },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50 },
  when: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  small: { fontFamily: Fonts.body, fontSize: 14.5, lineHeight: 20, color: Colors.textSoft },
  dots: { width: 48, height: 48, alignItems: 'flex-end', justifyContent: 'center' },
  lines: { marginTop: 10 },
  line: { fontFamily: Fonts.body, fontSize: 20, lineHeight: 29, letterSpacing: -0.1, color: Colors.text },
  more: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 24, color: Colors.textSoft },
  phone: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  pictures: { flexDirection: 'row', gap: 3, height: 230, marginTop: 12, borderRadius: 14, overflow: 'hidden' },
  photo: { width: '100%', aspectRatio: 1.4, marginTop: 12, borderRadius: 14, backgroundColor: Colors.panel },
  rest: { position: 'absolute', right: 0, bottom: 0, left: 0, height: '49.3%', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(20,14,16,0.55)' },
  restText: { fontFamily: Fonts.bold, fontSize: 24, lineHeight: 30, color: '#FFFFFF' },
  counts: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  tools: { flexDirection: 'row', marginTop: 6 },
  tool: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  toolText: { fontFamily: Fonts.medium, fontSize: 15.5, lineHeight: 21, paddingTop: 3, color: Colors.textSoft },
  save: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(54,41,46,0.84)' },
  short: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 70, paddingVertical: 11 },
  thumb: { width: 78, height: 58, borderRadius: 10, backgroundColor: Colors.panel },
  name: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, color: Colors.text },
  about: { fontFamily: Fonts.body, fontSize: 15.5, lineHeight: 21, color: Colors.textSoft },
  safety: { gap: 16 },
  advice: { flexDirection: 'row', gap: 12 },
  adviceText: { flex: 1, fontFamily: Fonts.body, fontSize: 16.5, lineHeight: 24, color: Colors.text },
});
