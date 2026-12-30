// Your trips. Each one is an album: open it to see its days.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { TopCorner } from '@/components/avatar';
import { SideBySide, SignButton } from '@/components/buttons';
import { ExampleTag } from '@/components/example-tag';
import { Glass } from '@/components/glass';
import { BookCard } from '@/components/book/book-card';
import { PageView } from '@/components/book/page-view';
import { OwnPhoto } from '@/components/photo';
import { Scene } from '@/components/scene';
import { TripForm } from '@/components/trip-form';
import { Heroes } from '@/constants/photos';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useBookLetters } from '@/hooks/use-book-letters';
import { useLayout } from '@/hooks/use-layout';
import { makePages } from '@/lib/book/pages';
import { books, useBookContent, type Book } from '@/lib/books';
import { isSample, switchSamples } from '@/lib/samples';
import { sightings } from '@/lib/sightings';
import { far } from '@/lib/units';
import { looseDays, rangeOf, rangeText, useTrips, type Trip } from '@/lib/trips';

const open = (id: string) => router.push({ pathname: '/trip', params: { id } });

export default function TripsScreen() {
  const { wide, gutter } = useLayout();
  const trips = useTrips();
  const seen = sightings.use();
  const made = books.use();
  const [form, setForm] = useState<{ dates?: { from: string; to: string } }>();
  const loose = useMemo(() => looseDays(trips, seen), [trips, seen]);

  return (
    <View style={styles.screen}>
      <Scene
        scene="memories"
        short={trips.length > 0}
        title="Trips"
        intro="Add all your photos in one go. They’re sorted into days, next to what you saw and where you drove."
        action={<SignButton icon="add" label={trips.length ? 'New trip' : 'Start your first trip'} onPress={() => setForm({})} />}
        corner={<TopCorner />}>
        {loose ? (
          <Glass style={[styles.loose, wide && styles.looseWide]}>
            <View style={styles.words}>
              <Text style={styles.looseTitle}>
                You logged {loose.count} {loose.count === 1 ? 'sighting' : 'sightings'} on {rangeText(loose.from, loose.to)}
              </Text>
              <Text style={styles.text}>Make a trip of it, then add your photos.</Text>
            </View>
            {wide ? (
 <SignButton quiet label="Make this a trip" onPress={() => setForm({ dates: loose })} />
) : (<SideBySide><SignButton quiet label="Make this a trip" onPress={() => setForm({ dates: loose })} /></SideBySide>)}
          </Glass>
        ) : null}
        <View style={{ marginVertical: 14 }}>
          <BookCard />
        </View>
        {made.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={[styles.books, { paddingHorizontal: gutter }]}>
            {made.map((book) => (
              <BookTile key={book.id} book={book} />
            ))}
          </ScrollView>
        ) : null}
        {trips.length ? null : (
          <Glass style={[styles.loose, wide && styles.looseWide]}>
            <View style={styles.words}>
              <Text style={styles.looseTitle}>Want to look round first?</Text>
              <Text style={styles.text}>Open two sample trips, with photos, drives and sightings. You can take them away in Settings.</Text>
            </View>
            {wide ? (
 <SignButton quiet label="Show sample trips" onPress={() => switchSamples(true)} />
) : (<SideBySide><SignButton quiet label="Show sample trips" onPress={() => switchSamples(true)} /></SideBySide>)}
          </Glass>
        )}
        <View style={[styles.trips, wide && styles.tripsWide]}>
          {trips.map((trip, index) => (
            <TripTile key={trip.id} trip={trip} index={index} wide={wide} />
          ))}
        </View>
      </Scene>
      {form ? (
        <TripForm
          dates={form.dates}
          onClose={() => setForm(undefined)}
          onDone={(id) => {
            setForm(undefined);
            open(id);
          }}
        />
      ) : null}
    </View>
  );
}

function BookTile({ book }: { book: Book }) {
  const { content, ready } = useBookContent(book);
  const letters = useBookLetters();
  const cover = useMemo(() => (content && ready ? makePages(content, far)[0] : undefined), [content, ready]);
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`Open the book ${content?.title ?? ''}`} onPress={() => router.push({ pathname: '/book', params: { id: book.id } })} style={({ pressed }) => [styles.book, pressed && { transform: [{ scale: 0.97 }] }]}>
      {cover && letters ? <PageView page={cover} size={168} /> : null}
    </Pressable>
  );
}

function TripTile({ trip, index, wide }: { trip: Trip; index: number; wide: boolean }) {
  const cover = trip.cover ?? trip.photos[0]?.name;
  const range = rangeOf(trip);
  const few = trip.photos.slice(0, 40).filter((photo) => photo.name !== cover);
  // Three more photos, spread over the trip.
  const peek = few.length > 2 ? [few[0], few[few.length >> 1], few[few.length - 1]] : [];
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Open ${trip.title}`}
      onPress={() => open(trip.id)}
      style={({ pressed }) => [styles.tile, wide && styles.tileWide, pressed && { transform: [{ scale: 0.985 }] }]}>
      {cover ? (
        <OwnPhoto name={cover} style={StyleSheet.absoluteFill} />
      ) : (
        <Image source={Heroes[index % Heroes.length].wide} style={StyleSheet.absoluteFill} contentFit="cover" />
      )}
      <LinearGradient colors={['rgba(32,18,24,0)', 'rgba(32,18,24,0.86)']} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.caption}>
        <View style={styles.words}>
          {isSample(trip.id) ? <ExampleTag label="Sample" /> : null}
          <Text numberOfLines={3} style={styles.title}>
            {trip.title}
          </Text>
          <Text style={styles.text}>
            {[range && rangeText(range.from, range.to), trip.photos.length ? `${trip.photos.length} ${trip.photos.length === 1 ? 'photo' : 'photos'}` : 'No photos yet'].filter(Boolean).join(', ')}
          </Text>
        </View>
        {peek.length ? (
          <View style={styles.peek}>
            {peek.map((photo) => (
              <OwnPhoto key={photo.name} name={photo.name} style={styles.small} />
            ))}
          </View>
        ) : (
          <Ionicons name="chevron-forward" size={24} color={Colors.text} />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  words: { flex: 1, gap: 3 },
  loose: { gap: Spacing.md, padding: 20, marginBottom: Spacing.md, alignItems: 'flex-start' },
  looseWide: { flexDirection: 'row', alignItems: 'center' },
  looseTitle: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 25, letterSpacing: -0.3, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 22, color: Colors.textSoft },
  books: { gap: 14, paddingBottom: 22, paddingTop: 4 },
  book: { width: 168, height: 168, borderRadius: 4, overflow: 'hidden', backgroundColor: '#EADBC0', boxShadow: '3px 3px 0 #F9EFDC, 6px 6px 0 #D8C6A6, 0 14px 24px rgba(20,8,12,0.4)' },
  trips: { gap: 14 },
  tripsWide: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { height: 260, borderRadius: 28, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: Colors.night, boxShadow: '0 18px 40px rgba(24,8,12,0.32)' },
  tileWide: { flexGrow: 1, flexBasis: '46%', height: 320 },
  caption: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, padding: 20 },
  title: { fontFamily: Fonts.display, fontSize: 30, lineHeight: 34, letterSpacing: -0.9, color: Colors.text },
  peek: { flexDirection: 'row' },
  small: { width: 46, height: 46, marginLeft: -12, borderRadius: 14, borderWidth: 2, borderColor: '#FFFFFF' },
});
