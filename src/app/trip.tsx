// One trip, day by day: your words, the map of the day, what you saw, and your photos.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState, type ComponentProps } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';

import { Chip, RoundButton, SideBySide, SignButton, SmallButton, Tool, Tools } from '@/components/buttons';
import { Calendar } from '@/components/calendar';
import { DayMap } from '@/components/day-map';
import { Gone } from '@/components/gone';
import { ask, tell } from '@/components/message';
import { OwnPhoto } from '@/components/photo';
import { Sheet } from '@/components/sheet';
import { toast } from '@/components/toast';
import { TripForm } from '@/components/trip-form';
import { TopBar, useTop } from '@/components/top-bar';
import { Scenes } from '@/constants/photos';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, NoRing, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { bookOfTrip } from '@/lib/books';
import { buzz } from '@/lib/buzz';
import type { Sighting } from '@/lib/sightings';
import { chooseManyPhotos } from '@/lib/take-photo';
import {
  addPhotos,
  dayKey,
  movePhotos,
  newTrip,
  rangeOf,
  rangeText,
  removePhotos,
  removeTrip,
  rowsOf,
  setNote,
  setPhotoDay,
  useTrip,
  useTripDays,
  useTrips,
  weekdayText,
  type AlbumDay,
  type AlbumPhoto,
} from '@/lib/trips';
import { useFar } from '@/lib/units';

type Line =
  | { kind: 'day'; key: string; day: AlbumDay; last: boolean }
  | { kind: 'row'; key: string; photos: AlbumPhoto[]; height: number; last: boolean };

const back = () => (router.canGoBack() ? router.back() : router.replace('/memories'));

