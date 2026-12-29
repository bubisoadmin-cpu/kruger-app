// The animals another one is easily mistaken for, each with what to look for.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Alike } from '@/constants/alike';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';

export function AlikeList({ list }: { list: Alike[] }) {
  return list.map((one) => {
    const species = getSpecies(one.id);
    return (
      <Pressable
        key={one.id ?? one.name}
        disabled={!species}
        accessibilityRole={species ? 'link' : undefined}
        onPress={() => router.push({ pathname: '/species', params: { id: one.id } })}
        style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
        {species ? <Image source={species.photo} style={styles.photo} contentFit="cover" /> : null}
        <View style={styles.words}>
          <Text style={[styles.name, species && styles.link]}>{species?.name ?? one.name}</Text>
          <Text style={styles.tell}>{species?.clue ?? one.tell}</Text>
        </View>
      </Pressable>
    );
  });
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 14, marginTop: 12, borderRadius: 20, padding: 12, backgroundColor: 'rgba(255,255,255,0.08)' },
  photo: { width: 104, height: 104, borderRadius: 14 },
  words: { flex: 1, justifyContent: 'center', gap: 3 },
  name: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 23, letterSpacing: -0.3, color: Colors.text },
  link: { color: Colors.sign },
  tell: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
});
