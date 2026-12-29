// The trip album. Choose photos and it sorts them into days, with what you saw and how far
// you drove. Tap a photo to write under it. Then turn it all into a PDF.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { RoundButton, SignButton } from '@/components/buttons';
import { tell } from '@/components/message';
import { OwnPhoto } from '@/components/photo';
import { Scenes } from '@/constants/photos';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { addPhotos, album, rowsOf, setNote, setTitle, useDays, type AlbumDay, type AlbumPhoto } from '@/lib/album';
import { albumHtml, factsOf } from '@/lib/album-pages';
import { base64Of, photoUri } from '@/lib/photo-files';
import { printAlbum } from '@/lib/print-album';
import { shrink } from '@/lib/shrink';
import { chooseManyPhotos } from '@/lib/take-photo';
import { useFar } from '@/lib/units';

type Line =
  | { kind: 'day'; key: string; day: AlbumDay; last: boolean }
  | { kind: 'row'; key: string; photos: AlbumPhoto[]; height: number; last: boolean };

export default function MemoriesScreen() {
  const { width, height, insets, wide, gutter, barSpace } = useLayout();
  const mine = album.use();
  const days = useDays();
  const [progress, setProgress] = useState<string>();
  const page = Math.min(width - gutter * 2, 900);
  const inside = page - (wide ? 64 : 28);

  // One list line per day heading and per row of photos, so albums of any length stay quick.
  const lines = useMemo(() => {
    const list: Line[] = [];
    for (const day of days) {
      const rows = rowsOf(day.photos, inside, wide ? 300 : 210, 6);
      list.push({ kind: 'day', key: day.key, day, last: !rows.length });
      rows.forEach((row, index) =>
        list.push({ kind: 'row', key: row.photos[0].name, ...row, last: index === rows.length - 1 }),
      );
    }
    return list;
  }, [days, inside, wide]);

  async function add() {
    let chosen;
    try {
      chosen = await chooseManyPhotos();
    } catch {
      return tell('Your photos couldn’t be opened', 'Allow the app to see your photos in your phone’s Settings, then try again.');
    }
    if (!chosen.length) return;
    setProgress(`Adding 1 of ${chosen.length}`);
    const failed = await addPhotos(chosen, (done) => setProgress(`Adding ${Math.min(done + 1, chosen.length)} of ${chosen.length}`));
    setProgress(undefined);
    if (failed) tell(`${failed} of ${chosen.length} photos couldn’t be added`, 'The others are in your album. Try those ones again.');
  }

  async function makePdf() {
    const pictures = new Map<string, string>();
    try {
      let count = 0;
      for (const photo of mine.photos) {
        setProgress(`Preparing photo ${++count} of ${mine.photos.length}`);
        const small = await shrink(await photoUri(photo.name), 1500, 0.72);
        const base64 = await base64Of(small.uri);
        pictures.set(photo.name, `data:image/jpeg;base64,${base64}`);
      }
      setProgress('Laying out the pages');
      await printAlbum(albumHtml(mine, days, pictures), mine.title);
    } catch {
      tell('The PDF couldn’t be made', 'With a very big album, the phone can run out of memory. Close other apps and try again.');
    }
    setProgress(undefined);
  }

  const cover = mine.cover ?? mine.photos[0]?.name;

  return (
    <View style={styles.screen}>
      {cover ? (
        <OwnPhoto name={cover} style={StyleSheet.absoluteFill} />
      ) : (
        <Image source={wide ? Scenes.memories.wide : Scenes.memories.tall} style={StyleSheet.absoluteFill} contentFit="cover" />
      )}
      <LinearGradient colors={['rgba(16,12,14,0.6)', 'rgba(16,12,14,0.35)', 'rgba(16,12,14,0.82)']} style={StyleSheet.absoluteFill} />
      <FlatList
        data={lines}
        keyExtractor={(line) => line.key}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={6}
        windowSize={7}
        contentContainerStyle={{
          paddingTop: insets.top + (wide ? 120 : Spacing.md),
          paddingBottom: barSpace + Spacing.xl,
          paddingHorizontal: gutter,
          width: page + gutter * 2,
          alignSelf: 'center',
        }}
        ListHeaderComponent={
          <View style={{ minHeight: height * (lines.length ? 0.5 : 0.62) }}>
            {wide ? null : (
              <View style={styles.corner}>
                <RoundButton icon="chevron-back" label="Back to Create" onPress={() => router.navigate('/create')} />
              </View>
            )}
            <TextInput
              accessibilityLabel="Album title"
              value={mine.title}
              onChangeText={setTitle}
              multiline
              scrollEnabled={false}
              submitBehavior="blurAndSubmit"
              rows={1}
              style={[styles.title, wide && styles.titleWide, growing]}
            />
            <Text style={styles.intro}>
              {mine.photos.length
                ? `${mine.photos.length} ${mine.photos.length === 1 ? 'photo' : 'photos'} over ${days.length} ${days.length === 1 ? 'day' : 'days'}.`
                : 'Choose your photos, as many as you like. They’re sorted into days by the date they were taken, next to what you saw.'}
            </Text>
            <View style={styles.buttons}>
              <SignButton icon="images-outline" label={progress ?? (mine.photos.length ? 'Add more photos' : 'Choose photos')} disabled={Boolean(progress)} onPress={add} />
              {mine.photos.length && !progress ? <SignButton quiet icon="book-outline" label="Make a PDF" onPress={makePdf} /> : null}
            </View>
          </View>
        }
        renderItem={({ item }) =>
          item.kind === 'day' ? (
            <DayHeading day={item.day} last={item.last} wide={wide} />
          ) : (
            <View style={[styles.paper, wide && styles.paperWide, styles.row, item.last && styles.paperEnd]}>
              {item.photos.map((photo) => (
                <Pressable
                  key={photo.name}
                  accessibilityRole="button"
                  accessibilityLabel={photo.caption ? `Photo: ${photo.caption}` : 'Open this photo'}
                  onPress={() => router.push({ pathname: '/photo', params: { name: photo.name } })}>
                  <OwnPhoto name={photo.name} style={{ width: (photo.width / photo.height) * item.height, height: item.height, borderRadius: 2, backgroundColor: '#E9DFC9' }} />
                  {photo.caption ? (
                    <Text numberOfLines={2} style={[styles.caption, { width: (photo.width / photo.height) * item.height }]}>
                      {photo.caption}
                    </Text>
                  ) : null}
                </Pressable>
              ))}
            </View>
          )
        }
        ListFooterComponent={
          mine.photos.length ? (
            <Text style={styles.foot}>
              Tap a photo to write under it or make it the cover. Everything stays on this device. The PDF
              can go to any print shop; ordering a hardcover from inside the app isn’t built yet.
            </Text>
          ) : undefined
        }
      />
    </View>
  );
}