export default function TripScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { width, height, insets, wide, gutter } = useLayout();
  const top = useTop();
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.y);
  });
  const trip = useTrip(id);
  const others = useTrips().filter((one) => one.id !== id);
  const days = useTripDays(trip);
  const [progress, setProgress] = useState<string>();
  const [panel, setPanel] = useState<'form' | 'move' | 'day'>();
  const [picked, setPicked] = useState<Set<string>>();
  const page = Math.min(width - gutter * 2, 900);
  const inside = page - (wide ? 64 : 28);

  // One list line per day heading and per row of photos, so trips of any length stay quick.
  const lines = useMemo(() => {
    const list: Line[] = [];
    for (const day of days) {
      const rows = rowsOf(day.photos, inside, wide ? 300 : 210, 6);
      list.push({ kind: 'day', key: day.key, day, last: !rows.length });
      rows.forEach((row, index) => list.push({ kind: 'row', key: row.photos[0].name, ...row, last: index === rows.length - 1 }));
    }
    return list;
  }, [days, inside, wide]);

  const toggle = useCallback((name: string) => {
    buzz();
    setPicked((old) => {
      const next = new Set(old);
      if (!next.delete(name)) next.add(name);
      return next;
    });
  }, []);

  if (!trip) return <Gone text="That trip isn’t on this device." label="See your trips" to="/memories" />;

  async function add() {
    let chosen;
    try {
      chosen = await chooseManyPhotos();
    } catch {
      return tell('Your photos couldn’t be opened', 'Allow the app to see your photos in your phone’s Settings, then try again.');
    }
    if (!chosen.length) return;
    setProgress(`Adding ${chosen.length} ${chosen.length === 1 ? 'photo' : 'photos'}`);
    const { failed, added, twice } = await addPhotos(id, chosen, (done, of) => setProgress(`Adding ${Math.min(done + 1, of)} of ${of}`));
    setProgress(undefined);
    const again = twice ? ` ${twice} ${twice === 1 ? 'was' : 'were'} already here.` : '';
    if (failed) tell(`${failed} of ${chosen.length} photos couldn’t be added`, 'The others are in your trip. Try those ones again.');
    else if (!added) toast('Those photos were already here');
    else toast(`${added} ${added === 1 ? 'photo' : 'photos'} added.${again}`);
  }

  const cover = trip.cover ?? trip.photos[0]?.name;
  const range = rangeOf(trip);
  const names = [...(picked ?? [])];
  const done = () => {
    setPanel(undefined);
    setPicked(undefined);
  };

  return (
    <View style={styles.screen}>
      {cover ? (
        <OwnPhoto name={cover} style={StyleSheet.absoluteFill} />
      ) : (
        <Image source={wide ? Scenes.memories.wide : Scenes.memories.tall} style={StyleSheet.absoluteFill} contentFit="cover" />
      )}
      <LinearGradient colors={['rgba(34,18,24,0.6)', 'rgba(34,18,24,0.3)', 'rgba(34,18,24,0.82)']} style={[StyleSheet.absoluteFill, styles.shade]} />
      <TopBar
        label="Back to your trips"
        home="/memories"
        most={page}
        shade="#22161A"
        scroll={scroll}
        right={<RoundButton icon="create-outline" label="Change the name or days" onPress={() => setPanel('form')} />}
      />
      <Animated.FlatList
        onScroll={onScroll}
        scrollEventThrottle={16}
        data={lines}
        extraData={picked}
        keyExtractor={(line) => line.key}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={6}
        windowSize={7}
        contentContainerStyle={{
          paddingTop: top,
          paddingBottom: insets.bottom + 120,
          paddingHorizontal: gutter,
          width: page + gutter * 2,
          alignSelf: 'center',
        }}
        ListHeaderComponent={
          <View style={{ minHeight: height * (trip.photos.length ? 0.52 : 0.4), justifyContent: 'space-between' }}>
            <View>
              <Text accessibilityRole="header" style={[styles.title, wide && styles.titleWide]}>
                {trip.title}
              </Text>
              <Text style={styles.intro}>
                {[
                  range && rangeText(range.from, range.to),
                  trip.photos.length ? `${trip.photos.length} ${trip.photos.length === 1 ? 'photo' : 'photos'}` : 'Choose your photos, as many as you like',
                ]
                  .filter(Boolean)
                  .join('. ')}
                .
              </Text>
              <View style={styles.buttons}>
                {trip.photos.length ? (
                  <Tools>
                    <Tool on icon="images-outline" label={progress ?? 'Add photos'} disabled={Boolean(progress)} onPress={add} />
                    <Tool icon="book-outline" label="Trip book" onPress={() => router.push({ pathname: '/book', params: { id: bookOfTrip(trip) } })} />
                    <Tool icon={picked ? 'close' : 'checkmark-circle-outline'} label={picked ? 'Stop choosing' : 'Select'} onPress={() => setPicked(picked ? undefined : new Set())} />
                  </Tools>
                ) : (
                  <SideBySide>
                    <SignButton icon="images-outline" label={progress ?? 'Choose photos'} disabled={Boolean(progress)} onPress={add} />
                  </SideBySide>
                )}
              </View>
            </View>
          </View>
        }
        renderItem={({ item }) =>
          item.kind === 'day' ? (
            <DayHeading tripId={id} day={item.day} last={item.last} wide={wide} width={inside} />
          ) : (
            <View style={[styles.paper, wide && styles.paperWide, styles.row, item.last && styles.paperEnd]}>
              {item.photos.map((photo) => (
                <Photo
                  key={photo.name}
                  tripId={id}
                  photo={photo}
                  height={item.height}
                  choosing={Boolean(picked)}
                  on={picked?.has(photo.name)}
                  onToggle={toggle}
                />
              ))}
            </View>
          )
        }
        ListFooterComponent={
          <View style={styles.foot}>
            {trip.photos.length ? <Text style={styles.footText}>Hold a photo to select it. Everything stays on this device.</Text> : null}
            <SmallButton
              icon="trash-outline"
              label="Delete this trip"
              onPress={() =>
                ask(`Delete ${trip.title}?`, 'Its photos and your words are deleted from the app. Your sightings stay, and so do the photos in your phone’s own album.', 'Delete', () => {
                  back();
                  removeTrip(id);
                })
              }
            />
          </View>
        }
      />

      {picked ? (
        <View style={[styles.tray, { paddingBottom: insets.bottom + 12 }]}>
          <Text style={styles.trayText}>{names.length ? `${names.length} selected` : 'Tap the photos you want'}</Text>
          <View style={styles.trayButtons}>
            <TrayButton icon="calendar-outline" label="Change day" off={!names.length} onPress={() => setPanel('day')} />
            <TrayButton icon="albums-outline" label="Move" off={!names.length} onPress={() => setPanel('move')} />
            <TrayButton
              icon="trash-outline"
              label="Remove"
              off={!names.length}
              onPress={() => {
                removePhotos(id, names);
                done();
              }}
            />
            <TrayButton icon="close" label="Cancel" onPress={done} />
          </View>
        </View>
      ) : null}

      {panel === 'form' ? <TripForm trip={trip} onClose={() => setPanel(undefined)} onDone={() => setPanel(undefined)} /> : null}
      {panel === 'day' ? (
        <Sheet title="Which day were these?" onClose={() => setPanel(undefined)}>
          <Calendar
            from={trip.photos.filter((photo) => picked?.has(photo.name)).map((photo) => dayKey(photo.at))[0]}
            onChange={(day) => {
              setPhotoDay(id, names, day);
              done();
            }}
          />
        </Sheet>
      ) : null}
      {panel === 'move' ? (
        <Sheet title="Move to which trip?" onClose={() => setPanel(undefined)}>
          <View style={styles.choices}>
            {others.map((other) => (
              <SignButton
                key={other.id}
                wide
                quiet
                label={other.title}
                onPress={() => {
                  movePhotos(id, names, other.id);
                  done();
                }}
              />
            ))}
            <SignButton
              wide
              icon="add"
              label="A new trip"
              onPress={() => {
                movePhotos(id, names, newTrip({ title: 'New trip' }));
                done();
              }}
            />
          </View>
        </Sheet>
      ) : null}
    </View>
  );
}

