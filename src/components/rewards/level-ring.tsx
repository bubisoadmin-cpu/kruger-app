// Your points in a ring that fills up on the way to the next level.
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Colors, Fonts } from '@/constants/theme';

export function LevelRing({ points, part, size = 116 }: { points: number; part: number; size?: number }) {
  const thick = size * 0.075;
  const r = (size - thick) / 2;
  const round = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={Colors.raised} strokeWidth={thick} />
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={Colors.sign} strokeWidth={thick} strokeLinecap="round" strokeDasharray={`${Math.max(0.01, part) * round} ${round}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </Svg>
      <View style={styles.middle}>
        <Text adjustsFontSizeToFit numberOfLines={1} maxFontSizeMultiplier={1.1} style={[styles.number, { fontSize: size * 0.27, lineHeight: size * 0.33 }]}>
          {points}
        </Text>
        <Text maxFontSizeMultiplier={1.1} style={styles.label}>
          points
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  middle: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 14 },
  number: { fontFamily: Fonts.display, letterSpacing: -1, color: Colors.text },
  label: { marginTop: -3, fontFamily: Fonts.medium, fontSize: 14, lineHeight: 18, color: Colors.textSoft },
});
