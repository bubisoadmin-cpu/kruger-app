// The park passport: a stamp for every camp, gate and picnic site you have been to.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SideBySide, SignButton } from '@/components/buttons';
import { tell } from '@/components/message';
import { Bar, Heading, Page, Words } from '@/components/page';
import { toast } from '@/components/toast';
import { RULES } from '@/constants/rules';
import { Colors, Fonts } from '@/constants/theme';
import { toMap } from '@/lib/geo';
import { whereAmI } from '@/lib/location';
import { nearestStop, REGIONS, regionOf, stamped, STOPS, useRewards } from '@/lib/rewards';
import { dateText } from '@/lib/dates';

const KIND: Record<string, string> = { camp: 'Rest camp', small: 'Small camp', gate: 'Gate', picnic: 'Picnic site' };
const date = (at: number) => dateText(at, { day: 'numeric', month: 'short', year: 'numeric' });
const short = (name: string) => name.replace(/ (Gate|camp|picnic site)$/, '');

export default function PassportScreen() {
  const { stamps } = useRewards();
  const [busy, setBusy] = useState(false);

  async function here() {
    setBusy(true);
    const where = await whereAmI();
    setBusy(false);
    if (!where.fix) return tell('Can’t see where you are', where.problem);
    const stop = nearestStop(toMap(where.fix.latitude, where.fix.longitude));
    if (!stop) return tell('No stamp here', 'You get one at a camp, gate or picnic site. Try again when you’re parked there.');
    if (stamps.has(stop.name)) return tell(`You have ${stop.name} already`, 'One stamp for each place.');
    stamped.set((old) => [{ place: stop.name, at: Date.now() }, ...old]);
    toast(`${stop.name} stamped. You earned ${RULES.points.stamp} points`);
  }

  return (
    <Page title="Park passport" intro="A stamp for every camp, gate and picnic site you visit. You get them by yourself when you record your drive, or tap the button when you’re there. No signal needed.">
      <View style={styles.button}>
        <SideBySide>
          <SignButton icon="ribbon-outline" disabled={busy} label={busy ? 'Looking…' : 'Stamp where I am'} onPress={here} />
        </SideBySide>
      </View>
      {REGIONS.map((region) => {
        const all = STOPS.filter((place) => regionOf(place) === region.id);
        const have = all.filter((place) => stamps.has(place.name)).length;
        const goal = Math.min(8, all.length);
        return (
          <View key={region.id}>
            <Heading>{region.name}</Heading>
            <Words>
              {region.text}. {have >= goal ? 'You earned the badge for this part of the park.' : `${goal - have} more for its badge.`}
            </Words>
            <View style={{ marginTop: 12, marginBottom: 16 }}>
              <Bar part={have / goal} />
            </View>
            <View style={styles.page}>
              {all.map((place, index) => {
                const at = stamps.get(place.name);
                return (
                  <Pressable key={place.name} accessible accessibilityLabel={`${place.name}, ${KIND[place.kind]}. ${at ? `Stamped ${date(at)}` : 'No stamp yet'}`} style={styles.cell}>
                    <View style={[styles.stamp, at ? [styles.inked, { transform: [{ rotate: `${((index * 37) % 13) - 6}deg` }] }] : null]}>
                      <Text numberOfLines={2} adjustsFontSizeToFit style={[styles.name, at ? styles.nameInked : null]}>
                        {short(place.name)}
                      </Text>
                      <Text style={[styles.kind, at ? styles.nameInked : null]}>{at ? date(at) : KIND[place.kind]}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </Page>
  );
}

const styles = StyleSheet.create({
  button: { marginTop: 18 },
  page: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, columnGap: 10 },
  cell: { width: '30%', flexGrow: 1, maxWidth: '33%' },
  stamp: { minHeight: 88, alignItems: 'center', justifyContent: 'center', borderRadius: 14, padding: 7, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(255,232,210,0.22)' },
  inked: { borderStyle: 'solid', borderWidth: 2.5, borderColor: Colors.leaf, backgroundColor: 'rgba(169,207,139,0.09)' },
  name: { textAlign: 'center', fontFamily: Fonts.bold, fontSize: 14.5, lineHeight: 18, color: Colors.textSoft },
  nameInked: { color: Colors.leaf },
  kind: { marginTop: 2, textAlign: 'center', fontFamily: Fonts.body, fontSize: 12.5, lineHeight: 16, color: Colors.textSoft },
});
