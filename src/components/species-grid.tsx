// A searchable book of species: photo tiles in groups, with a tick on the ones you've seen.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, useDeferredValue, useMemo, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Chip } from '@/components/buttons';
import { groupsOf, searchSpecies, type Species } from '@/constants/species';
import { Colors, Fonts, NoRing, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useSeen } from '@/lib/life-list';

// `children` are the first few choices in the row under the search box.
export function SpeciesGrid({ list, search, children }: { list: Species[]; search: string; children?: ReactNode }) {
  const { wide, gutter } = useLayout();
  const seen = useSeen();
  const [words, setWords] = useState('');
  const [group, setGroup] = useState<string>();
  const [only, setOnly] = useState<'seen' | 'new'>();
  const [more, setMore] = useState(false);
  const query = useDeferredValue(words);
  const names = useMemo(() => groupsOf(list).map((one) => one.name), [list]);

  const groups = useMemo(
    () =>
      groupsOf(
        searchSpecies(query, list).filter(
          (species) =>
            (!group || species.group === group) && (!only || seen.has(species.id) === (only === 'seen')),
        ),
      ),
    [query, list, group, only, seen],
  );

  return (
    <View>
      <View style={styles.search}>
        <Ionicons name="search" size={20} color={Colors.textSoft} />
        <TextInput
          value={words}
          onChangeText={setWords}
          placeholder={search}
          placeholderTextColor={Colors.textSoft}
          autoCorrect={false}
          style={[styles.input, NoRing]}
        />
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: more }} accessibilityLabel="Kinds of animals and birds" onPress={() => (setMore(!more), setGroup(undefined))} style={styles.kinds}>
          <Ionicons name="options-outline" size={22} color={more ? Colors.sign : Colors.text} />
        </Pressable>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={{ marginHorizontal: -gutter, marginTop: 12, flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: gutter, gap: 8 }}>
        {children}
        <Chip label="Seen" on={only === 'seen'} onPress={() => setOnly(only === 'seen' ? undefined : 'seen')} />
        <Chip label="Not seen" on={only === 'new'} onPress={() => setOnly(only === 'new' ? undefined : 'new')} />
      </ScrollView>
      {more ? (
        <View style={styles.groups}>
          {names.map((name) => (
            <Chip key={name} label={name} on={group === name} onPress={() => setGroup(group === name ? undefined : name)} />
          ))}
        </View>
      ) : null}
      {groups.length ? null : <Text style={styles.none}>Nothing matches. Try a shorter word, or clear a filter.</Text>}
      {groups.map(({ name, members }) => (
        <View key={name} style={LATER}>
          <Text accessibilityRole="header" style={styles.group}>
            {name}
          </Text>
          <View style={styles.grid}>
            {members.map((species) => (
              <Tile key={species.id} species={species} seen={seen.has(species.id)} wide={wide} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const Tile = memo(function Tile({ species, seen, wide }: { species: Species; seen: boolean; wide: boolean }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={seen ? `${species.name}, seen` : species.name}
      onPress={() => router.push({ pathname: '/species', params: { id: species.id } })}
      style={({ pressed }) => [styles.tile, wide && styles.tileWide, pressed && { opacity: 0.75 }]}>
      <Image source={species.photo} style={styles.photo} contentFit="cover" />
      {seen ? (
        <View style={styles.tick}>
          <Ionicons name="checkmark" size={16} color={Colors.ink} />
        </View>
      ) : null}
      <Text numberOfLines={2} style={styles.name}>
        {species.name}
      </Text>
    </Pressable>
  );
});

// Browsers can leave out what is far below the screen until you get there.
const LATER = Platform.OS === 'web' ? ({ contentVisibility: 'auto', containIntrinsicSize: 'auto 700px' } as object) : null;

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 52,
    marginTop: 14,
    borderRadius: 26,
    paddingLeft: 18,
    backgroundColor: Colors.panel,
  },
  input: { flex: 1, minWidth: 0, height: 50, paddingTop: 4, fontFamily: Fonts.body, fontSize: 17, color: Colors.text },
  kinds: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  groups: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  none: { marginTop: Spacing.lg, fontFamily: Fonts.body, fontSize: 16, color: Colors.text },
  group: { marginTop: 28, marginBottom: 12, fontFamily: Fonts.bold, fontSize: 21, letterSpacing: -0.4, color: Colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  tile: { width: '50%', padding: 5, paddingBottom: 12 },
  tileWide: { width: '20%' },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 18, backgroundColor: Colors.night },
  tick: {
    position: 'absolute',
    right: 13,
    top: 13,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.sign,
  },
  name: { paddingTop: 8, paddingHorizontal: 2, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 20, color: Colors.text },
});
