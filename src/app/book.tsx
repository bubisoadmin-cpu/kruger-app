// The trip as a book: the same pages the PDF has, to look through before you save it.
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { RoundButton, SignButton } from '@/components/buttons';
import { tell } from '@/components/message';
import { OwnPhoto } from '@/components/photo';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { base64Of, photoUri } from '@/lib/photo-files';
import { printAlbum } from '@/lib/print-album';
import { shrink } from '@/lib/shrink';
import { factsOf, isBlank, layout, PAGE, photoPages, tripHtml } from '@/lib/trip-pages';
import { useTrip, useTripDays, type AlbumDay, type AlbumPhoto, type Trip } from '@/lib/trips';
import { far } from '@/lib/units';

type Page = { key: string } & ({ kind: 'cover'; trip: Trip } | { kind: 'open'; day: AlbumDay } | { kind: 'photos'; photos: AlbumPhoto[] });

export default function BookScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { width, wide, insets, gutter } = useLayout();
  const trip = useTrip(id);
  const days = useTripDays(trip);
  const [progress, setProgress] = useState<string>();
  const columns = wide ? 2 : 1;
  const across = Math.min(width - gutter * 2, wide ? 1200 : 620) / columns - (wide ? 3 : 0);

  const pages = useMemo<Page[]>(() => {
    if (!trip) return [];
    const list: Page[] = [{ key: 'cover', kind: 'cover', trip }];
    for (const day of days) {
      if (isBlank(day)) continue;
      list.push({ key: day.key, kind: 'open', day });
      for (const photos of photoPages(day.photos.slice(1))) list.push({ key: photos[0].name, kind: 'photos', photos });
    }
    return list;
  }, [trip, days]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/memories'));

  async function save() {
    if (!trip) return;
    const pictures = new Map<string, string>();
    try {
      let count = 0;
      for (const photo of trip.photos) {
        setProgress(`Preparing photo ${++count} of ${trip.photos.length}`);
        const small = await shrink(await photoUri(photo.name), 1500, 0.72);
        pictures.set(photo.name, `data:image/jpeg;base64,${await base64Of(small.uri)}`);
      }
      setProgress('Laying out the pages');
      await printAlbum(tripHtml(trip, days, pictures), trip.title);
    } catch {
      tell('The PDF couldn’t be made', 'With a very big trip, the phone can run out of memory. Close other apps and try again.');
    }
    setProgress(undefined);
  }

  return (
    <View style={styles.screen}>
      <FlatList
        key={columns}
        data={pages}
        numColumns={columns}
        keyExtractor={(page) => page.key}
        initialNumToRender={4}
        windowSize={5}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + Spacing.md, paddingBottom: insets.bottom + 120, paddingHorizontal: gutter, alignSelf: 'center', gap: 18 }}
        columnWrapperStyle={wide ? { gap: 6 } : undefined}
        ListHeaderComponent={
          <View style={styles.top}>
            <RoundButton icon="chevron-back" label="Back to the trip" onPress={back} />
            <View style={styles.words}>
              <Text accessibilityRole="header" style={styles.title}>
                Trip book
              </Text>
              <Text style={styles.text}>
                {pages.length} {pages.length === 1 ? 'page' : 'pages'}. Take the PDF to any print shop. Ordering a hardcover from the app isn’t built yet.
              </Text>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.page, { width: across, height: (across * PAGE.height) / PAGE.width }]}>
            {/* Every page is laid out at its printed size, then shrunk to fit the screen. */}
            <View style={{ width: PAGE.width, height: PAGE.height, transform: [{ scale: across / PAGE.width }], transformOrigin: '0 0' }}>
              <Inside page={item} />
            </View>
          </View>
        )}
      />
      {trip ? (
        <View style={[styles.go, { paddingBottom: insets.bottom + 14, paddingHorizontal: gutter }]}>
          <View style={styles.goInside}>
            <SignButton wide icon="download-outline" label={progress ?? 'Save as PDF'} disabled={Boolean(progress)} onPress={save} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function Inside({ page }: { page: Page }) {
  if (page.kind === 'cover') {
    const cover = page.trip.cover ?? page.trip.photos[0]?.name;
    return (
      <View style={StyleSheet.absoluteFill}>
        {cover ? <OwnPhoto name={cover} style={StyleSheet.absoluteFill} /> : null}
        <LinearGradient colors={['rgba(10,8,8,0)', 'rgba(10,8,8,0.75)']} locations={[0.45, 1]} style={StyleSheet.absoluteFill} />
        <Text style={styles.cover}>{page.trip.title}</Text>
      </View>
    );
  }
  if (page.kind === 'photos')
    return (
      <View style={styles.photos}>
        {layout(page.photos, PAGE.width - 80, PAGE.height - 80).map((row) => (
          <View key={row.photos[0].name} style={styles.row}>
            {row.photos.map((photo) => (
              <PagePhoto key={photo.name} photo={photo} width={(photo.width / photo.height) * row.height} height={row.height} />
            ))}
          </View>
        ))}
      </View>
    );
  const { day } = page;
  const { seen, km } = factsOf(day);
  const [first] = day.photos;
  const w = first ? Math.min(440, ((PAGE.height - 80) * first.width) / first.height) : 0;
  return (
    <View style={styles.open}>
      <View style={styles.words}>
        {day.number ? <Text style={styles.day}>Day {day.number}</Text> : null}
        <Text style={styles.date}>{day.date}</Text>
        {day.note ? <Text style={styles.note}>{day.note}</Text> : null}
        {seen.length ? <Text style={styles.facts}>We saw: {seen.join(', ')}.</Text> : null}
        {km ? <Text style={styles.facts}>We drove {far(km)}.</Text> : null}
      </View>
      {first ? <PagePhoto photo={first} width={w} height={(w * first.height) / first.width} /> : null}
    </View>
  );
}

const PagePhoto = ({ photo, width, height }: { photo: AlbumPhoto; width: number; height: number }) => (
  <View style={{ width }}>
    <OwnPhoto name={photo.name} style={{ width, height }} />
    {photo.caption ? (
      <Text numberOfLines={1} style={styles.caption}>
        {photo.caption}
      </Text>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#211A1D' },
  top: { flexDirection: 'row', gap: 16, marginBottom: 6 },
  words: { flex: 1 },
  title: { fontFamily: Fonts.display, fontSize: 34, lineHeight: 40, letterSpacing: -1, color: Colors.text },
  text: { marginTop: 4, fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
  page: { overflow: 'hidden', borderRadius: 3, backgroundColor: Colors.paper, boxShadow: '0 14px 34px rgba(0,0,0,0.5)' },
  cover: { position: 'absolute', left: 48, right: 48, bottom: 40, fontFamily: Fonts.display, fontSize: 58, lineHeight: 62, letterSpacing: -2, color: '#FFFFFF' },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 36, padding: 40 },
  day: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.paperSoft },
  date: { marginTop: 4, fontFamily: Fonts.display, fontSize: 32, lineHeight: 36, letterSpacing: -1, color: Colors.ink },
  note: { marginTop: 18, fontFamily: Fonts.italic, fontSize: 16, lineHeight: 24, color: Colors.ink },
  facts: { marginTop: 14, fontFamily: Fonts.body, fontSize: 13, lineHeight: 20, color: Colors.paperSoft },
  photos: { flex: 1, justifyContent: 'center', gap: 10, padding: 40 },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  caption: { paddingTop: 4, fontFamily: Fonts.body, fontSize: 11, lineHeight: 14, color: Colors.paperSoft },
  go: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 14, alignItems: 'center', backgroundColor: 'rgba(33,26,29,0.94)' },
  goInside: { width: '100%', maxWidth: 480 },
});
