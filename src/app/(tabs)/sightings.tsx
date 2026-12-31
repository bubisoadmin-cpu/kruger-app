// Your sightings, newest first. Tap one for its map, details and to delete it.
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
import { BIRDS, getSpecies, MAMMALS } from '@/constants/species';
import { WildlifeSwitch } from '@/components/wildlife-switch';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useSeen } from '@/lib/life-list';
import { startSighting } from '@/lib/log-photo';
import { isSample } from '@/lib/samples';
import { clock, sightings, type Sighting } from '@/lib/sightings';

const SHOWS = [
  { label: 'Everything', test: () => true },
  { label: 'Animals', test: (item: Sighting) => getSpecies(item.species)?.kind === 'mammal' },
  { label: 'Birds', test: (item: Sighting) => getSpecies(item.species)?.kind === 'bird' },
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
  const [limit, setLimit] = useState(30);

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
      onEnd={() => setLimit((old) => (old < shown.length ? old + 30 : old))}
      tiny
      top={<WildlifeSwitch />}
      title="Sightings"
      intro={all.length ? `You’ve seen ${mammals} ${mammals === 1 ? 'animal' : 'animals'} and ${birds} ${birds === 1 ? 'bird' : 'birds'}.` : 'Seen something? Take its photo.'}
      action={<SignButton icon="camera" label="Add a sighting" onPress={() => startSighting()} />}
      corner={<TopCorner />}>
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
    </Scene>
  );
}

function Row({ item, wide }: { item: Sighting; wide: boolean }) {
  const species = getSpecies(item.species);
  if (!species) return null;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`Open this ${species.name} sighting`} onPress={() => router.push({ pathname: '/sighting', params: { id: item.id } })} style={({ pressed }) => [styles.row, wide && styles.rowWide, pressed && { opacity: 0.6 }]}>
      {item.photo ? <OwnPhoto name={item.photo} style={styles.thumb} /> : <Image source={species.photo} style={styles.thumb} contentFit="cover" />}
      <View style={styles.words}>
        <Text style={styles.name}>
          {species.name}
          {item.count > 1 ? ` ×${item.count}` : ''}
        </Text>
        <Text style={styles.text} numberOfLines={2}>
          {isSample(item.id) ? 'Sample, ' : ''}
          {clock(item.at)}
          {item.place ? `, ${item.place}` : ''}
        </Text>
        {item.note ? (
          <Text numberOfLines={2} style={styles.note}>
            {item.note}
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={Colors.textSoft} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  empty: { marginTop: Spacing.md, padding: Spacing.lg, gap: 6 },
  emptyTitle: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 27, color: Colors.text },
  none: { marginTop: Spacing.lg },
  day: { marginTop: Spacing.lg, marginBottom: 12, fontFamily: Fonts.bold, fontSize: 21, letterSpacing: -0.4, color: Colors.text },
  list: {},
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 32 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  rowWide: { width: '46%', flexGrow: 1 },
  thumb: { width: 84, height: 68, borderRadius: 12, backgroundColor: Colors.night },
  words: { flex: 1, gap: 1, paddingTop: 2 },
  name: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 23, letterSpacing: -0.3, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
  note: { fontFamily: Fonts.italic, fontSize: 15, lineHeight: 21, color: Colors.text },
});
