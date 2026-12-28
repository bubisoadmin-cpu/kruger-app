// The Create tab: things you can make from your trip, by the fire after the gates close.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { RoundButton, SignButton } from '@/components/buttons';
import { Figure } from '@/components/figure';
import { Glass } from '@/components/glass';
import { Scene } from '@/components/scene';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';

const CRAFTS = [
  {
    image: require('@/assets/scenes/jigsaw.webp'),
    title: 'Photo jigsaw',
    text: 'Cut one of your photos into 24 to 500 pieces and put it back together.',
    when: 'Coming in version 1',
  },
  {
    image: require('@/assets/scenes/paint.webp'),
    title: 'Paint by number',
    text: 'Turn a photo into numbered shapes and colour it in, one shade at a time.',
    when: 'Coming after version 1',
  },
];

export default function CreateScreen() {
  const { wide, width, height } = useLayout();
  const size = wide ? Math.min(460, height * 0.52) : Math.min(280, width * 0.72, height * 0.32);

  return (
    <Scene
      scene="create"
      title="Create"
      intro="The gates are closed and the fire is lit. Time to make something of the day."
      corner={<RoundButton icon="home-outline" label="Home" onPress={() => router.dismissTo('/')} />}
      figure={<Figure name="book" size={size} standing />}>
      <Glass style={[styles.memories, wide && styles.memoriesWide]}>
        <View style={styles.words}>
          <Text accessibilityRole="header" style={styles.bigTitle}>
            Trip memories
          </Text>
          <Text style={styles.text}>
            Your sightings, photos and routes become an album that writes itself. Later, you can
            print it as a hardcover book.
          </Text>
        </View>
        <SignButton label="See an album page" onPress={() => router.navigate('/memories')} />
      </Glass>

      <View style={[styles.crafts, wide && styles.craftsWide]}>
        {CRAFTS.map((craft) => (
          <Glass key={craft.title} style={[styles.craft, wide && styles.craftWide]}>
            <Image source={craft.image} style={styles.picture} contentFit="cover" />
            <View style={styles.craftWords}>
              <Text style={styles.title}>{craft.title}</Text>
              <Text style={styles.text}>{craft.text}</Text>
              <Text style={styles.when}>{craft.when}</Text>
            </View>
          </Glass>
        ))}
      </View>
    </Scene>
  );
}

const styles = StyleSheet.create({
  memories: { padding: Spacing.lg, gap: Spacing.lg, alignItems: 'flex-start' },
  memoriesWide: { flexDirection: 'row', alignItems: 'center', padding: 40 },
  words: { flexShrink: 1, flexGrow: 1, gap: Spacing.xs, maxWidth: 640 },
  bigTitle: { fontFamily: Fonts.display, fontSize: 30, letterSpacing: -0.9, color: Colors.text },
  title: { fontFamily: Fonts.bold, fontSize: 22, letterSpacing: -0.4, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
  when: { marginTop: Spacing.sm, fontFamily: Fonts.medium, fontSize: 15, color: Colors.sign },
  crafts: { marginTop: Spacing.md, gap: Spacing.md },
  craftsWide: { flexDirection: 'row' },
  craft: { padding: 10 },
  craftWide: { flex: 1 },
  picture: { width: '100%', aspectRatio: 1.6, borderRadius: 20 },
  craftWords: { padding: 14, paddingTop: 18, gap: 2 },
});
