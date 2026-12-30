// The two looks of a trip book, side by side, each with its own cover.
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PageView } from '@/components/book/page-view';
import { Colors, Fonts } from '@/constants/theme';
import type { BookContent } from '@/lib/book/content';
import { LOOKS, makePages } from '@/lib/book/make';
import { changeBook, type Book } from '@/lib/books';
import { buzz } from '@/lib/buzz';

export function LookChoice({ book, content, covers }: { book: Book; content?: BookContent; covers?: boolean }) {
  const shown = useMemo(() => (covers && content ? LOOKS.map(({ look }) => makePages(content, String, look)[0]) : undefined), [covers, content]);
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {LOOKS.map(({ look, name, text }, i) => {
        const on = (book.look ?? 'bright') === look;
        return (
          <Pressable
            key={look}
            accessibilityRole="radio"
            accessibilityLabel={`${name}. ${text}`}
            accessibilityState={{ checked: on }}
            onPress={() => {
              buzz();
              changeBook(book.id, { look });
            }}
            style={({ pressed }) => [styles.one, on && styles.on, pressed && { opacity: 0.8 }]}>
            {shown ? (
              <View style={styles.cover}>
                <PageView page={shown[i]} size={132} />
              </View>
            ) : null}
            <Text style={[styles.name, on && styles.dark]}>{name}</Text>
            {shown ? <Text style={[styles.text, on && styles.dark]}>{text}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { width: '100%', maxWidth: 420, alignSelf: 'center', flexDirection: 'row', gap: 10 },
  one: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', gap: 2, padding: 9, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.09)' },
  on: { backgroundColor: Colors.sign },
  cover: { width: 132, height: 132, marginTop: 3, marginBottom: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: '#EADBC0' },
  name: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 23, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 14, lineHeight: 18, textAlign: 'center', color: Colors.textSoft },
  dark: { color: Colors.ink },
});
