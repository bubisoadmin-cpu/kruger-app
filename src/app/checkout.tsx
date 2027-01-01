// The last steps of an order: where it goes, and a last look. It stops there. Nothing is paid and
// nothing is sent to a printer, because neither a printer nor a way to pay has been chosen. What you
// type stays on this screen only.
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Chip, SideBySide, SignButton } from '@/components/buttons';
import { Box, Page, Words } from '@/components/page';
import { Sum, TestNote } from '@/components/shop';
import { Colors, Fonts } from '@/constants/theme';
import { basket, optionOf, priceOf, PRODUCTS, totalOf } from '@/lib/basket';
import { rand } from '@/lib/rand';

type Field = 'name' | 'phone' | 'street' | 'town' | 'code' | 'country';
const FIELDS: { key: Field; label: string; auto: 'name' | 'tel' | 'street-address' | 'postal-code' | 'country' | 'off'; abroad?: boolean }[] = [
  { key: 'name', label: 'Full name', auto: 'name' },
  { key: 'phone', label: 'Phone number, for the driver', auto: 'tel' },
  { key: 'street', label: 'Street and number', auto: 'street-address' },
  { key: 'town', label: 'Town or city', auto: 'off' },
  { key: 'code', label: 'Postal code', auto: 'postal-code' },
  { key: 'country', label: 'Country', auto: 'country', abroad: true },
];

export default function CheckoutScreen() {
  const items = basket.use();
  const [step, setStep] = useState<'where' | 'check'>('where');
  const [home, setHome] = useState(true); // in South Africa
  const [to, setTo] = useState<Record<Field, string>>({ name: '', phone: '', street: '', town: '', code: '', country: '' });
  const [missing, setMissing] = useState(false);
  const sum = totalOf(items, home);
  const fields = FIELDS.filter((field) => !field.abroad || !home);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/basket'));
  if (!items.length)
    return (
      <Page title="Checkout" home="/shop">
        <Words>Your basket is empty.</Words>
      </Page>
    );
  const next = () => {
    const open = fields.some(({ key }) => !to[key].trim());
    setMissing(open);
    if (!open) setStep('check');
  };

  if (step === 'where')
    return (
      <Page
        title="Where should it go?"
        home="/basket"
        onBack={leave}
        foot={
          <SideBySide>
            <SignButton label="Next" onPress={next} />
          </SideBySide>
        }>
        <View style={styles.choice}>
          <SideBySide>
            <Chip label="South Africa" on={home} onPress={() => setHome(true)} />
            <Chip label="Another country" on={!home} onPress={() => setHome(false)} />
          </SideBySide>
        </View>
        {home ? null : (
          <View style={styles.choice}>
            <Words>We don’t know yet what sending it abroad will cost. You can have it sent to where you’re staying instead.</Words>
          </View>
        )}
        {fields.map(({ key, label, auto }) => (
          <Box key={key} label={label} autoComplete={auto} keyboardType={key === 'phone' ? 'phone-pad' : 'default'} value={to[key]} maxLength={80} wrong={missing && !to[key].trim()} onChangeText={(text) => setTo({ ...to, [key]: text })} />
        ))}
        {missing ? <Text style={styles.wrong}>Fill in the boxes with a red edge.</Text> : null}
        <View style={styles.choice}>
          <Words>This stays on this screen. It isn’t saved or sent to anyone.</Words>
        </View>
      </Page>
    );

  return (
    <Page
      title="Is this right?"
      home="/basket"
      onBack={() => setStep('where')}
      foot={
        <SideBySide>
          <SignButton disabled icon="lock-closed-outline" label="Paying isn’t open yet" onPress={() => {}} />
        </SideBySide>
      }>
      <View style={styles.block}>
        {items.map((item) => (
          <Sum key={item.id} name={`${item.count} × ${PRODUCTS[item.product].name.toLowerCase()}, ${optionOf(item.product, item.option).name.toLowerCase()}`} value={rand(priceOf(item) * item.count)} />
        ))}
        <Sum name="Delivery" value={sum.delivery === undefined ? 'Not known yet' : sum.delivery ? rand(sum.delivery) : 'Free'} />
        <Sum name={sum.delivery === undefined ? 'Total without delivery' : 'Total'} value={rand(sum.total)} big />
      </View>
      <Text accessibilityRole="header" style={styles.heading}>
        It goes to
      </Text>
      <Text style={styles.address}>{[...fields.map(({ key }) => to[key].trim()), home ? 'South Africa' : ''].filter(Boolean).join('\n')}</Text>
      <TestNote text="This is as far as it goes for now. Nothing has been ordered, and nothing was paid. Your basket stays as it is." />
      <View style={styles.choice}>
        <Words>Want a book sooner? Open it in the app, save it as a PDF, and print it at home or at a print shop.</Words>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  choice: { marginTop: 16 },
  wrong: { marginTop: 12, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.wrong },
  block: { marginTop: 18, gap: 9 },
  heading: { marginTop: 28, marginBottom: 6, fontFamily: Fonts.bold, fontSize: 20, lineHeight: 26, color: Colors.text },
  address: { fontFamily: Fonts.body, fontSize: 17, lineHeight: 25, color: Colors.text },
});
