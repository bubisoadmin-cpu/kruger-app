// What you chose to have printed, and what it costs together.
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import { SideBySide, SignButton } from '@/components/buttons';
import { Page, Words } from '@/components/page';
import { Count, ProductPicture, Sum, TestNote } from '@/components/shop';
import { toast } from '@/components/toast';
import { PRICES } from '@/constants/prices';
import { Colors, Fonts } from '@/constants/theme';
import { basket, dropItem, optionOf, priceOf, PRODUCTS, setCount, totalOf, type Item } from '@/lib/basket';
import { rand } from '@/lib/rand';

export default function BasketScreen() {
  const items = basket.use();
  const sum = totalOf(items);
  if (!items.length)
    return (
      <Page title="Your basket" home="/shop">
        <View style={styles.empty}>
          <Words>It’s empty. Choose a puzzle or a book to have printed.</Words>
          <SideBySide>
            <SignButton label="See what we print" onPress={() => router.replace('/shop')} />
          </SideBySide>
        </View>
      </Page>
    );
  return (
    <Page
      title="Your basket"
      home="/shop"
      foot={
        <SideBySide>
          <SignButton quiet label="Add more" onPress={() => router.dismissTo('/shop')} />
          <SignButton label="Checkout" onPress={() => router.push('/checkout')} />
        </SideBySide>
      }>
      <View style={styles.list}>
        {items.map((item) => (
          <Line key={item.id} item={item} />
        ))}
      </View>
      <View style={styles.sums}>
        <Sum name="Together" value={rand(sum.things)} />
        <Sum name="Delivery in South Africa" value={sum.delivery ? rand(sum.delivery) : 'Free'} />
        <Sum name="Total" value={rand(sum.total)} big />
      </View>
      {sum.toFree > 0 && PRICES.freeDeliveryFrom ? <Words>{`Delivery is free from ${rand(PRICES.freeDeliveryFrom)}. You’re ${rand(sum.toFree)} away.`}</Words> : null}
      <TestNote />
    </Page>
  );
}

function Line({ item }: { item: Item }) {
  const option = optionOf(item.product, item.option);
  const name = PRODUCTS[item.product].name;
  const remove = () => toast(`${PRODUCTS[item.product].short} taken out`, { undo: dropItem(item.id) });
  return (
    <View style={styles.line}>
      <ProductPicture product={item.product} picture={item.picture} style={styles.picture} />
      <View style={styles.words}>
        <View style={styles.top}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.price}>{rand(priceOf(item) * item.count)}</Text>
        </View>
        <Text style={styles.text}>{[item.title === name ? '' : item.title, item.title === name ? option.name : option.name.toLowerCase(), item.pages ? `${item.pages} pages` : '', item.level ? `for ${item.level}` : ''].filter(Boolean).join(', ')}</Text>
        <View style={styles.under}>
          <Count small count={item.count} name={PRODUCTS[item.product].short.toLowerCase()} onChange={(count) => setCount(item.id, count)} />
          <Pressable accessibilityRole="button" accessibilityLabel={`Take out the ${name.toLowerCase()}`} onPress={remove} style={({ pressed }) => [styles.out, pressed && { opacity: 0.6 }]}>
            <Ionicons name="trash-outline" size={22} color={Colors.textSoft} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { marginTop: 16, gap: 20 },
  list: { marginTop: 8 },
  line: { flexDirection: 'row', gap: 15, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  picture: { width: 88, height: 88, borderRadius: 14 },
  words: { flex: 1 },
  top: { flexDirection: 'row', gap: 12 },
  name: { flex: 1, fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, color: Colors.text },
  price: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  under: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  out: { width: 46, height: 46, alignItems: 'flex-end', justifyContent: 'center' },
  sums: { marginTop: 18, marginBottom: 12, gap: 8 },
});
