// The colouring book, step two: leaf through it, then print it yourself or order it.
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Reader } from '@/components/book/reader';
import { RoundButton, SideBySide, SignButton } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { Gone } from '@/components/gone';
import { tell } from '@/components/message';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useBookLetters } from '@/hooks/use-book-letters';
import { useLayout } from '@/hooks/use-layout';
import { saveBook } from '@/lib/book/save';
import { colouring, bookName, colouringPages, titleNow, useColouringPhotos, useLook } from '@/lib/colouring';

export default function ColouringPagesScreen() {
  const { width, height, insets, gutter } = useLayout();
  const { title } = colouring.use();
  const { chosen } = useColouringPhotos();
  const letters = useBookLetters();
  const look = useLook();
  const pages = useMemo(() => colouringPages(chosen, title, look), [chosen, title, look]);
  const [progress, setProgress] = useState<string>();
  const size = Math.floor(Math.max(250, Math.min(width - gutter * 2, 640, height - insets.top - insets.bottom - 330)));

  if (!pages.length) return <Gone text="There are no photos in your book yet." label="Choose photos" to="/colouring-book" />;

  async function save() {
    try {
      setProgress('Getting ready');
      await saveBook(pages, titleNow(title), (done) => setProgress(`Page ${done} of ${pages.length}`));
    } catch {
      tell('The PDF couldn’t be made', 'Add the photos again and save straight away. With a very big book, close other apps first.');
    }
    setProgress(undefined);
  }

  return (
    <View style={styles.screen}>
      <Dusk />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.inside, { paddingTop: insets.top + Spacing.md, paddingBottom: insets.bottom + Spacing.lg, paddingHorizontal: gutter }]}>
        <View style={styles.top}>
          <RoundButton icon="chevron-back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/colouring-book'))} />
          <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
            {titleNow(title)}
          </Text>
        </View>
        {!letters ? (
          <View style={[styles.wait, { height: size }]}>
            <ActivityIndicator size="large" color={Colors.sign} />
            <Text style={styles.text}>Drawing your animals</Text>
          </View>
        ) : (
          <>
            <Reader pages={pages} size={size} />
            <View style={styles.buttons}>
              <Text style={[styles.small, { alignSelf: 'center', color: Colors.textSoft }]}>
                {`${bookName(look)} for ${look.level}. Ordering isn’t open yet, but you can try the steps.`}
              </Text>
              <SideBySide>
                <SignButton quiet icon="download-outline" label={progress ?? 'Save as PDF'} disabled={Boolean(progress)} onPress={save} />
                <SignButton icon="gift-outline" label="Order a print" disabled={Boolean(progress)} onPress={() => router.push('/order-book')} />
              </SideBySide>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ground },
  inside: { flexGrow: 1, alignItems: 'center', gap: Spacing.md },
  top: { width: '100%', maxWidth: 640, flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { flex: 1, fontFamily: Fonts.display, fontSize: 26, lineHeight: 34, letterSpacing: -0.7, color: Colors.text },
  wait: { justifyContent: 'center', alignItems: 'center', gap: Spacing.md },
  text: { fontFamily: Fonts.medium, fontSize: 17, lineHeight: 24, color: Colors.text },
  buttons: { width: '100%', maxWidth: 420, gap: 10, marginTop: 6 },
  small: { maxWidth: 420, fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, textAlign: 'center' },
});
