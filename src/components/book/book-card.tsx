// The loud card that starts a trip book.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';
import { newBook } from '@/lib/books';
import { getTrips } from '@/lib/trips';

// Starts a new book and asks what goes in it. With just one trip, that one is chosen already.
function start() {
  const trips = getTrips();
  router.push({ pathname: '/make-book', params: { id: newBook({ trips: trips.length === 1 ? [trips[0].id] : [] }) } });
}

export const BookCard = () => (
  <Pressable accessibilityRole="link" accessibilityLabel="Make a trip book" onPress={start} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
    <Image source={require('@/assets/photos/trip-book.webp')} style={styles.picture} contentFit="contain" />
    <View style={styles.words}>
      <Text accessibilityRole="header" style={styles.title}>
        Make a trip book
      </Text>
      <Text style={styles.text}>From your trips, or any photos on your phone.</Text>
    </View>
  </Pressable>
);

export const ColouringBookCard = () => (
  <Pressable accessibilityRole="link" accessibilityLabel="Make a colouring or paint by number book" onPress={() => router.push('/colouring-book')} style={({ pressed }) => [styles.card, styles.green, pressed && styles.pressed]}>
    <Image source={require('@/assets/photos/colouring-book.webp')} style={styles.picture} contentFit="contain" />
    <View style={styles.words}>
      <Text accessibilityRole="header" style={[styles.title, styles.light]}>
        Make a colouring book
      </Text>
      <Text style={[styles.text, styles.light]}>Your own animals, to colour in or paint by number. For kids or adults.</Text>
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, flexGrow: 1, flexShrink: 1, paddingVertical: 12, paddingLeft: 12, paddingRight: 20, borderRadius: 28, backgroundColor: Colors.sign, boxShadow: '0 14px 30px rgba(24,8,12,0.3)' },
  green: { backgroundColor: '#0F6F57' },
  light: { color: Colors.text },
  pressed: { transform: [{ scale: 0.985 }] },
  picture: { width: '36%', maxWidth: 128, aspectRatio: 1 },
  words: { flex: 1 },
  title: { fontFamily: Fonts.display, fontSize: 25, lineHeight: 29, letterSpacing: -0.7, color: Colors.ink },
  text: { marginTop: 4, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 21, color: Colors.ink },
});