function TrayButton({ icon, label, off, onPress }: { icon: ComponentProps<typeof Ionicons>['name']; label: string; off?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" disabled={off} onPress={onPress} style={({ pressed }) => [styles.trayButton, off && { opacity: 0.35 }, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={24} color={Colors.text} />
      <Text style={styles.trayLabel}>{label}</Text>
    </Pressable>
  );
}

type PhotoProps = { tripId: string; photo: AlbumPhoto; height: number; choosing: boolean; on?: boolean; onToggle: (name: string) => void };

function Photo({ tripId, photo, height, choosing, on, onToggle }: PhotoProps) {
  const width = (photo.width / photo.height) * height;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={choosing ? 'Select this photo' : photo.caption ? `Photo: ${photo.caption}` : 'Open this photo'}
      accessibilityState={choosing ? { selected: Boolean(on) } : undefined}
      onLongPress={() => onToggle(photo.name)}
      onPress={() => (choosing ? onToggle(photo.name) : router.push({ pathname: '/photo', params: { trip: tripId, name: photo.name } }))}>
      <OwnPhoto name={photo.name} style={{ width, height, borderRadius: 2, backgroundColor: '#E9DFC9' }} />
      {choosing ? (
        <View style={[styles.choice, { width, height }, on && styles.choiceOn]}>
          <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={on ? Colors.sign : '#FFFFFF'} />
        </View>
      ) : null}
      {photo.caption ? (
        <Text numberOfLines={2} style={[styles.caption, { width }]}>
          {photo.caption}
        </Text>
      ) : null}
    </Pressable>
  );
}

