// The colouring book, step two: leaf through it, then print it yourself or order it.
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Reader } from '@/components/book/reader';
import { RoundButton, SignButton } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { Gone } from '@/components/gone';
import { tell } from '@/components/message';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useBookLetters } from '@/hooks/use-book-letters';
import { useLayout } from '@/hooks/use-layout';
import { readyInk } from '@/lib/book/pictures';
import { saveBook } from '@/lib/book/save';
import type { Page } from '@/lib/book/draw';
import { colouring, colouringPages, titleNow, useColouringPhotos } from '@/lib/colouring';

export default function ColouringPagesScreen() {
  const { width, height, insets, gutter } = useLayout();
  const { title } = colouring.use();
  const { chosen } = useColouringPhotos();
  const letters = useBookLetters();
  const pages = useMemo(() => colouringPages(chosen, title), [chosen, title]);
  const [drawn, setDrawn] = useState<Page[]>();
  const [step, setStep] = useState('Drawing your animals');
  const [failed, setFailed] = useState(0);
  const [progress, setProgress] = useState<string>();
  const size = Math.floor(Math.max(250, Math.min(width - gutter * 2, 640, height - insets.top - insets.bottom - 330)));

  useEffect(() => {
    let gone = false;
    readyInk(pages, (done, of) => !gone && setStep(`Drawing animal ${done} of ${of}`), () => gone).then((bad) => {
      if (gone) return;
      setFailed(bad.length);
      setDrawn(pages);
    });
    return () => {
      gone = true;
    };
  }, [pages]);

  if (!pages.length) return <Gone text="There are no photos in your colouring book yet." label="Choose photos" to="/colouring-book" />;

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
        {drawn !== pages || !letters ? (
          <View style={[styles.wait, { height: size }]}>
            <ActivityIndicator size="large" color={Colors.sign} />
            <Text style={styles.text}>{step}</Text>
          </View>
        ) : (
          <>
            <Reader pages={pages} size={size} />
            {failed ? <Text style={[styles.small, { color: Colors.sign }]}>{failed === 1 ? 'One photo' : `${failed} photos`} couldn’t be drawn. Go back, leave {failed === 1 ? 'it' : 'them'} out or add {failed === 1 ? 'it' : 'them'} again.</Text> : null}
            <View style={styles.buttons}>
              <SignButton wide icon="gift-outline" label="Have it printed and sent" disabled={Boolean(progress)} onPress={() => router.push('/order-book')} />
              <Text style={[styles.small, { alignSelf: 'center', color: Colors.textSoft }]}>Ordering isn’t open yet, but you can try the steps.</Text>
              <SignButton wide quiet icon="download-outline" label={progress ?? 'Save to print at home'} disabled={Boolean(progress)} onPress={save} />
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
