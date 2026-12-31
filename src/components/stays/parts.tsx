// The pieces the Stays screens share: a listing's picture, its card, and the safety advice.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image, type ImageProps } from 'expo-image';
import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ExampleTag } from '@/components/example-tag';
import { OwnPhoto } from '@/components/photo';
import { Sheet } from '@/components/sheet';
import { STAY_PICTURES } from '@/constants/stay-pictures';
import { Colors, Fonts } from '@/constants/theme';
import { buzz } from '@/lib/buzz';
import { isMadeUp } from '@/lib/social';
import { rand, SAFETY, saved, switchSaved, type Stay } from '@/lib/stays';

export function StayPicture({ photo, ...rest }: { photo?: string } & Omit<ImageProps, 'source'>) {
  if (photo && !photo.startsWith('stay:')) return <OwnPhoto name={photo} {...rest} />;
  return <Image source={photo ? STAY_PICTURES[photo.slice(5)] : undefined} contentFit="cover" {...rest} />;
}

export function SaveButton({ id, onPhoto }: { id: string; onPhoto?: boolean }) {
  const on = saved.use().includes(id);
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={on ? 'Take off your saved list' : 'Save this listing'} onPress={() => (buzz(), switchSaved(id))} style={({ pressed }) => [styles.save, onPhoto && styles.saveOn, pressed && { transform: [{ scale: 0.88 }] }]}>
      <Ionicons name={on ? 'bookmark' : 'bookmark-outline'} size={22} color={on ? Colors.sign : '#FFFFFF'} />
    </Pressable>
  );
}

export const openStay = (id: string) => router.push({ pathname: '/stay', params: { id } });
const STATE = { draft: 'Not up yet', live: 'Up', paused: 'Paused', sold: 'Sold' };

export const StayCard = memo(function StayCard({ stay, mine, wide }: { stay: Stay; mine?: boolean; wide?: boolean }) {
  return (
    <View style={[styles.card, wide && styles.cardWide]}>
      <Pressable accessibilityRole="link" accessibilityLabel={`${stay.resort || 'Your listing'}, week ${stay.week}, ${rand(stay.price)}`} onPress={() => (mine && stay.state === 'draft' ? router.push({ pathname: '/list-stay', params: { id: stay.id } }) : openStay(stay.id))} style={({ pressed }) => pressed && { opacity: 0.85 }}>
        <StayPicture photo={stay.photos[0]} style={styles.photo} />
        <View style={styles.tags}>
          {isMadeUp(stay.id) ? <ExampleTag label="Sample" /> : null}
          {mine ? <ExampleTag label={STATE[stay.state]} /> : null}
        </View>
        <View style={styles.row}>
          <Text numberOfLines={1} style={styles.name}>
            {stay.resort || 'No name yet'}
          </Text>
          <Text style={styles.price}>{stay.price ? rand(stay.price) : ''}</Text>
        </View>
        <Text numberOfLines={1} style={styles.text}>
          {[stay.area, stay.sleeps ? `sleeps ${stay.sleeps}` : '', stay.week ? `week ${stay.week}` : ''].filter(Boolean).join(', ')}
        </Text>
        <Text numberOfLines={1} style={styles.text}>
          {stay.dates}
        </Text>
      </Pressable>
      {mine ? null : (
        <View style={styles.corner}>
          <SaveButton id={stay.id} onPhoto />
        </View>
      )}
    </View>
  );
});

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
    <Text style={styles.text}>This app is only the notice board. Owners write their own listings and sell their own weeks. The app isn’t part of any sale, doesn’t hold money and can’t promise that a listing is true.</Text>
  </View>
);

const styles = StyleSheet.create({
  card: { marginBottom: 28 },
  cardWide: { width: '31.5%' },
  photo: { width: '100%', aspectRatio: 1.4, borderRadius: 18, marginBottom: 11, backgroundColor: Colors.panel },
  tags: { position: 'absolute', left: 12, top: 12, flexDirection: 'row', gap: 6 },
  corner: { position: 'absolute', right: 8, top: 8 },
  save: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(34,24,28,0.72)' },
  saveOn: { backgroundColor: 'rgba(30,22,25,0.6)' },
  row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  name: { flex: 1, fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, letterSpacing: -0.3, color: Colors.text },
  price: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 15.5, lineHeight: 21, color: Colors.textSoft },
  safety: { gap: 16 },
  advice: { flexDirection: 'row', gap: 12 },
  adviceText: { flex: 1, fontFamily: Fonts.body, fontSize: 16.5, lineHeight: 24, color: Colors.text },
});
