// The small pieces of the shop: the basket button, the note about test prices, and a product's picture.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ImageStyle } from 'react-native';

import { RoundButton } from '@/components/buttons';
import { OwnPhoto } from '@/components/photo';
import { PRICES, type Product } from '@/constants/prices';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { basket, countIn } from '@/lib/basket';
import type { PictureRef } from '@/lib/picture';

export function BasketButton() {
  const count = countIn(basket.use());
  return (
    <View>
      <RoundButton icon="basket-outline" label={count ? `Basket, ${count} ${count === 1 ? 'thing' : 'things'}` : 'Basket, empty'} onPress={() => router.push('/basket')} />
      {count ? (
        <View style={styles.badge}>
          <Text maxFontSizeMultiplier={1} style={styles.badgeText}>
            {count}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export const TestNote = ({ text = 'Test prices. You can try everything, but nothing is paid and nothing is printed yet.' }: { text?: string }) =>
  PRICES.test ? (
    <View style={styles.note}>
      <Ionicons name="information-circle-outline" size={22} color={Colors.sign} />
      <Text style={styles.noteText}>{text}</Text>
    </View>
  ) : null;

export const PRODUCT_PICTURES: Record<Product, number> = {
  jigsaw: require('@/assets/photos/jigsaw.webp'),
  painting: require('@/assets/photos/paint.webp'),
  colouring: require('@/assets/photos/colouring-book.webp'),
  numbers: require('@/assets/photos/paint.webp'),
  crossword: require('@/assets/photos/crossword.webp'),
  trip: require('@/assets/photos/trip-book.webp'),
};
const isBook = (product: Product) => product === 'trip' || product === 'colouring';
export function ProductPicture({ product, picture, style }: { product: Product; picture?: PictureRef; style: StyleProp<ImageStyle> }) {
  if (picture?.photo) return <OwnPhoto name={picture.photo} style={style} />;
  if (picture?.species) return <Image source={getSpecies(picture.species)?.photo} contentFit="cover" style={style} />;
  return <Image source={PRODUCT_PICTURES[product]} contentFit={isBook(product) ? 'contain' : 'cover'} style={style} />;
}

export const Sum = ({ name, value, big }: { name: string; value: string; big?: boolean }) => (
  <View style={[styles.sum, big && styles.sumBig]}>
    <Text style={[styles.sumName, big && styles.bigText]}>{name}</Text>
    <Text style={[styles.sumValue, big && styles.bigText]}>{value}</Text>
  </View>
);

// How many: less, the number, more.
export function Count({ count, name, onChange, small }: { count: number; name: string; onChange: (count: number) => void; small?: boolean }) {
  const button = (icon: 'remove' | 'add', label: string, to: number, off: boolean) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: off }} disabled={off} hitSlop={4} onPress={() => onChange(to)} style={({ pressed }) => [styles.step, small && styles.stepSmall, off && { opacity: 0.35 }, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={22} color={Colors.text} />
    </Pressable>
  );
  return (
    <View style={styles.count}>
      {button('remove', `One ${name} less`, count - 1, count <= 1)}
      <Text accessibilityLiveRegion="polite" style={styles.number}>
        {count}
      </Text>
      {button('add', `One ${name} more`, count + 1, count >= 50)}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { position: 'absolute', right: -5, top: -5, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.sign, pointerEvents: 'none' },
  badgeText: { paddingTop: 2, fontFamily: Fonts.bold, fontSize: 13, lineHeight: 17, color: Colors.ink },
  note: { flexDirection: 'row', gap: 10, marginTop: 18, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(255,196,74,0.12)' },
  noteText: { flex: 1, fontFamily: Fonts.medium, fontSize: 15, lineHeight: 21, color: Colors.text },
  sum: { flexDirection: 'row', justifyContent: 'space-between', gap: 14 },
  sumBig: { marginTop: 6, paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.hairline },
  sumName: { fontFamily: Fonts.body, fontSize: 16.5, lineHeight: 22, color: Colors.textSoft },
  sumValue: { fontFamily: Fonts.medium, fontSize: 16.5, lineHeight: 22, color: Colors.text },
  bigText: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 27, color: Colors.text },
  count: { flexDirection: 'row', alignItems: 'center' },
  step: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.raised },
  stepSmall: { width: 42, height: 42 },
  number: { minWidth: 46, paddingTop: 3, textAlign: 'center', fontFamily: Fonts.bold, fontSize: 20, lineHeight: 26, color: Colors.text, fontVariant: ['tabular-nums'] },
});
