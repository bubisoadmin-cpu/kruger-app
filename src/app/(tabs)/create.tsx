// The Create tab: things you can make from your trip.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RoundButton, SignButton } from '@/components/buttons';
import { Glass } from '@/components/glass';
import { ask } from '@/components/message';
import { OwnPhoto } from '@/components/photo';
import { Scene } from '@/components/scene';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { crafts, removeCraft, type Craft } from '@/lib/crafts';

const CRAFTS = [
  {
    image: require('@/assets/photos/jigsaw.webp'),
    title: 'Photo jigsaw',
    text: 'Cut one of your photos into 24 to 500 pieces and put it back together.',
    kind: 'jigsaw',
    button: 'New jigsaw',
  },
  {
    image: require('@/assets/photos/paint.webp'),
    title: 'Paint by number',
    text: 'Turn a photo into numbered shapes and colour it in, one shade at a time.',
    kind: 'paint',
    button: 'New painting',
  },
];

export default function CreateScreen() {
  const { wide } = useLayout();
  const started = crafts.use();

  return (
    <Scene
      scene="create"
      title="Create"
      intro="The gates are closed. Time to make something of the day."
      corner={<RoundButton icon="home-outline" label="Home" onPress={() => router.dismissTo('/')} />}>
      <Glass style={[styles.memories, wide && styles.memoriesWide]}>
        <View style={styles.words}>
          <Text accessibilityRole="header" style={styles.bigTitle}>
            Trip memories
          </Text>
          <Text style={styles.text}>
            Choose as many photos as you like. They become an album, day by day, next to what you saw.
            Then save it as a PDF to print.
          </Text>
        </View>
        <SignButton label="Open my album" onPress={() => router.navigate('/memories')} />
      </Glass>

      <View style={[styles.crafts, wide && styles.craftsWide]}>
        {CRAFTS.map((craft) => (
          <Glass key={craft.title} style={[styles.craft, wide && styles.craftWide]}>
            <Image source={craft.image} style={styles.picture} contentFit="cover" />
            <View style={styles.craftWords}>
              <Text style={styles.title}>{craft.title}</Text>
              <Text style={styles.text}>{craft.text}</Text>
              <View style={styles.button}>
                <SignButton label={craft.button} onPress={() => router.push({ pathname: '/start', params: { kind: craft.kind } })} />
              </View>
            </View>
          </Glass>
        ))}
      </View>

      {started.length ? (
        <Text accessibilityRole="header" style={styles.heading}>
          Carry on
        </Text>
      ) : null}
      <View style={[styles.started, wide && styles.craftsWide]}>
        {started.slice(0, 12).map((craft) => (
          <Started key={craft.id} craft={craft} />
        ))}
      </View>
    </Scene>
  );
}

function Started({ craft }: { craft: Craft }) {
  const name = craft.kind === 'jigsaw' ? `${craft.size}-piece jigsaw` : 'Painting';
  const part = craft.total ? craft.done.length / craft.total : 0;
  return (
    <Glass radius={22} style={styles.one}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Carry on with this ${name}`}
        onPress={() => router.push({ pathname: craft.kind === 'jigsaw' ? '/jigsaw' : '/paint', params: { id: craft.id } })}
        style={styles.oneOpen}>
        {craft.photo ? (
          <OwnPhoto name={craft.photo} style={styles.small} />
        ) : (
          <Image source={getSpecies(craft.species)?.photo} style={styles.small} contentFit="cover" />
        )}
        <View style={styles.words}>
          <Text style={styles.oneName}>{name}</Text>
          <Text style={styles.text}>{part >= 1 ? 'Finished' : `${Math.floor(part * 100)}% done`}</Text>
        </View>
      </Pressable>
      <RoundButton
        icon="trash-outline"
        label={`Delete this ${name}`}
        onPress={() => ask(`Delete this ${name.toLowerCase()}?`, 'You’ll lose how far you got.', 'Delete', () => removeCraft(craft.id))}
      />
    </Glass>
  );
}

const styles = StyleSheet.create({
  memories: { padding: Spacing.lg, gap: Spacing.lg, alignItems: 'flex-start' },
  memoriesWide: { flexDirection: 'row', alignItems: 'center', padding: 40 },
  words: { flexShrink: 1, flexGrow: 1, gap: Spacing.xs, maxWidth: 640 },
  bigTitle: { fontFamily: Fonts.display, fontSize: 30, letterSpacing: -0.9, color: Colors.text },
  title: { fontFamily: Fonts.bold, fontSize: 22, letterSpacing: -0.4, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
  button: { flexDirection: 'row', marginTop: Spacing.md },
  heading: { marginTop: Spacing.xl, marginBottom: 12, fontFamily: Fonts.bold, fontSize: 22, letterSpacing: -0.4, color: Colors.text },
  started: { gap: 10, flexWrap: 'wrap' },
  one: { flexDirection: 'row', alignItems: 'center', padding: 10, paddingRight: 14, minWidth: 320 },
  oneOpen: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  oneName: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, color: Colors.text },
  small: { width: 76, height: 64, borderRadius: 14 },
  crafts: { marginTop: Spacing.md, gap: Spacing.md },
  craftsWide: { flexDirection: 'row' },
  craft: { padding: 10 },
  craftWide: { flex: 1 },
  picture: { width: '100%', aspectRatio: 1.6, borderRadius: 20 },
  craftWords: { padding: 14, paddingTop: 18, gap: 2 },
});
