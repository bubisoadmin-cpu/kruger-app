// The Stays tab: weeks in the bush that owners sell themselves.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { TopCorner } from '@/components/avatar';
import { Chip, SideBySide, SignButton } from '@/components/buttons';
import { Words } from '@/components/page';
import { Scene } from '@/components/scene';
import { Sheet } from '@/components/sheet';
import { needMe } from '@/components/social/parts';
import { SafetySheet, StayCard } from '@/components/stays/parts';
import { Colors, Fonts, NoRing, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useMe } from '@/lib/accounts';
import { AREAS, findStays, NO_WISH, unread, useStays, useTalks, type Wish } from '@/lib/stays';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PRICES = [20000, 40000, 60000, 100000];

export default function StaysScreen() {
  const { wide, gutter } = useLayout();
  const me = useMe();
  const all = useStays().filter((stay) => stay.state === 'live');
  const [wish, setWish] = useState<Wish>(NO_WISH);
  const [panel, setPanel] = useState<'filters' | 'safety'>();
  const later = useDeferredValue(wish);
  const found = useMemo(() => findStays(all, later), [all, later]);
  const waiting = useTalks().filter((talk) => me && unread(talk, me.id)).length;
  const change = (part: Partial<Wish>) => setWish((old) => ({ ...old, ...part }));
  const filters = [wish.sleeps, wish.most, wish.months?.length].filter(Boolean).length;

  if (me?.child)
    return (
      <Scene scene="memories" tiny title="Stays" corner={<TopCorner />}>
        <Words>Buying and selling is for grown-ups, so Stays is closed on a child’s profile.</Words>
      </Scene>
    );

  return (
    <Scene scene="memories" title="Stays" intro="Bush weeks, sold by the people who own them." corner={<TopCorner />}>
      <View style={styles.search}>
        <Ionicons name="search" size={20} color={Colors.textSoft} />
        <TextInput accessibilityLabel="Search stays" value={wish.words} onChangeText={(words) => change({ words })} placeholder="A resort, a place or a week" placeholderTextColor={Colors.textSoft} autoCorrect={false} style={[styles.input, NoRing]} />
        <Pressable accessibilityRole="button" accessibilityLabel={filters ? `Filters, ${filters} on` : 'Filters'} onPress={() => setPanel('filters')} style={styles.filter}>
          <Ionicons name="options-outline" size={23} color={filters ? Colors.sign : Colors.text} />
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -gutter, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: gutter, gap: 8, paddingVertical: 14 }}>
        <Chip label="Everywhere" on={!wish.area} onPress={() => change({ area: undefined })} />
        {AREAS.slice(0, 4).map((area) => (
          <Chip key={area} label={area} on={wish.area === area} onPress={() => change({ area: wish.area === area ? undefined : area })} />
        ))}
      </ScrollView>
      <SideBySide>
        <SignButton icon="add" label="List my week" onPress={() => needMe(() => router.push('/list-stay'), me)} />
        <SignButton quiet label={waiting ? `My Stays (${waiting})` : 'My Stays'} onPress={() => needMe(() => router.push('/my-stays'), me)} />
      </SideBySide>
      <Pressable accessibilityRole="button" onPress={() => setPanel('safety')} style={({ pressed }) => [styles.safe, pressed && { opacity: 0.7 }]}>
        <Ionicons name="shield-checkmark-outline" size={24} color={Colors.leaf} />
        <Text style={styles.safeText}>Before you pay anyone, read this</Text>
        <Ionicons name="chevron-forward" size={20} color={Colors.textSoft} />
      </Pressable>
      <View style={wide ? styles.grid : null}>
        {found.map((stay) => (
          <StayCard key={stay.id} stay={stay} wide={wide} />
        ))}
      </View>
      {found.length ? (
        <Words>That’s all of them. Every listing is written by its owner.</Words>
      ) : (
        <View style={{ gap: 14 }}>
          <Text style={styles.none}>{all.length ? 'Nothing fits' : 'No weeks up yet'}</Text>
          <Words>{all.length ? 'Take away a filter, or try another place.' : 'Do you own one? Yours can be the first.'}</Words>
          {all.length ? (
            <SideBySide>
              <SignButton quiet label="Clear the search" onPress={() => setWish(NO_WISH)} />
            </SideBySide>
          ) : null}
        </View>
      )}
      {panel === 'safety' ? <SafetySheet onClose={() => setPanel(undefined)} /> : null}
      {panel === 'filters' ? (
        <Sheet title="Filters" onClose={() => setPanel(undefined)}>
          <Text style={[styles.label, { marginTop: 0 }]}>Room for at least</Text>
          <SideBySide>
            {[2, 4, 6, 8].map((sleeps) => (
              <Chip key={sleeps} label={String(sleeps)} on={wish.sleeps === sleeps} onPress={() => change({ sleeps: wish.sleeps === sleeps ? undefined : sleeps })} />
            ))}
          </SideBySide>
          <Text style={styles.label}>Asking price up to</Text>
          <SideBySide>
            {PRICES.map((most) => (
              <Chip key={most} label={`R${most / 1000}k`} on={wish.most === most} onPress={() => change({ most: wish.most === most ? undefined : most })} />
            ))}
          </SideBySide>
          <Text style={styles.label}>Month</Text>
          <SideBySide across={4}>
            {MONTHS.map((name, index) => {
              const on = wish.months?.includes(index + 1);
              return <Chip key={name} label={name} on={on} onPress={() => change({ months: on ? wish.months?.filter((one) => one !== index + 1) : [...(wish.months ?? []), index + 1] })} />;
            })}
          </SideBySide>
          <Text style={styles.label}>Show first</Text>
          <SideBySide>
            <Chip label="Newest" on={wish.order === 'new'} onPress={() => change({ order: 'new' })} />
            <Chip label="Cheapest" on={wish.order === 'cheap'} onPress={() => change({ order: 'cheap' })} />
            <Chip label="Biggest" on={wish.order === 'big'} onPress={() => change({ order: 'big' })} />
          </SideBySide>
          <View style={{ marginTop: 26 }}>
            <SideBySide>
              <SignButton quiet label="Clear" onPress={() => setWish({ ...NO_WISH, words: wish.words, area: wish.area })} />
              <SignButton label={`Show ${findStays(all, wish).length}`} onPress={() => setPanel(undefined)} />
            </SideBySide>
          </View>
        </Sheet>
      ) : null}
    </Scene>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 54, borderRadius: 16, paddingLeft: 16, backgroundColor: Colors.panel, maxWidth: 640 },
  input: { flex: 1, minWidth: 0, height: 52, paddingTop: 4, fontFamily: Fonts.body, fontSize: 17, color: Colors.text },
  filter: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center' },
  safe: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, marginTop: 10, marginBottom: Spacing.md, maxWidth: 560 },
  safeText: { flex: 1, fontFamily: Fonts.medium, fontSize: 16.5, lineHeight: 22, color: Colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: '2.7%' as unknown as number },
  none: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 28, color: Colors.text },
  label: { marginTop: 22, marginBottom: 10, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
});
