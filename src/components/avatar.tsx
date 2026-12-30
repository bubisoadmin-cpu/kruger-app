// The round picture of whoever is logged in, and the buttons at the top of each tab.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { RoundButton } from '@/components/buttons';
import { getSpecies } from '@/constants/species';
import { Colors } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useMe } from '@/lib/accounts';

// `gear`: shows a cogwheel when there is no picture, for the button to Settings.
export function Avatar({ picture, size, gear }: { picture?: string; size: number; gear?: boolean }) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  const photo = getSpecies(picture)?.photo;
  if (photo) return <Image source={photo} style={[styles.photo, shape]} contentFit="cover" />;
  return (
    <View style={[styles.nobody, shape]}>
      <Ionicons name={gear ? 'settings-outline' : 'person-outline'} size={size * 0.48} color={Colors.text} />
    </View>
  );
}

// Opens Settings.
export function MeButton({ small }: { small?: boolean }) {
  const me = useMe();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={me ? `Settings, logged in as ${me.name}` : 'Settings'}
      hitSlop={6}
      onPress={() => router.push('/settings')}
      style={({ pressed }) => [small && styles.small, pressed && { transform: [{ scale: 0.95 }] }]}>
      <Avatar picture={me?.picture} size={small ? 44 : 48} gear />
    </Pressable>
  );
}

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function TopCorner() {
  const { wide } = useLayout();
  return (
    <View style={styles.corner}>
      <RoundButton icon="chevron-back" label="Back" onPress={goBack} />
      {wide ? null : <MeButton />}
    </View>
  );
}

const styles = StyleSheet.create({
  corner: { flex: 1, flexDirection: 'row', justifyContent: 'space-between' },
  small: { marginLeft: 12, marginRight: 4 },
  photo: { borderWidth: 2, borderColor: Colors.text, backgroundColor: Colors.night },
  nobody: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.glassEdge,
    backgroundColor: Colors.glassStrong,
  },
});
