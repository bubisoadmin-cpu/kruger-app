// Everything you can have printed, with its price.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { startBook } from '@/components/book/book-card';
import { Page } from '@/components/page';
import { BasketButton, ProductPicture, TestNote } from '@/components/shop';
import type { Product } from '@/constants/prices';
import { Colors, Fonts } from '@/constants/theme';
import { priceFrom, PRODUCTS } from '@/lib/basket';
import { books, isFilled } from '@/lib/books';
import { rand } from '@/lib/rand';

const LIST: { product: Product; text: string; to: Href }[] = [
  { product: 'trip', text: 'Your photos, routes and sightings, in hard cover', to: '/memories' },
  { product: 'jigsaw', text: 'From your own photo, or an animal from the book', to: { pathname: '/start', params: { kind: 'jigsaw' } } },
  { product: 'painting', text: 'One animal on canvas, with the paints', to: { pathname: '/start', params: { kind: 'paint' } } },
  { product: 'colouring', text: 'The animals you saw, for kids or adults', to: { pathname: '/colouring-book', params: { kind: 'colour' } } },
  { product: 'numbers', text: 'The animals you saw, with numbers to paint', to: { pathname: '/colouring-book', params: { kind: 'numbers' } } },
  { product: 'crossword', text: 'Ten crosswords, from the days you had', to: '/crossword-book' },
];

export default function ShopScreen() {
  const made = books.use().filter(isFilled);
  return (
    <Page title="Have it printed" intro="Puzzles and books of your own trip, sent to your door." right={<BasketButton />} home="/activities">
      <TestNote />
      <View style={styles.list}>
        {LIST.map(({ product, text, to }) => (
          <Pressable
            key={product}
            accessibilityRole="link"
            accessibilityLabel={`${PRODUCTS[product].name}, from ${rand(priceFrom(product))}. ${text}`}
            onPress={() => {
              if (product !== 'trip' || made.length > 1) router.push(to);
              else if (made.length) router.push({ pathname: '/book', params: { id: made[0].id } });
              else startBook();
            }}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
            <ProductPicture product={product} style={styles.picture} />
            <View style={styles.words}>
              <Text style={styles.name}>{PRODUCTS[product].name}</Text>
              <Text style={styles.text}>{text}</Text>
              <Text style={styles.price}>From {rand(priceFrom(product))}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textSoft} />
          </Pressable>
        ))}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  picture: { width: 92, height: 80, borderRadius: 14 },
  words: { flex: 1 },
  name: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, letterSpacing: -0.3, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 15.5, lineHeight: 21, color: Colors.textSoft },
  price: { marginTop: 4, fontFamily: Fonts.bold, fontSize: 16, lineHeight: 21, color: Colors.sign },
});
