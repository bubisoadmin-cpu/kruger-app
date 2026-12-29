// The Activities tab: plan a drive, keep your trip, or play with your photos.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RoundButton, SignButton } from '@/components/buttons';
import { Glass } from '@/components/glass';
import { ask } from '@/components/message';
import { OwnPhoto } from '@/components/photo';
import { TopCorner } from '@/components/avatar';
import { BookCard } from '@/components/book/book-card';
import { Scene } from '@/components/scene';
import { Photos } from '@/constants/photos';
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

export default function ActivitiesScreen() {
  const { wide } = useLayout();
  const started = crafts.use();

  return (
    <Scene
      scene="create"
      short
      title="Activities"
      intro="Plan a drive, keep your trip, or make something from a photo."
      corner={<TopCorner />}>
      <View style={[styles.main, wide && styles.craftsWide]}>
        <Big
          image={Photos.zebra.source}
          title="Plan a drive"
          text="The roads where the animals are, and back before the gates close."
          button="Plan a drive"
          onPress={() => router.navigate('/plan')}
        />
        <Big
          image={Photos.elephants.source}
          title="Your trips"
          text="Add all your photos at once. They’re sorted into days, next to what you saw. Then make a book of them."
          button="Open my trips"
          onPress={() => router.navigate('/memories')}
        />
      </View>
      <BookCard />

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
    </Scene>
  );
}

type BigProps = { image: number; title: string; text: string; button: string; onPress: () => void };
function Big({ image, title, text, button, onPress }: BigProps) {
  const { wide } = useLayout();
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={title} onPress={onPress} style={({ pressed }) => [styles.big, wide && styles.craftWide, pressed && styles.pressed]}>
      <Image source={image} style={StyleSheet.absoluteFill} contentFit="cover" />
      <LinearGradient colors={['rgba(36,18,22,0)', 'rgba(36,18,22,0.5)', 'rgba(36,18,22,0.92)']} locations={[0.1, 0.48, 0.9]} style={StyleSheet.absoluteFill} />
      <Text accessibilityRole="header" style={styles.bigTitle}>
        {title}
      </Text>
      <Text style={styles.text}>{text}</Text>
      <View style={styles.button}>
        <SignButton label={button} onPress={onPress} />
      </View>
    </Pressable>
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
  main: { gap: Spacing.md },
  big: { minHeight: 270, justifyContent: 'flex-end', borderRadius: 28, overflow: 'hidden', padding: 20, backgroundColor: Colors.sheet },
  pressed: { transform: [{ scale: 0.985 }] },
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
