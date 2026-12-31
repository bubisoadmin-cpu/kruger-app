// Which book do you want? To colour in or to paint by number, and for kids or for adults.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SideBySide } from '@/components/buttons';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { buzz } from '@/lib/buzz';
import type { Look } from '@/lib/book/draw';
import { colouring, useLook } from '@/lib/colouring';

const PICTURES = {
  colour: { kids: require('@/assets/photos/book-colour-kids.webp'), adults: require('@/assets/photos/book-colour-adults.webp') },
  numbers: { kids: require('@/assets/photos/book-numbers-kids.webp'), adults: require('@/assets/photos/book-numbers-adults.webp') },
};

export function BookChoice() {
  const look = useLook();
  const choose = (part: Partial<Look>) => {
    buzz();
    colouring.set((old) => ({ ...old, ...part }));
  };
  return (
    <View style={styles.all}>
      <Text accessibilityRole="header" style={styles.heading}>
        Which book?
      </Text>
      <SideBySide gap={12}>
        <Card picture={PICTURES.colour[look.level]} title="Colouring" text="Any colours you like" on={look.kind === 'colour'} onPress={() => choose({ kind: 'colour' })} />
        <Card picture={PICTURES.numbers[look.level]} title="Paint by number" text="A number for each colour" on={look.kind === 'numbers'} onPress={() => choose({ kind: 'numbers' })} />
      </SideBySide>
      <Text accessibilityRole="header" style={styles.heading}>
        Who is it for?
      </Text>
      <SideBySide gap={12}>
        <Card picture={PICTURES[look.kind].kids} title="Kids" text={look.kind === 'numbers' ? 'Big parts, 8 colours' : 'Easy, with bold lines'} on={look.level === 'kids'} onPress={() => choose({ level: 'kids' })} />
        <Card picture={PICTURES[look.kind].adults} title="Adults" text={look.kind === 'numbers' ? 'Small parts, about 20 colours' : 'Fine lines, more detail'} on={look.level === 'adults'} onPress={() => choose({ level: 'adults' })} />
      </SideBySide>
    </View>
  );
}

function Card({ picture, title, text, on, onPress }: { picture: number; title: string; text: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${title}. ${text}`} onPress={onPress} style={({ pressed }) => [styles.card, on && styles.on, pressed && styles.pressed]}>
      <View style={styles.paper}>
        <Image source={picture} style={styles.picture} contentFit="contain" />
      </View>
      <View style={styles.words}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.text}>{text}</Text>
      </View>
      {on ? <Ionicons name="checkmark-circle" size={30} color={Colors.sign} style={styles.tick} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  all: { gap: 12 },
  heading: { marginTop: Spacing.md, fontFamily: Fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4, color: Colors.text },
  card: { flexGrow: 1, borderRadius: 22, borderWidth: 3, borderColor: 'transparent', overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.09)' },
  on: { borderColor: Colors.sign },
  pressed: { transform: [{ scale: 0.98 }] },
  paper: { padding: 8, backgroundColor: '#FFFFFF' },
  picture: { width: '100%', aspectRatio: 1.293 },
  words: { paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12 },
  title: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 23, letterSpacing: -0.3, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  tick: { position: 'absolute', right: 8, top: 8, width: 30, height: 30, borderRadius: 15, overflow: 'hidden', backgroundColor: 'rgba(28,18,22,0.85)' },
});
