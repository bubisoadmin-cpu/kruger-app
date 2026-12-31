// The mark of someone's rank, to stand next to their username: a small coin whose metal gets richer
// with every rank, with a paw on it.
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { EMBLEMS } from '@/constants/emblems';
import { METALS } from '@/components/rewards/medal';
import { Colors, Fonts } from '@/constants/theme';
import { LEVELS } from '@/lib/levels';

const COINS = ['enamel', 'bronze', 'silver', 'gold', 'platinum', 'diamond'] as const;
const at = (rank: number) => Math.max(1, Math.min(LEVELS.length, rank));

export function RankCoin({ rank, size }: { rank: number; size: number }) {
  const [shine, metal, shade, ink] = METALS[COINS[at(rank) - 1]];
  return (
    <Svg accessibilityLabel={`Rank: ${LEVELS[at(rank) - 1].name}`} width={size} height={size} viewBox="0 0 120 120">
      <Circle cx={60} cy={60} r={56} fill={metal} stroke={shade} strokeWidth={6} />
      <Path d="M17 48A45 45 0 0 1 103 48A70 40 0 0 1 17 48Z" fill={shine} opacity={0.45} />
      <Path d={EMBLEMS.cats} fill={ink} transform="translate(24 24) scale(0.72)" />
    </Svg>
  );
}

// With its name, for a profile.
export function Rank({ rank }: { rank: number }) {
  return (
    <View style={styles.rank}>
      <RankCoin rank={rank} size={20} />
      <Text style={styles.text}>{LEVELS[at(rank) - 1].name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  rank: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 32, borderRadius: 16, paddingLeft: 7, paddingRight: 13, backgroundColor: Colors.raised },
  text: { fontFamily: Fonts.bold, fontSize: 14.5, lineHeight: 19, paddingTop: 2, color: Colors.text },
});