function DayHeading({ day, last, wide }: { day: AlbumDay; last: boolean; wide: boolean }) {
  const { seen, km } = factsOf(day);
  const far = useFar();
  return (
    <View style={[styles.paper, wide && styles.paperWide, styles.paperStart, last && styles.paperEnd]}>
      <Text style={styles.day}>Day {day.number}</Text>
      <Text accessibilityRole="header" style={styles.date}>
        {day.date}
      </Text>
      <TextInput
        accessibilityLabel={`Your words for day ${day.number}`}
        value={day.note}
        onChangeText={(note) => setNote(day.key, note)}
        placeholder="Write something about this day"
        placeholderTextColor="#8C8078"
        multiline
        scrollEnabled={false}
        rows={1}
        style={[styles.note, growing]}
      />
      {seen.length ? (
        <View style={styles.species}>
          {seen.map((name) => (
            <Text key={name} style={styles.chip}>
              {name}
            </Text>
          ))}
        </View>
      ) : null}
      {km > 0 ? (
        <View style={styles.drove}>
          <Ionicons name="footsteps-outline" size={16} color={Colors.paperSoft} />
          <Text style={styles.facts}>{far(km)} driven</Text>
        </View>
      ) : null}
    </View>
  );
}

// On the web, text boxes only grow with their text when asked to.
const growing = Platform.OS === 'web' ? ({ fieldSizing: 'content' } as object) : null;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.night, overflow: 'hidden' },
  corner: { flexDirection: 'row', marginBottom: Spacing.md },
  title: { padding: 0, fontFamily: Fonts.display, fontSize: 46, lineHeight: 50, letterSpacing: -1.5, color: Colors.text },
  titleWide: { fontSize: 72, lineHeight: 76, letterSpacing: -2.6 },
  intro: { marginTop: Spacing.sm, maxWidth: 480, fontFamily: Fonts.medium, fontSize: 18, lineHeight: 26, color: Colors.text },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: Spacing.lg, marginBottom: Spacing.lg },
  paper: { backgroundColor: Colors.paper, paddingHorizontal: 14 },
  paperWide: { paddingHorizontal: 32 },
  paperStart: { marginTop: Spacing.lg, paddingTop: 24, paddingBottom: 10, borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  paperEnd: { paddingBottom: 20, borderBottomLeftRadius: 6, borderBottomRightRadius: 6 },
  // Overlaps the row above by a hair, so no line shows between them.
  row: { flexDirection: 'row', gap: 6, paddingTop: 7, marginTop: -1 },
  day: { fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, color: Colors.paperSoft },
  date: { fontFamily: Fonts.display, fontSize: 27, lineHeight: 31, letterSpacing: -0.8, color: Colors.ink },
  note: { marginTop: 8, padding: 0, paddingBottom: 6, fontFamily: Fonts.italic, fontSize: 18, lineHeight: 26, color: Colors.ink },
  species: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  chip: { fontFamily: Fonts.medium, fontSize: 14, color: Colors.ink, backgroundColor: '#EFE2C4', borderRadius: 8, overflow: 'hidden', paddingHorizontal: 10, paddingTop: 7, paddingBottom: 4 },
  drove: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  facts: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.paperSoft },
  caption: { paddingTop: 5, paddingBottom: 4, fontFamily: Fonts.body, fontSize: 14, lineHeight: 18, color: Colors.paperSoft },
  foot: { marginTop: Spacing.lg, fontFamily: Fonts.body, fontSize: 15, lineHeight: 22, color: Colors.textSoft },
});
