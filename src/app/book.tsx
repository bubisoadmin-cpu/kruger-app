// Your trip book: turn its pages, shuffle them, change what is in it, and save it as a PDF.
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { LookChoice } from '@/components/book/look-choice';
import { Reader } from '@/components/book/reader';
import { RoundButton, SideBySide, SignButton } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { tell } from '@/components/message';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useBookLetters } from '@/hooks/use-book-letters';
import { useLayout } from '@/hooks/use-layout';
import { makePages } from '@/lib/book/make';
import { saveBook } from '@/lib/book/save';
import { shuffle, useBook, useBookContent } from '@/lib/books';
import { buzz } from '@/lib/buzz';
import { useFar } from '@/lib/units';

const back = () => (router.canGoBack() ? router.back() : router.replace('/memories'));

export default function BookScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { width, height, insets, gutter } = useLayout();
  const book = useBook(id);
  const { content, ready } = useBookContent(book);
  const look = book?.look;
  const letters = useBookLetters();
  const far = useFar();
  const [progress, setProgress] = useState<string>();
  const pages = useMemo(() => (content && ready ? makePages(content, far, look) : []), [content, ready, far, look]);
  const size = Math.floor(Math.max(250, Math.min(width - gutter * 2, 640, height - insets.top - insets.bottom - 390)));

  async function save() {
    if (!content) return;
    try {
      setProgress('Getting ready');
      await saveBook(pages, content.title, (done) => setProgress(`Page ${done} of ${pages.length}`));
    } catch (error) {
      if ((error as Error).name === 'SecurityError') tell('Claude won’t let the preview do this', 'It can show photos from an earlier visit, but not put them in a file. Take them out of the book, add them again and save it straight away. The real app won’t have this problem.');
      else tell('The PDF couldn’t be made', 'With a very big book, the phone can run out of memory. Close other apps and try again.');
    }
    setProgress(undefined);
  }

  return (
    <View style={styles.screen}>
      <Dusk />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.inside, { paddingTop: insets.top + Spacing.md, paddingBottom: insets.bottom + Spacing.lg, paddingHorizontal: gutter }]}>
        <View style={styles.top}>
          <RoundButton icon="chevron-back" label="Back" onPress={back} />
          <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
            {content?.title ?? 'Trip book'}
          </Text>
        </View>
        {!book ? (
          <>
            <Text style={styles.text}>That book isn’t on this device.</Text>
            <SignButton label="See your trips and books" onPress={() => router.replace('/memories')} />
          </>
        ) : !ready || !letters ? (
          <View style={{ height: size, justifyContent: 'center' }}>
            <ActivityIndicator size="large" color={Colors.sign} />
          </View>
        ) : (
          <>
            <Reader key={`${book.seed} ${look}`} pages={pages} size={size} />
            <LookChoice book={book} />
            <View style={styles.buttons}><SideBySide>
              <SignButton
                quiet
                icon="shuffle"
                label="Shuffle"
                disabled={Boolean(progress)}
                onPress={() => {
                  buzz();
                  shuffle(book.id);
                }}
              />
              <SignButton quiet icon="images-outline" label="Change" disabled={Boolean(progress)} onPress={() => router.push({ pathname: '/make-book', params: { id: book.id } })} />
            </SideBySide></View>
            <View style={styles.save}>
              <SignButton wide icon="download-outline" label={progress ?? 'Save as PDF'} disabled={Boolean(progress)} onPress={save} />
              <Text style={styles.small}>Send it to family, or have a print shop make it: 21 cm square.</Text>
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
  text: { fontFamily: Fonts.body, fontSize: 17, lineHeight: 24, color: Colors.textSoft },
  buttons: { width: '100%', maxWidth: 420, marginTop: 6 },
  save: { width: '100%', maxWidth: 420, gap: 8 },
  small: { fontFamily: Fonts.body, fontSize: 14, lineHeight: 19, textAlign: 'center', color: Colors.textSoft },
});
