// The colouring book, step three: how an order will work. Ordering is not open yet: nothing is
// paid, nothing is sent, and what you type stays on this device only while the screen is open.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { RoundButton, SignButton } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { Gone } from '@/components/gone';
import { Colors, Fonts, NoRing, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { bookName, colouring, colouringPages, titleNow, useColouringPhotos, useLook } from '@/lib/colouring';

const STEPS = ['How many', 'Where to', 'Check and pay'];
type Field = 'name' | 'street' | 'town' | 'code' | 'country';
const FIELDS: { key: Field; label: string; auto: 'name' | 'street-address' | 'postal-code' | 'country' | 'off' }[] = [
  { key: 'name', label: 'Full name', auto: 'name' },
  { key: 'street', label: 'Street and number', auto: 'street-address' },
  { key: 'town', label: 'Town or city', auto: 'off' },
  { key: 'code', label: 'Postal code', auto: 'postal-code' },
  { key: 'country', label: 'Country', auto: 'country' },
];

export default function OrderBookScreen() {
  const { insets, gutter } = useLayout();
  const { title } = colouring.use();
  const { chosen } = useColouringPhotos();
  const look = useLook();
  const [step, setStep] = useState(0);
  const [copies, setCopies] = useState(1);
  const [to, setTo] = useState<Record<Field, string>>({ name: '', street: '', town: '', code: '', country: '' });
  const [missing, setMissing] = useState(false);
  if (!chosen.length) return <Gone text="There are no photos in your book yet." label="Choose photos" to="/colouring-book" />;

  const pages = colouringPages(chosen, title, look).length;
  const back = () => (step ? setStep(step - 1) : router.canGoBack() ? router.back() : router.replace('/colouring-pages'));
  const next = () => {
    const open = step === 1 && FIELDS.some(({ key }) => !to[key].trim());
    setMissing(open);
    if (!open) setStep(step + 1);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
      <Dusk />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.inside, { paddingTop: insets.top + Spacing.md, paddingBottom: insets.bottom + Spacing.xl, paddingHorizontal: gutter }]}>
        <View style={styles.top}>
          <RoundButton icon="chevron-back" label="Back" onPress={back} />
          <Text accessibilityRole="header" style={styles.title}>
            Order your book
          </Text>
        </View>
        <View style={styles.notice}>
          <Ionicons name="information-circle" size={26} color={Colors.sign} />
          <Text style={styles.noticeText}>Ordering isn’t open yet. You can try the steps, but nothing is paid and no book is sent.</Text>
        </View>
        <View style={styles.steps}>
          {STEPS.map((name, i) => (
            <View key={name} style={styles.step}>
              <View style={[styles.bar, i <= step && styles.barOn]} />
              <Text style={[styles.stepText, i === step && styles.stepOn]}>{name}</Text>
            </View>
          ))}
        </View>

        {step === 0 ? (
          <>
            <Text style={styles.heading}>How many books?</Text>
            <View style={styles.count}>
              <RoundButton icon="remove" label="One less" onPress={() => setCopies(Math.max(1, copies - 1))} />
              <Text accessibilityLabel={`${copies} ${copies === 1 ? 'book' : 'books'}`} style={styles.number}>
                {copies}
              </Text>
              <RoundButton icon="add" label="One more" onPress={() => setCopies(Math.min(50, copies + 1))} />
            </View>
            <Text style={styles.text}>
              {bookName(look)} for {look.level}. {pages} pages, 21 cm square.
            </Text>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Text style={styles.heading}>Where should it go?</Text>
            {FIELDS.map(({ key, label, auto }) => (
              <View key={key}>
                <Text style={styles.label}>{label}</Text>
                <TextInput
                  accessibilityLabel={label}
                  autoComplete={auto}
                  value={to[key]}
                  maxLength={80}
                  onChangeText={(text) => setTo({ ...to, [key]: text })}
                  style={[styles.input, NoRing, missing && !to[key].trim() && styles.open]}
                />
              </View>
            ))}
            {missing ? <Text style={styles.wrong}>Fill in the boxes with a yellow edge.</Text> : null}
            <Text style={styles.text}>This stays on this screen. It isn’t saved or sent to anyone.</Text>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Text style={styles.heading}>Is this right?</Text>
            <View style={styles.sum}>
              <Row name="Book" value={titleNow(title)} />
              <Row name="Kind" value={`${bookName(look)}, for ${look.level}`} />
              <Row name="Copies" value={String(copies)} />
              <Row name="Pages" value={String(pages)} />
              <Row name="Send to" value={FIELDS.map(({ key }) => to[key].trim()).join('\n')} />
              <Row name="Price" value="Shown here once ordering opens" />
            </View>
            <SignButton wide disabled icon="lock-closed-outline" label="Payment isn’t open yet" onPress={() => {}} />
            <Text style={styles.text}>You don’t have to wait: save the book as a PDF and print it at home or at any print shop.</Text>
            <SignButton wide quiet label="Back to my book" onPress={() => router.dismissTo('/colouring-pages')} />
          </>
        ) : (
          <SignButton wide label="Next" onPress={next} />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const Row = ({ name, value }: { name: string; value: string }) => (
  <View style={styles.row}>
    <Text style={styles.rowName}>{name}</Text>
    <Text style={styles.rowValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ground },
  inside: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: Spacing.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { flex: 1, fontFamily: Fonts.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.8, color: Colors.text },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, backgroundColor: 'rgba(255,196,74,0.14)' },
  noticeText: { flex: 1, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
  steps: { flexDirection: 'row', gap: 8 },
  step: { flex: 1, gap: 6 },
  bar: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.18)' },
  barOn: { backgroundColor: Colors.sign },
  stepText: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 18, color: Colors.textSoft },
  stepOn: { color: Colors.text },
  heading: { marginTop: Spacing.sm, fontFamily: Fonts.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.5, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
  count: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28, paddingVertical: 12 },
  number: { minWidth: 80, textAlign: 'center', fontFamily: Fonts.display, fontSize: 60, lineHeight: 70, color: Colors.text, fontVariant: ['tabular-nums'] },
  label: { marginBottom: 6, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 21, color: Colors.text },
  input: { height: 54, borderRadius: 16, borderWidth: 2, borderColor: 'transparent', paddingHorizontal: 16, fontFamily: Fonts.medium, fontSize: 18, color: Colors.text, backgroundColor: 'rgba(255,255,255,0.09)' },
  open: { borderColor: Colors.sign },
  wrong: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.sign },
  sum: { paddingHorizontal: 18, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.08)' },
  row: { flexDirection: 'row', gap: 14, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  rowName: { width: 76, fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
  rowValue: { flex: 1, fontFamily: Fonts.bold, fontSize: 16, lineHeight: 23, color: Colors.text },
});
