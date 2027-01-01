// One thing to have printed: choose the size and how many, and put it in the basket.
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import { SideBySide, SignButton } from '@/components/buttons';
import { Gone } from '@/components/gone';
import { Page, Words } from '@/components/page';
import { BasketButton, Count, ProductPicture, TestNote } from '@/components/shop';
import { toast } from '@/components/toast';
import { PRICES, type Option, type Product } from '@/constants/prices';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { addToBasket, extraPages, MOST, optionOf, priceOf, PRODUCTS } from '@/lib/basket';
import { buzz } from '@/lib/buzz';
import { rand } from '@/lib/rand';

const ABOUT: Record<Product, string> = {
  jigsaw: 'Your picture on thick card, cut into pieces, in a box with the picture on the lid.',
  painting: 'The animal on canvas with every part numbered, and the paints and brushes that go with it.',
  colouring: 'One page for every animal, printed on paper you can colour on.',
  numbers: 'One page for every animal, with numbers and the colours they stand for.',
  crossword: 'Ten crosswords, with the answers at the back.',
  trip: 'Your whole book in hard cover, printed on photo paper.',
};

type Params = { product?: Product; photo?: string; species?: string; title?: string; book?: string; pages?: string; level?: 'kids' | 'adults'; pieces?: string };
export default function PrintScreen() {
  const { product, photo, species, title, book, pages: many, level, pieces } = useLocalSearchParams<Params>();
  const known = product && product in PRODUCTS ? product : undefined;
  const options: Option[] = known ? PRICES[known] : [];
  // The size you chose in the app, or the one nearest to it.
  const [option, setOption] = useState(() => (pieces ? [...options].sort((a, b) => Math.abs(Number(a.id) - Number(pieces)) - Math.abs(Number(b.id) - Number(pieces)))[0]?.id : options[0]?.id) ?? '');
  const [count, setCount] = useState(1);
  if (!known) return <Gone text="That isn’t something we print." label="See what we print" to="/shop" />;

  const pages = Number(many) || undefined;
  const picture = photo ? { photo } : species ? { species } : undefined;
  const each = priceOf({ product: known, option, pages });
  const extra = extraPages(known, pages);
  const name = title || getSpecies(species)?.name || (photo ? 'Your photo' : PRODUCTS[known].name);
  const add = () => {
    addToBasket({ product: known, option: optionOf(known, option).id, title: name, picture, book, pages, level, count });
    buzz('done');
    toast('In your basket', { action: { label: 'See it', run: () => router.push('/basket') } });
    if (router.canGoBack()) router.back();
    else router.replace('/shop' as Href);
  };
  return (
    <Page
      right={<BasketButton />}
      home="/shop"
      foot={
        <View style={styles.foot}>
          <View>
            <Text style={styles.total}>{rand(each * count)}</Text>
            <Text style={styles.small}>{PRICES.test ? 'Test price' : 'Without delivery'}</Text>
          </View>
          <View style={styles.button}>
            <SideBySide>
              <SignButton icon="basket-outline" label="Add to basket" onPress={add} />
            </SideBySide>
          </View>
        </View>
      }>
      <ProductPicture product={known} picture={picture} style={styles.picture} />
      <Text accessibilityRole="header" style={styles.title}>
        {PRODUCTS[known].name}
      </Text>
      {name === PRODUCTS[known].name ? null : <Text style={styles.name}>{name}</Text>}
      <View style={styles.about}>
        <Words>{ABOUT[known]}</Words>
      </View>
      <View style={styles.options}>
        {options.map((one) => {
          const on = one.id === option;
          return (
            <Pressable key={one.id} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${one.name}, ${one.text}, ${rand(one.price)}`} onPress={() => setOption(one.id)} style={({ pressed }) => [styles.option, on && styles.on, pressed && { opacity: 0.8 }]}>
              <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={24} color={on ? Colors.sign : Colors.textSoft} />
              <View style={{ flex: 1 }}>
                <Text style={styles.optionName}>{one.name}</Text>
                <Text style={styles.small}>
                  {one.text}
                  {pages ? `, ${pages} pages` : ''}
                  {level ? `, for ${level}` : ''}
                </Text>
              </View>
              <Text style={styles.price}>{rand(one.price + extra * PRICES.extraPage)}</Text>
            </Pressable>
          );
        })}
      </View>
      {extra ? <Words>{`With ${extra} ${extra === 1 ? 'page' : 'pages'} more than ${PRICES.tripPages}, at ${rand(PRICES.extraPage)} a page.`}</Words> : null}
      <View style={styles.many}>
        <Text style={styles.optionName}>How many</Text>
        <Count count={count} name={PRODUCTS[known].short.toLowerCase()} onChange={(next) => setCount(Math.max(1, Math.min(MOST, next)))} />
      </View>
      <TestNote />
    </Page>
  );
}

const styles = StyleSheet.create({
  picture: { width: '100%', aspectRatio: 1.45, borderRadius: 20 },
  title: { marginTop: 20, fontFamily: Fonts.display, fontSize: 32, lineHeight: 37, letterSpacing: -0.9, color: Colors.text },
  name: { marginTop: 4, fontFamily: Fonts.medium, fontSize: 18, lineHeight: 25, color: Colors.sign },
  about: { marginTop: 8 },
  options: { gap: 10, marginTop: 20, marginBottom: 10 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 66, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16, borderWidth: 2, borderColor: 'transparent', backgroundColor: Colors.panel },
  on: { borderColor: Colors.sign },
  optionName: { fontFamily: Fonts.medium, fontSize: 17, lineHeight: 23, color: Colors.text },
  small: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  price: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, color: Colors.text },
  many: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  total: { fontFamily: Fonts.display, fontSize: 27, lineHeight: 33, letterSpacing: -0.7, color: Colors.text },
  button: { flex: 1 },
});
