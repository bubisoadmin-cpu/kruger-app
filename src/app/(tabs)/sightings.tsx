// Your sightings, newest first, with filters and your life list so far.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Chip, SignButton } from '@/components/buttons';
import { Glass } from '@/components/glass';
import { OwnPhoto } from '@/components/photo';
import { TopCorner } from '@/components/avatar';
import { Others } from '@/components/others';
import { Scene } from '@/components/scene';
import { SightingsSwitch } from '@/components/sightings-switch';
import { BIRDS, getSpecies, MAMMALS } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useSeen } from '@/lib/life-list';
import { startSighting } from '@/lib/log-photo';
import { clock, deleteSighting, sightings, type Sighting } from '@/lib/sightings';

const SHOWS = [
  { label: 'Everything', test: () => true },
  { label: 'Animals', test: (item: Sighting) => getSpecies(item.species)?.kind === 'mammal' },
  { label: 'Birds', test: (item: Sighting) => getSpecies(item.species)?.kind === 'bird' },
  { label: 'With a photo', test: (item: Sighting) => Boolean(item.photo) },
];

const dayName = (at: number) => {
  const day = new Date(at);
  const today = new Date();
  if (day.toDateString() === today.toDateString()) return 'Today';
  return day.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' });
};

export default function SightingsScreen() {
  const { gutter, wide } = useLayout();
  const all = sightings.use();
  const seen = useSeen();
  const [show, setShow] = useState(0);
  const [limit, setLimit] = useState(40);

  const shown = useMemo(() => all.filter(SHOWS[show].test), [all, show]);
  const days = useMemo(() => {
    const groups: { day: string; items: Sighting[] }[] = [];
    for (const item of shown.slice(0, limit)) {
      const day = dayName(item.at);
      if (groups[groups.length - 1]?.day === day) groups[groups.length - 1].items.push(item);
      else groups.push({ day, items: [item] });
    }
    return groups;
  }, [shown, limit]);

  const mammals = MAMMALS.filter((species) => seen.has(species.id)).length;
  const birds = BIRDS.filter((species) => seen.has(species.id)).length;

  return (
    <Scene
      scene="sightings"
      tiny
      top={<SightingsSwitch />}
      title="Sightings"
      intro="Seen something? Take its photo, and it’s in."
      action={<SignButton icon="camera" label="Add a sighting" onPress={() => startSighting()} />}
      corner={<TopCorner />}>
      <Glass style={styles.life}>
        <Pressable accessibilityRole="link" onPress={() => router.navigate({ pathname: '/field-guide', params: { kind: 'animals' } })} style={styles.lifePart}>
          <Text style={styles.number}>{mammals}</Text>
          <Text style={styles.small}>of {MAMMALS.length} animals seen</Text>
        </Pressable>
        <View style={styles.rule} />
        <Pressable accessibilityRole="link" onPress={() => router.navigate({ pathname: '/field-guide', params: { kind: 'birds' } })} style={styles.lifePart}>
          <Text style={styles.number}>{birds}</Text>
          <Text style={styles.small}>of {BIRDS.length} birds seen</Text>
        </Pressable>
      </Glass>

      <Others />

      {all.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -gutter, marginTop: Spacing.lg, flexGrow: 0 }}
          contentContainerStyle={{ paddingHorizontal: gutter, gap: 8 }}>
          {SHOWS.map((option, index) => (
            <Chip key={option.label} label={option.label} on={show === index} onPress={() => setShow(index)} />
          ))}
        </ScrollView>
      ) : (
        <Glass style={styles.empty}>
          <Text style={styles.emptyTitle}>Nothing here yet</Text>
          <Text style={styles.text}>
            Tap “Add a sighting” and take a photo. It’s saved on your phone with the time and the road,
            even with no signal.
          </Text>
        </Glass>
      )}

      {all.length > 0 && !shown.length ? <Text style={[styles.text, styles.none]}>None of these yet.</Text> : null}

      {days.map(({ day, items }) => (
        <View key={day}>
          <Text accessibilityRole="header" style={styles.day}>
            {day}
          </Text>
          <View style={wide ? styles.grid : styles.list}>
            {items.map((item) => (
              <Row key={item.id} item={item} wide={wide} />
            ))}
          </View>
        </View>
      ))}
      {shown.length > limit ? (
        <View style={styles.more}>
          <SignButton quiet label="Show older ones" onPress={() => setLimit(limit + 60)} />
        </View>
      ) : null}
    </Scene>
  );
}

function Row({ item, wide }: { item: Sighting; wide: boolean }) {
  const species = getSpecies(item.species);
  if (!species) return null;
  const onMap = item.latitude !== undefined;
  const open = () => router.push({ pathname: '/sighting', params: { id: item.id } });
  return (
    <Glass radius={22} style={[styles.row, wide && styles.rowWide]}>
      <Pressable accessibilityRole="link" accessibilityLabel={`Open this ${species.name} sighting`} onPress={open}>
        {item.photo ? (
          <OwnPhoto name={item.photo} style={styles.thumb} />
        ) : (
          <Image source={species.photo} style={styles.thumb} contentFit="cover" />
        )}
      </Pressable>
      <Pressable onPress={open} style={styles.words}>
        <Text style={styles.name}>
          {species.name}
          {item.count > 1 ? ` ×${item.count}` : ''}
        </Text>
        <Text style={styles.text} numberOfLines={2}>
          {clock(item.at)}
          {item.place ? `, ${item.place}` : ''}
        </Text>
        {item.note ? <Text style={styles.note}>{item.note}</Text> : null}
        <View style={styles.actions}>
          {onMap ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => router.navigate({ pathname: '/map', params: { sighting: item.id } })}>
              <Text style={styles.link}>Show on map</Text>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Change this ${species.name} sighting`}
            hitSlop={8}
            onPress={() => router.push({ pathname: '/log', params: { id: item.id } })}>
            <Text style={styles.link}>{item.place || item.note ? 'Details' : 'Add details'}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Delete this ${species.name} sighting`} hitSlop={10} onPress={() => deleteSighting(item.id)}>
            <Ionicons name="trash-outline" size={18} color={Colors.textSoft} />
          </Pressable>
        </View>
      </Pressable>
    </Glass>
  );
}

const styles = StyleSheet.create({
  life: { flexDirection: 'row', padding: Spacing.md, paddingVertical: Spacing.lg },
  lifePart: { flex: 1, alignItems: 'center' },
  number: { fontFamily: Fonts.display, fontSize: 40, lineHeight: 46, letterSpacing: -1.2, color: Colors.sign },
  small: { fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, color: Colors.text },
  rule: { width: 1, backgroundColor: Colors.hairline },
  empty: { marginTop: Spacing.md, padding: Spacing.lg, gap: 6 },
  emptyTitle: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 27, color: Colors.text },
  none: { marginTop: Spacing.lg },
  day: { marginTop: Spacing.lg, marginBottom: 12, fontFamily: Fonts.bold, fontSize: 21, letterSpacing: -0.4, color: Colors.text },
  list: { gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  row: { flexDirection: 'row', gap: 14, padding: 10 },
  rowWide: { width: '48%', flexGrow: 1 },
  thumb: { width: 104, height: 104, borderRadius: 16, backgroundColor: Colors.night },
  words: { flex: 1, gap: 2, paddingTop: 4 },
  name: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 23, letterSpacing: -0.3, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
  note: { fontFamily: Fonts.italic, fontSize: 15, lineHeight: 21, color: Colors.text },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, marginTop: 'auto', paddingTop: 6 },
  link: { fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, color: Colors.sign },
  more: { marginTop: Spacing.lg, alignItems: 'center' },
});
