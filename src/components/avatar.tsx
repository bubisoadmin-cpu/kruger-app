// The round picture of a person, and the buttons at the top of each tab.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { RoundButton } from '@/components/buttons';
import { OwnPhoto } from '@/components/photo';
import { getSpecies } from '@/constants/species';
import { Colors } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useMe } from '@/lib/accounts';

// `picture` is an animal from the guide, `photo` one of your own, which goes first.
export function Avatar({ picture, photo, size }: { picture?: string; photo?: string; size: number }) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (photo) return <OwnPhoto name={photo} style={[styles.photo, shape]} />;
  const animal = getSpecies(picture)?.photo;
  if (animal) return <Image source={animal} style={[styles.photo, shape]} contentFit="cover" />;
  return (
    <View style={[styles.nobody, shape]}>
      <Ionicons name="person-outline" size={size * 0.46} color={Colors.text} />
    </View>
  );
}

// You, and the settings: always at the top right.
export function MyButtons() {
  const me = useMe();
  return (
    <View style={styles.mine}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={me ? `Your profile, ${me.username ?? me.name}` : 'Your profile'}
        hitSlop={4}
        onPress={() => router.push('/profile')}
        style={({ pressed }) => pressed && { opacity: 0.7 }}>
        <Avatar picture={me?.picture} photo={me?.photo} size={46} />
      </Pressable>
      <RoundButton icon="settings-outline" label="Settings" onPress={() => router.push('/settings')} />
    </View>
  );
}

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function TopCorner() {
  const { wide } = useLayout();
  return (
    <View style={styles.corner}>
      <RoundButton icon="chevron-back" label="Back" onPress={goBack} />
      {wide ? null : <MyButtons />}
    </View>
  );
}

const styles = StyleSheet.create({
  corner: { flex: 1, flexDirection: 'row', justifyContent: 'space-between' },
  mine: { flexDirection: 'row', gap: 10 },
  photo: { backgroundColor: Colors.panel },
  nobody: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(34,24,28,0.72)' },
});
