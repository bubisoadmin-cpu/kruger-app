// Search for a camp, gate, waterhole or road, to see it on the map and drive there.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Chip, RoundButton } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { placeIcon } from '@/components/park-map';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { everything, find, type Found } from '@/lib/find';
import { setPick, startChosen } from '@/lib/pick';

const GROUPS: { label: string; kinds: Found['kind'][]; about: string }[] = [
  { label: 'Camps', kinds: ['camp', 'small'], about: 'Fenced places to sleep, eat and fill up. You may get out of the car here.' },
  { label: 'Gates', kinds: ['gate'], about: 'The way in and out of the park.' },
  { label: 'Picnic sites', kinds: ['picnic'], about: 'Toilets and tables. You may get out of the car here.' },
  { label: 'Waterholes', kinds: ['water'], about: 'Animals come to drink. Switch off the engine and wait. Stay in the car.' },
  { label: 'Views and hides', kinds: ['view', 'hide'], about: 'A hide is a hut where you can sit and watch without being seen.' },
  { label: 'Roads', kinds: ['road'], about: 'H roads are the main roads, mostly tar (paved). S roads are smaller and mostly gravel.' },
];

export default function SearchScreen() {
  const { start } = useLocalSearchParams<{ start?: string }>();
  // You always finish somewhere you can stay the night, or leave the park.
  const groups = start === 'finish' ? GROUPS.slice(0, 2) : GROUPS;
  const { insets, gutter } = useLayout();
  const [words, setWords] = useState('');
  const [group, setGroup] = useState(0);
  const found = useMemo(
    () => {
      const kinds = words.trim() ? groups.flatMap((one) => one.kinds) : groups[group].kinds;
      return (words.trim() ? find(words) : everything()).filter((item) => kinds.includes(item.kind));
    },
    [words, group, groups],
  );

  const close = () => (router.canGoBack() ? router.back() : router.replace('/map'));
  function choose(item: Found) {
    if (start) {
      close();
      startChosen(item);
    } else {
      setPick(item);
      router.dismissTo('/map');
    }
  }

  return (
    <View style={[styles.screen, { paddingTop: Platform.OS === 'ios' ? Spacing.md : insets.top + Spacing.md }]}>
      <Dusk />
      <View style={[styles.head, { paddingHorizontal: gutter }]}>
        <View style={styles.bar}>
          <RoundButton icon="chevron-back" label="Back" onPress={close} />
          <Text accessibilityRole="header" style={styles.heading}>
            {start === 'finish' ? 'Where do you finish?' : start ? 'Where do you start?' : 'Where to?'}
          </Text>
        </View>
        <TextInput
          value={words}
          onChangeText={setWords}
          placeholder={start === 'finish' ? 'Type the name of a camp or gate' : 'Type a name or a road, like S100'}
          placeholderTextColor={Colors.textSoft}
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={() => words.trim() && found[0] && choose(found[0])}
          style={styles.input}
        />
      </View>
      {words.trim() ? null : (
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.groups}
            contentContainerStyle={[styles.chips, { paddingHorizontal: gutter }]}>
            {groups.map((one, index) => (
              <Chip key={one.label} label={one.label} on={index === group} onPress={() => setGroup(index)} />
            ))}
          </ScrollView>
          <Text style={[styles.about, { marginHorizontal: gutter }]}>{groups[group].about}</Text>
        </View>
      )}
      <FlatList
        key={words.trim() ? 'found' : group}
        data={found}
        keyExtractor={(item, index) => `${item.id}/${index}`}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={14}
        contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: insets.bottom + 40 }}
        ListEmptyComponent={
          <Text style={styles.none}>
            Nothing called “{words.trim()}”. Check the spelling, or clear it to choose from the list.
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, ${item.detail}`}
            onPress={() => choose(item)}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
            <View style={styles.icon}>
              <Ionicons name={item.kind === 'road' ? 'trail-sign' : placeIcon(item.kind)} size={20} color={Colors.sign} />
            </View>
            <View style={styles.words}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.detail}>{item.detail}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textSoft} />
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center', backgroundColor: Colors.ground },
  head: { gap: Spacing.md },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  heading: { fontFamily: Fonts.display, fontSize: 30, lineHeight: 36, letterSpacing: -0.9, color: Colors.text },
  input: {
    minHeight: 54,
    borderRadius: 16,
    paddingHorizontal: Spacing.md,
    paddingTop: 15,
    paddingBottom: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    fontFamily: Fonts.body,
    fontSize: 18,
    color: Colors.text,
  },
  groups: { flexGrow: 0, marginTop: Spacing.md },
  chips: { gap: 8 },
  about: { marginTop: 12, marginBottom: 4, fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  words: { flex: 1 },
  name: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, color: Colors.text },
  detail: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  none: { marginTop: Spacing.lg, fontFamily: Fonts.body, fontSize: 17, lineHeight: 25, color: Colors.textSoft },
});
