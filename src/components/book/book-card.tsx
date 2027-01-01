// The two books you can make: a picture of the book, and its name.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';
import { newBook } from '@/lib/books';
import { getTrips } from '@/lib/trips';

// Starts a new book and asks what goes in it. With just one trip, that one is chosen already.
export function startBook() {
  const trips = getTrips();
  router.push({ pathname: '/make-book', params: { id: newBook({ trips: trips.length === 1 ? [trips[0].id] : [] }) } });
}

export const BookCard = () => (
  <Pressable accessibilityRole="link" accessibilityLabel="Make a trip book" onPress={startBook} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
    <Image source={require('@/assets/photos/trip-book.webp')} style={styles.picture} contentFit="contain" />
    <View style={styles.words}>
      <Text accessibilityRole="header" style={styles.title}>
        Trip book
      </Text>
      <Text style={styles.text}>From your trips, or any photos</Text>
    </View>
  </Pressable>
);

export const ColouringBookCard = () => (
  <Pressable accessibilityRole="link" accessibilityLabel="Make a colouring or paint by number book" onPress={() => router.push('/colouring-book')} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
    <Image source={require('@/assets/photos/colouring-book.webp')} style={styles.picture} contentFit="contain" />
    <View style={styles.words}>
      <Text accessibilityRole="header" style={styles.title}>
        Colouring book
      </Text>
      <Text style={styles.text}>The animals you saw, for kids or adults</Text>
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, flexGrow: 1, flexShrink: 1, paddingVertical: 10, paddingLeft: 12, paddingRight: 18, borderRadius: 20, backgroundColor: Colors.panel },
  pressed: { opacity: 0.8 },
  picture: { width: 92, height: 92 },
  words: { flex: 1 },
  title: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 25, letterSpacing: -0.3, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 15.5, lineHeight: 21, color: Colors.textSoft },
});
