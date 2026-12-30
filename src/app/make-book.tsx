// What goes in a trip book: any of your trips, photos or albums from your phone, and your drives.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Albums, canOpenAlbums } from '@/components/book/albums';
import { LookChoice } from '@/components/book/look-choice';
import { Chip, RoundButton, SideBySide, SignButton, SmallButton } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { Gone } from '@/components/gone';
import { ask, tell } from '@/components/message';
import { OwnPhoto } from '@/components/photo';
import { toast } from '@/components/toast';
import { Colors, Fonts, NoRing, Spacing } from '@/constants/theme';
import { useBookLetters } from '@/hooks/use-book-letters';
import { useLayout } from '@/hooks/use-layout';
import { addToBook, changeBook, dropFromBook, removeBook, titleOf, useBook, useBookContent } from '@/lib/books';
import { buzz } from '@/lib/buzz';
import { keptDrives } from '@/lib/drive';
import { chooseManyPhotos, type Chosen } from '@/lib/take-photo';
import { rangeOf, rangeText, useTrips } from '@/lib/trips';
import { useFar } from '@/lib/units';

const some = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;

export default function MakeBookScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { insets, gutter } = useLayout();
  const book = useBook(id);
  const trips = useTrips();
  const drives = keptDrives.use();
  const { content, days, ready } = useBookContent(book);
  const letters = useBookLetters();
  const far = useFar();
  const [progress, setProgress] = useState<string>();
  const [albums, setAlbums] = useState(false);

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/memories'));
  if (!book) return <Gone text="That book isn’t on this device." label="See your trips and books" to="/memories" />;

  const photos = days.reduce((sum, day) => sum + day.photos.length, 0);
  const routes = days.flatMap((day) => day.routes);
  const seen = days.reduce((sum, day) => sum + day.sightings.length, 0);
  const empty = !days.length && !book.drives.length;

  function back() {
    leave();
    // Nothing chosen: don't leave an empty book lying around.
    if (empty && !progress) removeBook(id);
  }
  async function add(chosen: Chosen[]) {
    setAlbums(false);
    if (!chosen.length) return;
    setProgress(`Adding ${some(chosen.length, 'photo')}`);
    const { failed, added, twice } = await addToBook(id, chosen, (done, of) => setProgress(`Adding ${Math.min(done + 1, of)} of ${of}`));
    setProgress(undefined);
    if (failed) tell(`${failed} of ${some(chosen.length, 'photo')} couldn’t be added`, 'The others are in your book. Try those ones again.');
    else toast(added ? `${some(added, 'photo')} added${twice ? `. ${twice} already here` : ''}` : 'Those photos were already here');
  }
  async function choose() {
    let chosen;
    try {
      chosen = await chooseManyPhotos();
    } catch {
      return tell('Your photos couldn’t be opened', 'Allow the app to see your photos in your phone’s Settings, then try again.');
    }
    add(chosen);
  }
  const toggle = (list: string[], one: string) => {
    buzz();
    return list.includes(one) ? list.filter((other) => other !== one) : [...list, one];
  };

  return (
    <View style={styles.screen}>
      <Dusk />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[styles.inside, { paddingTop: insets.top + Spacing.md, paddingBottom: insets.bottom + 130, paddingHorizontal: gutter }]}>
        <View style={styles.top}>
          <RoundButton icon="chevron-back" label="Back" onPress={back} />
          <Text accessibilityRole="header" style={styles.title}>
            Your trip book
          </Text>
        </View>
        <TextInput
          accessibilityLabel="Name of the book"
          value={book.title}
          onChangeText={(title) => changeBook(id, { title })}
          placeholder={`${titleOf({ ...book, title: '' }, trips)}  (tap to name it)`}
          placeholderTextColor={Colors.textSoft}
          maxLength={60}
          style={[styles.input, NoRing]}
        />

        {letters && ready ? (
          <>
            <Text accessibilityRole="header" style={styles.heading}>
              The look
            </Text>
            <View style={{ marginTop: 12 }}>
              <LookChoice covers book={book} content={content} />
            </View>
          </>
        ) : null}

        {trips.length ? (
          <>
            <Text accessibilityRole="header" style={styles.heading}>
              Your trips
            </Text>
            <Text style={styles.text}>Tap as many as you like.</Text>
            <View style={styles.trips}>
              {trips.map((trip) => {
                const on = book.trips.includes(trip.id);
                const cover = trip.cover ?? trip.photos[0]?.name;
                const range = rangeOf(trip);
                return (
                  <Pressable
                    key={trip.id}
                    accessibilityRole="checkbox"
                    accessibilityLabel={trip.title}
                    accessibilityState={{ checked: on }}
                    onPress={() => changeBook(id, { trips: toggle(book.trips, trip.id) })}
                    style={({ pressed }) => [styles.trip, on && styles.tripOn, pressed && { opacity: 0.75 }]}>
                    {cover ? <OwnPhoto name={cover} style={styles.cover} /> : <View style={[styles.cover, styles.noCover]} />}
                    <View style={styles.words}>
                      <Text numberOfLines={1} style={styles.name}>
                        {trip.title}
                      </Text>
                      <Text numberOfLines={1} style={styles.text}>
                        {[range && rangeText(range.from, range.to), some(trip.photos.length, 'photo')].filter(Boolean).join(', ')}
                      </Text>
                    </View>
                    <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={30} color={on ? Colors.sign : Colors.textSoft} />
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}

        <Text accessibilityRole="header" style={styles.heading}>
          Photos from your phone
        </Text>
        <Text style={styles.text}>{canOpenAlbums ? 'Pick whole albums or single photos.' : 'Choose lots at once. Do it again for the next album, and they all come together.'}</Text>
        <View style={styles.buttons}><SideBySide>
          <SignButton icon="images-outline" label={progress ?? (book.photos.length ? 'Add more photos' : 'Choose photos')} disabled={Boolean(progress)} onPress={choose} />
          {canOpenAlbums ? <SignButton quiet icon="albums-outline" label="Choose albums" disabled={Boolean(progress)} onPress={() => setAlbums(true)} /> : null}
        </SideBySide></View>
        {book.photos.length ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={[styles.strip, { paddingHorizontal: gutter }]}>
              {book.photos.slice(0, 60).map((photo) => (
                <View key={photo.name}>
                  <OwnPhoto name={photo.name} style={styles.small} />
                  <Pressable accessibilityRole="button" accessibilityLabel="Take this photo out" hitSlop={8} onPress={() => dropFromBook(id, [photo.name])} style={styles.out}>
                    <Ionicons name="close" size={20} color={Colors.ink} />
                  </Pressable>
                </View>
              ))}
              {book.photos.length > 60 ? <Text style={styles.more}>and {book.photos.length - 60} more</Text> : null}
            </ScrollView>
            <View style={styles.all}>
              <SmallButton icon="trash-outline" label={`Take out all ${some(book.photos.length, 'photo')}`} onPress={() => ask(`Take out all ${some(book.photos.length, 'photo')}?`, 'They stay in your phone’s own album, and so do the photos in your trips.', 'Take them out', () => dropFromBook(id, book.photos.map((photo) => photo.name)))} />
            </View>
          </>
        ) : null}

        <Text accessibilityRole="header" style={styles.heading}>
          Your routes
        </Text>
        <Text style={styles.text}>
          {routes.length
            ? `${some(routes.length, 'drive')} you recorded on these days ${routes.length === 1 ? 'gets' : 'get'} a map in the book: ${far(routes.reduce((sum, route) => sum + route.km, 0))}.`
            : 'Drives you record on the map go in by themselves, on the day you drove them.'}
          {drives.length ? ' Did you also drive one of these?' : ''}
        </Text>
        {drives.length ? (
          <View style={styles.chips}>
            {drives.map((drive) => (
              <Chip key={drive.id} label={`${drive.to ? `${drive.from} to ${drive.to}` : `From ${drive.from}`}, ${far(drive.km)}`} on={book.drives.includes(drive.id)} onPress={() => changeBook(id, { drives: toggle(book.drives, drive.id) })} />
            ))}
          </View>
        ) : null}

        <View style={styles.delete}>
          <SmallButton
          icon="trash-outline"
          label="Delete this book"
          onPress={() =>
            ask('Delete this book?', 'Your trips and the photos on your phone stay as they are.', 'Delete', () => {
              router.replace('/memories');
              removeBook(id);
            })
          }
          />
        </View>
      </ScrollView>
      <View style={[styles.go, { paddingBottom: insets.bottom + 14, paddingHorizontal: gutter }]}>
        <View style={styles.goInside}>
          <Text style={styles.sum}>{empty ? 'Choose a trip or some photos first' : [photos && some(photos, 'photo'), seen && some(seen, 'sighting'), routes.length + book.drives.length && some(routes.length + book.drives.length, 'route')].filter(Boolean).join(', ')}</Text>
          <SignButton wide icon="book-outline" label="Make my book" disabled={empty || Boolean(progress)} onPress={() => router.dismissTo({ pathname: '/book', params: { id } })} />
        </View>
      </View>
      {albums ? <Albums onClose={() => setAlbums(false)} onChosen={add} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ground },
  inside: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { flex: 1, fontFamily: Fonts.display, fontSize: 28, lineHeight: 33, letterSpacing: -0.8, color: Colors.text },
  input: { marginTop: Spacing.md, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 13, fontFamily: Fonts.medium, fontSize: 18, color: Colors.text, backgroundColor: 'rgba(255,255,255,0.09)' },
  heading: { marginTop: Spacing.xl, fontFamily: Fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 22, color: Colors.textSoft },
  trips: { gap: 10, marginTop: 12 },
  trip: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingRight: 14, borderRadius: 20, borderWidth: 2, borderColor: 'transparent', backgroundColor: 'rgba(255,255,255,0.07)' },
  tripOn: { borderColor: Colors.sign, backgroundColor: 'rgba(255,196,74,0.12)' },
  cover: { width: 62, height: 62, borderRadius: 13 },
  noCover: { backgroundColor: Colors.sheet },
  words: { flex: 1 },
  name: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, color: Colors.text },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  strip: { gap: 14, paddingTop: 14, paddingBottom: 4 },
  small: { width: 104, height: 104, borderRadius: 14 },
  out: { position: 'absolute', right: -8, top: -8, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.sign },
  more: { alignSelf: 'center', fontFamily: Fonts.medium, fontSize: 16, color: Colors.textSoft },
  all: { flexDirection: 'row', marginTop: 12 },
  delete: { marginTop: 36, alignItems: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  go: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 12, alignItems: 'center', backgroundColor: '#241A1F' },
  goInside: { width: '100%', maxWidth: 480, gap: 8 },
  sum: { fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, textAlign: 'center', color: Colors.textSoft },
});
