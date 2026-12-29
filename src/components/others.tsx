// What other people saw. Until sightings can be shared, these are examples.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ExampleTag } from '@/components/example-tag';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { examplesOn, useExamples } from '@/lib/examples';
import { ago } from '@/lib/sightings';

export function Others() {
  const { gutter } = useLayout();
  const list = useExamples();
  if (!list.length) return null;
  return (
    <View style={styles.all}>
      <View style={styles.top}>
        <Text accessibilityRole="header" style={styles.heading}>
          From other people
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Hide the examples" hitSlop={10} onPress={() => examplesOn.set(false)}>
          <Text style={styles.link}>Hide</Text>
        </Pressable>
      </View>
      <Text style={styles.text}>These are examples. Real ones will show here once sightings can be shared.</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={{ paddingHorizontal: gutter, gap: 10 }}>
        {list.map((item) => {
          const species = getSpecies(item.species)!;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="link"
              accessibilityLabel={`Example: ${species.name}, seen by ${item.by}. Show on the map`}
              onPress={() => router.navigate({ pathname: '/map', params: { sighting: item.id } })}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}>
              <Image source={species.photo} style={styles.photo} contentFit="cover" />
              <View style={styles.tag}>
                <ExampleTag />
              </View>
              <Text numberOfLines={1} style={styles.name}>
                {species.name}
                {item.count > 1 ? ` ×${item.count}` : ''}
              </Text>
              <Text numberOfLines={1} style={styles.small}>
                {item.by}, {ago(item.at).replace(/^J/, 'j')}
              </Text>
              <Text numberOfLines={1} style={styles.small}>
                {item.place}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  all: { marginTop: Spacing.lg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 27, letterSpacing: -0.4, color: Colors.text },
  link: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.sign },
  text: { marginTop: 2, marginBottom: 12, fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
  card: { width: 170, borderRadius: 20, padding: 8, paddingBottom: 12, backgroundColor: 'rgba(24,18,21,0.82)', borderWidth: 1, borderColor: Colors.hairline },
  photo: { width: '100%', height: 112, borderRadius: 14 },
  tag: { position: 'absolute', left: 14, top: 14 },
  name: { marginTop: 9, paddingHorizontal: 4, fontFamily: Fonts.bold, fontSize: 17, lineHeight: 22, color: Colors.text },
  small: { paddingHorizontal: 4, fontFamily: Fonts.body, fontSize: 14, lineHeight: 19, color: Colors.textSoft },
});
