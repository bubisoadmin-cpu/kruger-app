// What other people saw. Until sightings can be shared, these are examples.
import { PEOPLE_WORD } from '@/constants/people-word';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ExampleTag } from '@/components/example-tag';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useExamples } from '@/lib/examples';
import { ago } from '@/lib/sightings';

export function Others() {
  const { gutter } = useLayout();
  const list = useExamples();
  if (!list.length) return null;
  return (
    <View style={styles.all}>
      <View style={styles.top}>
        <Text accessibilityRole="header" style={styles.heading}>
          From other {PEOPLE_WORD.many}
        </Text>
        <ExampleTag label="Examples" middle />
      </View>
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
              <Text numberOfLines={1} style={styles.name}>
                {species.name}
                {item.count > 1 ? ` ×${item.count}` : ''}
              </Text>
              <Text numberOfLines={2} style={styles.small}>
                {item.by}{'\n'}{ago(item.at)}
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
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  heading: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 27, letterSpacing: -0.4, color: Colors.text },
  card: { width: 132 },
  photo: { width: 132, height: 100, borderRadius: 14 },
  name: { marginTop: 7, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 21, color: Colors.text },
  small: { fontFamily: Fonts.body, fontSize: 14, lineHeight: 19, color: Colors.textSoft },
});
