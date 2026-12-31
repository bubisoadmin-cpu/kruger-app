// Badges three across. Tap one to see all five tiers, what each asks for, and where to go for it.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SideBySide, SignButton } from '@/components/buttons';
import { Bar, Heading, Words } from '@/components/page';
import { Medal } from '@/components/rewards/medal';
import { Sheet } from '@/components/sheet';
import { RULES } from '@/constants/rules';
import { Colors, Fonts } from '@/constants/theme';
import { isSpecial, metalOf, partOf, tierName, tierOf, TIERS, type Badge } from '@/lib/rewards';

export const metalName = (badge: Badge) => {
  const metal = metalOf(badge);
  return !metal ? undefined : metal === 'enamel' ? 'Special badge' : tierName(metal);
};

export function Badges({ list, theirs }: { list: Badge[]; theirs?: boolean }) {
  const [open, setOpen] = useState<Badge>();
  const best = [...list].sort((a, b) => tierOf(b) - tierOf(a) || partOf(b) - partOf(a));
  const special = best.filter(isSpecial);
  const others = best.filter((one) => !isSpecial(one));
  return (
    <View>
      <Grid list={others} theirs={theirs} onOpen={setOpen} />
      {special.length ? <Heading>Special badges</Heading> : null}
      <Grid list={special} theirs={theirs} onOpen={setOpen} />
      {open ? <BadgeSheet badge={open} theirs={theirs} onClose={() => setOpen(undefined)} /> : null}
    </View>
  );
}

function Grid({ list, theirs, onOpen }: { list: Badge[]; theirs?: boolean; onOpen: (badge: Badge) => void }) {
  return (
    <View style={styles.grid}>
      {list.map((badge) => {
        const next = badge.steps[tierOf(badge)];
        const metal = metalName(badge);
        const under = theirs ? metal : next === undefined ? (isSpecial(badge) ? 'You have it' : 'Diamond, all done') : `${badge.have} of ${next}`;
        return (
          <Pressable key={badge.id} accessibilityRole="button" accessibilityLabel={`${badge.name}. ${metal ?? 'Not yet'}. ${under}`} onPress={() => onOpen(badge)} style={({ pressed }) => [styles.badge, pressed && { opacity: 0.7 }]}>
            <Medal emblem={badge.id} tier={metalOf(badge)} size={92} part={partOf(badge)} />
            <Text numberOfLines={2} style={styles.name}>
              {badge.name}
            </Text>
            <Text numberOfLines={1} style={styles.under}>
              {under}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const number = (value: number) => (value < 1000 ? String(value) : `${Math.floor(value / 1000)} ${String(value % 1000).padStart(3, '0')}`);

export function BadgeSheet({ badge, theirs, onClose }: { badge: Badge; theirs?: boolean; onClose: () => void }) {
  const reached = tierOf(badge);
  const next = badge.steps[reached];
  const special = isSpecial(badge);
  const metal = metalOf(badge);
  return (
    <Sheet title={badge.name} onClose={onClose}>
      <View style={styles.top}>
        <Medal emblem={badge.id} tier={metal} size={148} part={partOf(badge)} />
        <Text style={styles.tier}>{metalName(badge) ?? 'Not yours yet'}</Text>
        <Text style={styles.what}>{special ? badge.what : `${badge.what.charAt(0).toUpperCase()}${badge.what.slice(1)}: ${number(badge.have)}`}</Text>
      </View>
      {next !== undefined && !theirs ? (
        <View style={styles.progress}>
          <Bar part={partOf(badge)} />
          <Words>{special ? `${badge.have} of ${next}` : `${number(next - badge.have)} more for ${TIERS[reached]}`}</Words>
        </View>
      ) : null}
      {special ? null : (
        <View style={styles.tiers}>
          {TIERS.map((tier, i) => {
            const got = i < reached;
            return (
              <View key={tier} accessible accessibilityLabel={`${tierName(tier)}: ${badge.steps[i]}. ${got ? 'Reached' : 'Not yet'}`} style={styles.row}>
                <View style={!got && { opacity: 0.45 }}>
                  <Medal emblem={badge.id} tier={tier} size={42} />
                </View>
                <Text style={[styles.rowName, !got && { color: Colors.textSoft }]}>{tierName(tier)}</Text>
                <Text style={styles.rowStep}>{number(badge.steps[i])}</Text>
                {theirs ? null : <Text style={styles.rowPoints}>+{RULES.points.tiers[i]}</Text>}
                <Ionicons name={got ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={got ? Colors.leaf : Colors.textSoft} />
              </View>
            );
          })}
        </View>
      )}
      {theirs ? null : (
        <SideBySide>
          <SignButton label={badge.go} onPress={() => (onClose(), router.push(badge.to as Href))} />
        </SideBySide>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 26 },
  badge: { width: '33.33%', alignItems: 'center', paddingHorizontal: 4 },
  name: { marginTop: 9, textAlign: 'center', fontFamily: Fonts.medium, fontSize: 15, lineHeight: 19, color: Colors.text },
  under: { marginTop: 1, textAlign: 'center', fontFamily: Fonts.body, fontSize: 14, lineHeight: 19, color: Colors.textSoft },
  top: { alignItems: 'center' },
  tier: { marginTop: 12, fontFamily: Fonts.bold, fontSize: 20, lineHeight: 26, color: Colors.text },
  what: { maxWidth: 380, textAlign: 'center', fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
  progress: { gap: 8, marginTop: 18 },
  tiers: { marginTop: 14, marginBottom: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  rowName: { flex: 1, fontFamily: Fonts.medium, fontSize: 17, lineHeight: 23, paddingTop: 2, color: Colors.text },
  rowStep: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, paddingTop: 2, color: Colors.text },
  rowPoints: { width: 52, textAlign: 'right', fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, paddingTop: 2, color: Colors.textSoft },
});
