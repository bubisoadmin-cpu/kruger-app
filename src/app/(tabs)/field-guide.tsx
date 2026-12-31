// The Field Guide: every animal and bird in one place, with a search, and help when you don't know
// which one you saw.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TopCorner } from '@/components/avatar';
import { SideBySide, SignButton } from '@/components/buttons';
import { Glass } from '@/components/glass';
import { Scene } from '@/components/scene';
import { SpeciesGrid } from '@/components/species-grid';
import { BIRDS, MAMMALS, SPECIES } from '@/constants/species';
import { WildlifeSwitch } from '@/components/wildlife-switch';
import { Colors, Fonts } from '@/constants/theme';
import { buzz } from '@/lib/buzz';
import { canIdentify, onPhone } from '@/lib/identify';
import { useSeen } from '@/lib/life-list';
import { askAboutPhoto } from '@/lib/log-photo';

const KINDS = [
  { kind: 'all', label: 'All', list: [...MAMMALS, ...BIRDS], search: 'Search every animal and bird' },
  { kind: 'animals', label: 'Animals', list: MAMMALS, search: 'Search animals' },
  { kind: 'birds', label: 'Birds', list: BIRDS, search: 'Search birds' },
];

export default function FieldGuideScreen() {
  const params = useLocalSearchParams<{ kind?: string }>();
  const chosen = KINDS.find((one) => one.kind === params.kind) ?? KINDS[0];
  const seen = useSeen();
  const count = useMemo(() => SPECIES.filter((species) => seen.has(species.id)).length, [seen]);

  return (
    <Scene
      scene="birds"
      tiny
      top={<WildlifeSwitch />}
      title="Field Guide"
      intro={count ? `You’ve seen ${count} of these ${SPECIES.length} animals and birds.` : `${MAMMALS.length} animals and ${BIRDS.length} birds of Kruger. Tap one to get to know it.`}
      corner={<TopCorner />}>
      {canIdentify() ? (
        <Glass radius={24} style={styles.ask}>
          <View style={styles.askTop}>
            <Ionicons name="sparkles" size={24} color={Colors.sign} />
            <Text style={styles.askTitle}>Not sure which animal it is?</Text>
          </View>
          <Text style={styles.text}>{onPhone ? 'Take a photo, and find out. No signal needed.' : 'Take a photo, and Claude tells you what it sees.'}</Text>
          <View style={styles.pair}><SideBySide>
            <SignButton icon="camera" label="Take a photo" onPress={askAboutPhoto} />
            <SignButton quiet label="Older photo" onPress={() => router.push('/identify')} />
          </SideBySide></View>
        </Glass>
      ) : null}
      <View accessibilityRole="tablist" style={styles.kinds}>
        {KINDS.map((one) => {
          const on = one === chosen;
          return (
            <Pressable
              key={one.kind}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              aria-selected={on}
              onPress={() => {
                buzz();
                router.setParams({ kind: one.kind });
              }}
              style={[styles.kind, on && styles.on]}>
              <Text style={[styles.label, on && styles.labelOn]}>{one.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <SpeciesGrid key={chosen.kind} list={chosen.list} search={chosen.search} />
    </Scene>
  );
}

const styles = StyleSheet.create({
  ask: { padding: 18, marginBottom: 14 },
  askTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  askTitle: { flex: 1, fontFamily: Fonts.bold, fontSize: 21, lineHeight: 26, paddingTop: 3, letterSpacing: -0.4, color: Colors.text },
  text: { marginTop: 4, fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  kinds: { flexDirection: 'row', maxWidth: 520, borderRadius: 18, padding: 4, marginBottom: 12, backgroundColor: Colors.glassStrong, borderWidth: 1, borderColor: Colors.hairline },
  kind: { flex: 1, alignItems: 'center', borderRadius: 14, paddingTop: 15, paddingBottom: 12 },
  on: { backgroundColor: Colors.sign },
  label: { fontFamily: Fonts.medium, fontSize: 17, lineHeight: 22, color: Colors.text },
  labelOn: { fontFamily: Fonts.bold, color: Colors.ink },
});
