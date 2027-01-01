// A book of crosswords: leaf through it, print it yourself, or have it made.
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Reader } from '@/components/book/reader';
import { Chip, SideBySide, SignButton } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { tell } from '@/components/message';
import { TopBar, useTop } from '@/components/top-bar';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useBookLetters } from '@/hooks/use-book-letters';
import { useCrosswordBook } from '@/hooks/use-crossword-book';
import { useLayout } from '@/hooks/use-layout';
import { saveBook } from '@/lib/book/save';
import { crosswordLevel, LEVELS } from '@/lib/crossword';
import { PUZZLES } from '@/lib/crossword-book';

export default function CrosswordBookScreen() {
  const { width, height, insets, gutter } = useLayout();
  const top = useTop();
  const level = crosswordLevel.use();
  const { pages, own } = useCrosswordBook(level);
  const letters = useBookLetters();
  const [progress, setProgress] = useState<string>();
  const size = Math.floor(Math.max(250, Math.min(width - gutter * 2, 640, height - insets.top - insets.bottom - 380)));

  async function save() {
    try {
      setProgress('Getting ready');
      await saveBook(pages, 'Safari crosswords', (done) => setProgress(`Page ${done} of ${pages.length}`));
    } catch {
      tell('The PDF couldn’t be made', 'Close other apps and try again.');
    }
    setProgress(undefined);
  }
  return (
    <View style={styles.screen}>
      <Dusk />
      <TopBar title="Crossword book" most={640} shade="#33242A" home="/activities" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.inside, { paddingTop: top, paddingBottom: insets.bottom + Spacing.lg, paddingHorizontal: gutter }]}>
        {letters && pages.length ? (
          <Reader key={level} pages={pages} size={size} />
        ) : (
          <View style={{ height: size + 60, justifyContent: 'center' }}>
            <ActivityIndicator size="large" color={Colors.sign} />
          </View>
        )}
        <View style={styles.buttons}>
          <SideBySide>
            {LEVELS.map((one) => (
              <Chip key={one.level} label={`${one.name}\n${one.text}`} on={one.level === level} onPress={() => crosswordLevel.set(one.level)} />
            ))}
          </SideBySide>
          <Text style={styles.small}>{own ? `${own === PUZZLES ? 'All' : own} of the ${PUZZLES} ${own === 1 ? 'is' : 'are'} from days you had. See more, and more of them will be.` : `${PUZZLES} crosswords about Kruger’s animals. Add sightings, and your own days go in first.`}</Text>
          <SideBySide>
            <SignButton quiet icon="download-outline" label={progress ?? 'Save as PDF'} disabled={Boolean(progress) || !pages.length} onPress={save} />
            <SignButton icon="basket-outline" label="Buy it printed" disabled={Boolean(progress) || !pages.length} onPress={() => router.push({ pathname: '/print', params: { product: 'crossword', title: 'Safari crosswords', pages: String(pages.length) } })} />
          </SideBySide>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ground },
  inside: { flexGrow: 1, alignItems: 'center', gap: Spacing.md },
  buttons: { width: '100%', maxWidth: 420, gap: 12 },
  small: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, textAlign: 'center', color: Colors.textSoft },
});
