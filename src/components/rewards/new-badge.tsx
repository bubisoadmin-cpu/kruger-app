// Says so when you earn a badge or a new tier: a card near the bottom that goes away by itself.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { metalName } from '@/components/rewards/badges';
import { Medal } from '@/components/rewards/medal';
import { RULES } from '@/constants/rules';
import { Colors, Fonts } from '@/constants/theme';
import { changePerson, useMe } from '@/lib/accounts';
import { buzz } from '@/lib/buzz';
import { isSpecial, metalOf, tierOf, useRewards, type Badge } from '@/lib/rewards';
import { getSettings } from '@/lib/settings';
import { createStore } from '@/lib/store';

const told = createStore<Record<string, number> | null>('badges-told', null);

export function NewBadge() {
  const insets = useSafeAreaInsets();
  const me = useMe();
  const { badges, level } = useRewards(me?.id);
  // Keeps the rank with the account, so it can stand next to the username.
  const { id, rank } = me ?? {};
  useEffect(() => {
    if (!id || rank === level.number) return;
    const timer = setTimeout(() => changePerson(id, { rank: level.number }), 900);
    return () => clearTimeout(timer);
  }, [id, rank, level.number]);
  const before = told.use();
  const [shown, setShown] = useState<Badge>();

  useEffect(() => {
    let stop = false;
    // A moment later, so it never comes in the way of what you were doing.
    const timer = setTimeout(async () => {
      await told.settled();
      if (stop) return;
      const old = told.get();
      const fresh = badges.filter((one) => tierOf(one) > (old?.[one.id] ?? 0));
      if (!fresh.length) return;
      told.set({ ...old, ...Object.fromEntries(fresh.map((one) => [one.id, tierOf(one)])) });
      // Many at once means older things were just read in, like the sample trips.
      if (fresh.length > 3 || !getSettings().badges) return;
      buzz();
      setShown([...fresh].sort((a, b) => tierOf(b) - tierOf(a))[0]);
    }, 1400);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [badges, before]);

  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(undefined), 5200);
    return () => clearTimeout(timer);
  }, [shown]);

  if (!shown) return null;
  const points = isSpecial(shown) ? RULES.points.special : RULES.points.tiers[tierOf(shown) - 1];
  return (
    <View style={[styles.place, { bottom: insets.bottom + 92 }]}>
      <Animated.View key={shown.id} entering={FadeInDown.duration(260)} exiting={FadeOutDown.duration(160)} accessibilityLiveRegion="polite">
        <Pressable accessibilityRole="button" accessibilityLabel={`New badge: ${shown.name}, ${metalName(shown)}. Open your rewards`} onPress={() => (setShown(undefined), router.push('/rewards'))} style={styles.card}>
          <Medal emblem={shown.id} tier={metalOf(shown)} size={64} />
          <View style={styles.words}>
            <Text style={styles.title}>{shown.name}</Text>
            <Text style={styles.text}>
              {metalName(shown)}, {points} points
            </Text>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 16, right: 16, alignItems: 'center', pointerEvents: 'box-none' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 22, paddingVertical: 12, paddingLeft: 14, paddingRight: 24, backgroundColor: Colors.sheet, boxShadow: '0 12px 34px rgba(0,0,0,0.5)' },
  words: { flexShrink: 1 },
  title: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, color: Colors.text },
  text: { fontFamily: Fonts.medium, fontSize: 15.5, lineHeight: 21, color: Colors.sign },
});
