// The Stays tab: weeks in the bush that owners sell themselves.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Avatar, TopCorner } from '@/components/avatar';
import { Chip, RoundButton, SideBySide, SignButton } from '@/components/buttons';
import { Words } from '@/components/page';
import { Scene } from '@/components/scene';
import { Sheet } from '@/components/sheet';
import { needMe } from '@/components/social/parts';
import { SafetySheet, StayPost } from '@/components/stays/parts';
import { Colors, Fonts, NoRing, Spacing } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { AREAS, findStays, NO_WISH, unread, useStays, useTalks, type Wish } from '@/lib/stays';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PRICES = [20000, 40000, 60000, 100000];

export default function StaysScreen() {
  const me = useMe();
  const all = useStays().filter((stay) => stay.state === 'live');
  const [wish, setWish] = useState<Wish>(NO_WISH);
  const [panel, setPanel] = useState<'filters' | 'safety'>();
  const [limit, setLimit] = useState(8);
  const later = useDeferredValue(wish);
  const found = useMemo(() => findStays(all, later), [all, later]);
  const waiting = useTalks().filter((talk) => me && unread(talk, me.id)).length;
  const change = (part: Partial<Wish>) => setWish((old) => ({ ...old, ...part }));
  const filters = [wish.area, wish.sleeps, wish.most, wish.months?.length].filter(Boolean).length;

  if (me?.child)
    return (
      <Scene scene="memories" tiny title="Stays" corner={<TopCorner />}>
        <Words>Buying and selling is for grown-ups, so Stays is closed on a child’s profile.</Words>
      </Scene>
    );

  return (
    <Scene scene="memories" tiny title="Stays" corner={<TopCorner />} onEnd={() => setLimit((old) => (old < found.length ? old + 8 : old))}>
      <View style={styles.feed}>
        <View style={styles.write}>
          <Pressable accessibilityRole="button" accessibilityLabel="Sell my week" onPress={() => needMe(() => router.push('/list-stay'), me)} style={({ pressed }) => [styles.compose, pressed && { opacity: 0.7 }]}>
            <Avatar picture={me?.picture} photo={me?.photo} size={44} />
            <Text style={styles.composeText}>Sell your week here</Text>
          </Pressable>
          <View>
            <RoundButton icon="file-tray-full-outline" label={waiting ? `My Stays, ${waiting} new` : 'My Stays'} onPress={() => needMe(() => router.push('/my-stays'), me)} />
            {waiting ? <View style={styles.dot} /> : null}
          </View>
        </View>
        <View style={styles.search}>
          <Ionicons name="search" size={20} color={Colors.textSoft} />
          <TextInput accessibilityLabel="Search stays" value={wish.words} onChangeText={(words) => change({ words })} placeholder="A resort, a place or a month" placeholderTextColor={Colors.textSoft} autoCorrect={false} style={[styles.input, NoRing]} />
          <Pressable accessibilityRole="button" accessibilityLabel={filters ? `Filters, ${filters} on` : 'Filters'} onPress={() => setPanel('filters')} style={styles.filter}>
            <Ionicons name="options-outline" size={23} color={filters ? Colors.sign : Colors.text} />
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" onPress={() => setPanel('safety')} style={({ pressed }) => [styles.safe, pressed && { opacity: 0.7 }]}>
          <Ionicons name="shield-checkmark-outline" size={20} color={Colors.leaf} />
          <Text style={styles.safeText}>Before you pay anyone, read this</Text>
        </Pressable>
        {found.slice(0, limit).map((stay) => (
          <StayPost key={stay.id} stay={stay} />
        ))}
      {found.length > limit ? null : found.length ? (
        <Words>That’s all of them. Owners write their own listings.</Words>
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
      </View>
      {panel === 'safety' ? <SafetySheet onClose={() => setPanel(undefined)} /> : null}
      {panel === 'filters' ? (
        <Sheet title="Filters" onClose={() => setPanel(undefined)}>
          <Text style={[styles.label, { marginTop: 0 }]}>Where</Text>
          <SideBySide across={2}>
            {AREAS.slice(0, 4).map((area) => (
              <Chip key={area} label={area} on={wish.area === area} onPress={() => change({ area: wish.area === area ? undefined : area })} />
            ))}
          </SideBySide>
          <Text style={styles.label}>Room for at least</Text>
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
              <SignButton quiet label="Clear" onPress={() => setWish({ ...NO_WISH, words: wish.words })} />
              <SignButton label={`Show ${findStays(all, wish).length}`} onPress={() => setPanel(undefined)} />
            </SideBySide>
          </View>
        </Sheet>
      ) : null}
    </Scene>
  );
}

const styles = StyleSheet.create({
  feed: { width: '100%', maxWidth: 600 },
  write: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  compose: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  composeText: { flex: 1, borderRadius: 24, paddingHorizontal: 18, paddingTop: 13, paddingBottom: 10, overflow: 'hidden', backgroundColor: Colors.panel, fontFamily: Fonts.body, fontSize: 16.5, lineHeight: 22, color: Colors.text },
  dot: { position: 'absolute', right: 1, top: 1, width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.sign },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, borderRadius: 25, paddingLeft: 18, backgroundColor: Colors.panel },
  input: { flex: 1, minWidth: 0, height: 48, paddingTop: 4, fontFamily: Fonts.body, fontSize: 16.5, color: Colors.text },
  filter: { width: 52, height: 50, alignItems: 'center', justifyContent: 'center' },
  safe: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 48, marginTop: 6, marginBottom: Spacing.md },
  safeText: { fontFamily: Fonts.medium, fontSize: 15.5, lineHeight: 21, paddingTop: 2, color: Colors.textSoft },
  none: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 28, color: Colors.text },
  label: { marginTop: 22, marginBottom: 10, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
});
