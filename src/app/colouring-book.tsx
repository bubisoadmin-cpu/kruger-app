// The colouring book, step one: which of your animal photos go in it.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { BookChoice } from '@/components/book/book-choice';
import { PageView } from '@/components/book/page-view';
import { SignButton, SmallButton } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { tell } from '@/components/message';
import { OwnPhoto } from '@/components/photo';
import { TopBar, useTop } from '@/components/top-bar';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, NoRing, Spacing } from '@/constants/theme';
import { useBookLetters } from '@/hooks/use-book-letters';
import { useLayout } from '@/hooks/use-layout';
import { buzz } from '@/lib/buzz';
import { addToColouring, animalPage, colouring, dropAdded, switchPhoto, useColouringPhotos, useLook } from '@/lib/colouring';
import { chooseManyPhotos } from '@/lib/take-photo';

export default function ColouringBookScreen() {
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  // From the shop you come for one of the two kinds.
  useEffect(() => {
    if (kind === 'colour' || kind === 'numbers') colouring.set((old) => ({ ...old, kind }));
  }, [kind]);
  const { width, insets, gutter } = useLayout();
  const top = useTop();
  const { title } = colouring.use();
  const { all, chosen } = useColouringPhotos();
  const letters = useBookLetters();
  const [progress, setProgress] = useState<string>();
  const look = useLook();
  const example = useMemo(() => animalPage({ species: 'zebra' }, look, 'example'), [look]);
  const column = Math.min(width, 680) - gutter * 2;
  const across = column > 560 ? 4 : column > 300 ? 3 : 2;
  const tile = Math.floor((column - 10 * (across - 1)) / across);

  async function add() {
    try {
      const photos = await chooseManyPhotos();
      if (!photos.length) return;
      const failed = await addToColouring(photos, (done) => setProgress(`Adding ${done} of ${photos.length}`));
      if (failed) tell(`${failed} of ${photos.length} photos couldn’t be added`, 'The others are in your book. Try those ones again.');
    } catch {
      tell('Your photos couldn’t be opened', 'Allow the app to see your photos in your phone’s Settings, then try again.');
    }
    setProgress(undefined);
  }

  return (
    <View style={styles.screen}>
      <Dusk />
      <TopBar title={look.kind === 'numbers' ? 'Paint by number' : 'Colouring book'} most={680} shade="#33242A" home="/activities" />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[styles.inside, { paddingTop: top, paddingBottom: insets.bottom + 140, paddingHorizontal: gutter }]}>
        <Text style={styles.text}>Every animal you photographed becomes a page. Print it at home, or have it made for you.</Text>
        <BookChoice />

        {all.length ? (
          <>
            <TextInput
              accessibilityLabel="Name of the book"
              value={title}
              onChangeText={(text) => colouring.set((old) => ({ ...old, title: text }))}
              placeholder="My Kruger animals  (tap to rename)"
              placeholderTextColor={Colors.textSoft}
              maxLength={40}
              style={[styles.input, NoRing]}
            />
            <Text accessibilityRole="header" style={styles.heading}>
              Your photos
            </Text>
            <Text style={styles.text}>Tap a photo to leave it out. Clear, close photos make the best pages.</Text>
            <View style={styles.grid}>
              {all.map((photo) => {
                const on = chosen.includes(photo);
                const name = getSpecies(photo.species)?.name;
                return (
                  <View key={photo.name} style={{ width: tile }}>
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      accessibilityLabel={name ?? 'Photo you added'}
                      onPress={() => {
                        buzz();
                        switchPhoto(photo.name);
                      }}>
                      <OwnPhoto name={photo.name} style={[styles.photo, { width: tile, height: tile }, on ? styles.photoOn : styles.photoOff]} />
                      <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={30} color={on ? Colors.sign : Colors.text} style={styles.tick} />
                    </Pressable>
                    {photo.own ? (
                      <View style={styles.remove}>
                        <SmallButton label="Remove" onPress={() => dropAdded(photo.name)} />
                      </View>
                    ) : (
                      <Text numberOfLines={1} style={styles.name}>
                        {name}
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>
          </>
        ) : (
          <View style={styles.example}>
            {letters ? (
              <View style={styles.page}>
                <PageView page={example} size={Math.min(column, 380)} />
              </View>
            ) : (
              <View style={{ height: Math.min(column, 380) }} />
            )}
            <Text style={[styles.text, { textAlign: 'center' }]}>A page looks like this. Take photos of the animals you see, and they turn up here by themselves.</Text>
          </View>
        )}
        <View style={styles.add}>
          <SignButton quiet={Boolean(all.length)} wide icon="images-outline" label={progress ?? 'Add photos from this device'} disabled={Boolean(progress)} onPress={add} />
        </View>
      </ScrollView>
      {all.length ? (
        <View style={[styles.go, { paddingBottom: insets.bottom + 14, paddingHorizontal: gutter }]}>
          <View style={styles.goInside}>
            <Text style={styles.sum}>{chosen.length ? `${chosen.length} ${chosen.length === 1 ? 'animal' : 'animals'} in this book` : 'Choose at least one photo'}</Text>
            <SignButton wide icon="color-palette-outline" label="Make my book" disabled={!chosen.length || Boolean(progress)} onPress={() => router.push('/colouring-pages')} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ground },
  inside: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: Spacing.md },
  title: { flex: 1, fontFamily: Fonts.display, fontSize: 30, lineHeight: 36, letterSpacing: -0.9, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
  input: { marginTop: Spacing.md, borderRadius: 16, paddingHorizontal: 16, height: 54, fontFamily: Fonts.medium, fontSize: 18, color: Colors.text, backgroundColor: 'rgba(255,255,255,0.09)' },
  heading: { marginTop: Spacing.xl, fontFamily: Fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4, color: Colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  photo: { borderRadius: 18, borderWidth: 3 },
  photoOn: { borderColor: Colors.sign },
  photoOff: { borderColor: 'transparent', opacity: 0.45 },
  tick: { position: 'absolute', right: 8, top: 8, width: 30, height: 30, borderRadius: 15, overflow: 'hidden', backgroundColor: 'rgba(28,18,22,0.75)' },
  name: { marginTop: 5, fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, textAlign: 'center', color: Colors.text },
  remove: { marginTop: 6 },
  example: { marginTop: Spacing.lg, alignItems: 'center', gap: Spacing.md },
  page: { borderRadius: 6, overflow: 'hidden', backgroundColor: '#FFFFFF' },
  add: { marginTop: Spacing.lg },
  go: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 12, alignItems: 'center', backgroundColor: 'rgba(36,26,31,0.95)' },
  goInside: { width: '100%', maxWidth: 480, gap: 8 },
  sum: { fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, textAlign: 'center', color: Colors.textSoft },
});
