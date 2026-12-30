// The colouring book, step two: leaf through it, then print it yourself or order it.
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Reader } from '@/components/book/reader';
import { RoundButton, SideBySide, SignButton } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { Gone } from '@/components/gone';
import { tell } from '@/components/message';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useBookLetters } from '@/hooks/use-book-letters';
import { useLayout } from '@/hooks/use-layout';
import { coloursOf, drawPages, inksOn } from '@/lib/book/pictures';
import { saveBook } from '@/lib/book/save';
import type { Item, Page } from '@/lib/book/draw';
import { colouring, bookName, colouringPages, titleNow, useColouringPhotos, useLook, withPaints } from '@/lib/colouring';

const WAIT: Item = { kind: 'words', text: 'Drawing this page…', x: 300, y: 250, size: 34, font: 'hand', color: '#9A8C86', align: 'middle' };

export default function ColouringPagesScreen() {
  const { width, height, insets, gutter } = useLayout();
  const { title } = colouring.use();
  const { chosen } = useColouringPhotos();
  const letters = useBookLetters();
  const look = useLook();
  const plain = useMemo(() => colouringPages(chosen, title, look), [chosen, title, look]);
  const [work, setWork] = useState<{ plain: Page[]; drawn: Map<string, Page>; failed: number }>();
  const drawn = work?.plain === plain ? work.drawn : undefined;
  const failed = work?.plain === plain ? work.failed : 0;
  // A page to paint by number gets its paints as soon as it is drawn.
  const pages = useMemo(() => plain.map((page) => drawn?.get(page.key) ?? (inksOn(page).length ? { ...page, items: [...page.items, WAIT] } : page)), [plain, drawn]);
  const animals = plain.filter((page) => page.key !== 'cover' && inksOn(page).length);
  const left = animals.filter((page) => !drawn?.has(page.key)).length;
  const [progress, setProgress] = useState<string>();
  const size = Math.floor(Math.max(250, Math.min(width - gutter * 2, 640, height - insets.top - insets.bottom - 330)));

  useEffect(() => {
    let gone = false;
    drawPages(
      plain.filter((page) => inksOn(page).length),
      (page, worked) => {
        const [ink] = inksOn(page);
        const paints = page.key !== 'cover' && ink.look.kind === 'numbers' ? coloursOf(ink) : undefined;
        setWork((old) => {
          const now = old?.plain === plain ? old : { plain, drawn: new Map<string, Page>(), failed: 0 };
          return { plain, drawn: new Map(now.drawn).set(page.key, paints ? withPaints(page, paints) : page), failed: now.failed + (worked ? 0 : 1) };
        });
      },
      () => gone,
    );
    return () => {
      gone = true;
    };
  }, [plain]);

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
        {(inksOn(plain[0]).length && !drawn?.has('cover')) || !letters ? (
          <View style={[styles.wait, { height: size }]}>
            <ActivityIndicator size="large" color={Colors.sign} />
            <Text style={styles.text}>Drawing your animals</Text>
          </View>
        ) : (
          <>
            <Reader pages={pages} size={size} />
            {failed ? <Text style={[styles.small, { color: Colors.sign }]}>{failed === 1 ? 'One photo' : `${failed} photos`} couldn’t be drawn. Go back, leave {failed === 1 ? 'it' : 'them'} out or add {failed === 1 ? 'it' : 'them'} again.</Text> : null}
            <View style={styles.buttons}>
              <Text style={[styles.small, { alignSelf: 'center', color: Colors.textSoft }]}>
                {left ? `Drawing animal ${animals.length - left + 1} of ${animals.length}. You can turn the pages already.` : `${bookName(look)} for ${look.level}. Ordering isn’t open yet, but you can try the steps.`}
              </Text>
              <SideBySide>
                <SignButton quiet icon="download-outline" label={progress ?? 'Save as PDF'} disabled={Boolean(progress) || left > 0} onPress={save} />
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