function DayHeading({ tripId, day, last, wide, width }: { tripId: string; day: AlbumDay; last: boolean; wide: boolean; width: number }) {
  const km = day.trails.reduce((sum, trail) => sum + trail.km, 0);
  const far = useFar();
  const [first] = day.trails;
  return (
    <View style={[styles.paper, wide && styles.paperWide, styles.paperStart, last && styles.paperEnd]}>
      <Text style={styles.day}>{day.number ? `Day ${day.number}` : 'Outside the dates of this trip'}</Text>
      <Text accessibilityRole="header" style={styles.date}>
        {day.number ? weekdayText(day.key) : day.date}
      </Text>
      <TextInput
        accessibilityLabel={`Your words for ${day.date}`}
        value={day.note}
        onChangeText={(note) => setNote(tripId, day.key, note)}
        placeholder="Write something about this day"
        placeholderTextColor="#8C8078"
        multiline
        scrollEnabled={false}
        rows={1}
        style={[styles.note, growing, NoRing]}
      />
      {day.trails.length || day.sightings.some((item) => item.latitude !== undefined) ? (
        <View style={styles.map}>
          <DayMap trails={day.trails} sightings={day.sightings} width={width} height={wide ? 280 : 190} />
        </View>
      ) : null}
      {first ? (
        <View style={styles.drove}>
          <Text style={styles.facts}>{far(km)} driven</Text>
          <Chip label="Watch the drive" onPress={() => router.navigate({ pathname: '/map', params: { watch: first.id } })} />
        </View>
      ) : null}
      {day.sightings.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.seen} contentContainerStyle={{ gap: 10 }}>
          {day.sightings.map((item) => (
            <Seen key={item.id} item={item} />
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

function Seen({ item }: { item: Sighting }) {
  const species = getSpecies(item.species);
  if (!species) return null;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${species.name} sighting`} onPress={() => router.push({ pathname: '/sighting', params: { id: item.id } })} style={styles.seenOne}>
      {item.photo ? <OwnPhoto name={item.photo} style={styles.seenPhoto} /> : <Image source={species.photo} style={styles.seenPhoto} contentFit="cover" />}
      <Text numberOfLines={2} style={styles.seenName}>
        {species.name}
        {item.count > 1 ? ` ×${item.count}` : ''}
      </Text>
    </Pressable>
  );
}

// On the web, text boxes only grow with their text when asked to.
const growing = Platform.OS === 'web' ? ({ fieldSizing: 'content' } as object) : null;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.night, overflow: 'hidden' },
  shade: { pointerEvents: 'none' },
  corner: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.xl },
  title: { fontFamily: Fonts.display, fontSize: 46, lineHeight: 50, letterSpacing: -1.5, color: Colors.text },
  titleWide: { fontSize: 72, lineHeight: 76, letterSpacing: -2.6 },
  intro: { marginTop: Spacing.sm, maxWidth: 480, fontFamily: Fonts.medium, fontSize: 18, lineHeight: 26, color: Colors.text },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: Spacing.lg },
  paper: { backgroundColor: Colors.paper, paddingHorizontal: 14 },
  paperWide: { paddingHorizontal: 32 },
  paperStart: { marginTop: Spacing.lg, paddingTop: 24, paddingBottom: 10, borderTopLeftRadius: 10, borderTopRightRadius: 10 },
  paperEnd: { paddingBottom: 20, borderBottomLeftRadius: 10, borderBottomRightRadius: 10 },
  // Overlaps the row above by a hair, so no line shows between them.
  row: { flexDirection: 'row', gap: 6, paddingTop: 7, marginTop: -1 },
  day: { fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, color: Colors.paperSoft },
  date: { fontFamily: Fonts.display, fontSize: 27, lineHeight: 31, letterSpacing: -0.8, color: Colors.ink },
  note: { marginTop: 2, padding: 0, paddingVertical: 10, fontFamily: Fonts.italic, fontSize: 18, lineHeight: 26, color: Colors.ink },
  map: { marginTop: 8 },
  drove: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  facts: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 21, color: Colors.ink },
  seen: { marginTop: 14, marginBottom: 4, flexGrow: 0 },
  seenOne: { width: 76 },
  seenPhoto: { width: 76, height: 76, borderRadius: 16, backgroundColor: '#E9DFC9' },
  seenName: { marginTop: 6, fontFamily: Fonts.medium, fontSize: 13.5, lineHeight: 17, color: Colors.ink },
  caption: { paddingTop: 5, paddingBottom: 4, fontFamily: Fonts.body, fontSize: 14, lineHeight: 18, color: Colors.paperSoft },
  choice: { position: 'absolute', left: 0, top: 0, alignItems: 'flex-end', padding: 6, backgroundColor: 'rgba(34,18,24,0.18)' },
  choiceOn: { borderWidth: 4, borderColor: Colors.sign, padding: 2, backgroundColor: 'rgba(34,18,24,0.34)' },
  foot: { marginTop: Spacing.lg, gap: Spacing.md, alignItems: 'flex-start' },
  footText: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 22, color: Colors.textSoft },
  tray: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 16, gap: 12, alignItems: 'center', backgroundColor: 'rgba(36,26,31,0.97)' },
  trayText: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, color: Colors.text },
  trayButtons: { flexDirection: 'row', width: '100%', maxWidth: 520 },
  trayButton: { flex: 1, alignItems: 'center', gap: 5, paddingVertical: 6 },
  trayLabel: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 18, color: Colors.text },
  choices: { gap: 10, paddingTop: 6 },
});
