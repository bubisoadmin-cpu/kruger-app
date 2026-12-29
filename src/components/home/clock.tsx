// The big clock on the home screen: how long until the gates close, with the sun moving across the day.
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { nextGate } from '@/lib/gates';

export function Clock() {
  const { width, wide } = useLayout();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const gate = nextGate(now);
  const whole = Math.max(0, Math.floor(gate.left));
  const hours = Math.floor(whole / 60);
  const parts: [number, string][] = hours ? [[hours, 'h'], [whole % 60, 'min']] : [[whole, 'min']];
  const size = wide ? 104 : Math.min(76, (width - 40) / 4.7);
  const sun = `${Math.max(0, Math.min(1, gate.part)) * 100}%` as const;

  return (
    <View style={wide ? styles.wide : null}>
      <Text style={styles.label}>{gate.label}</Text>
      <Text accessibilityLabel={parts.map(([number, unit]) => `${number} ${unit === 'h' ? 'hours' : 'minutes'}`).join(' ')} style={[styles.time, { fontSize: size, lineHeight: size * 1.06 }]}>
        {parts.map(([number, unit], index) => (
          <Text key={unit}>
            {index ? ' ' : ''}
            {number}
            <Text style={{ fontFamily: Fonts.bold, fontSize: size * 0.46, letterSpacing: 0 }}> {unit}</Text>
          </Text>
        ))}
      </Text>
      <Text style={styles.text}>{gate.text}</Text>
      <View style={styles.bar}>
        <LinearGradient colors={['#FFB45C', '#FFF1D2']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.done, { width: sun }]} />
        <View style={[styles.sun, { left: sun, opacity: gate.open ? 1 : 0.4 }]} />
      </View>
      <View style={styles.ends}>
        <Text style={styles.end}>{gate.camp.open} camps open</Text>
        <Text style={styles.end}>{gate.camp.close} gates close</Text>
      </View>
    </View>
  );
}

const shade = { textShadowColor: 'rgba(10,8,12,0.5)', textShadowRadius: 14 };

const styles = StyleSheet.create({
  wide: { width: 520 },
  label: { fontFamily: Fonts.medium, fontSize: 19, lineHeight: 26, color: Colors.text, ...shade },
  time: { fontFamily: Fonts.display, letterSpacing: -2.4, marginTop: 2, marginBottom: -8, color: Colors.text, fontVariant: ['tabular-nums'], ...shade },
  text: { fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text, ...shade },
  bar: { height: 6, borderRadius: 3, marginTop: 16, marginHorizontal: 1, backgroundColor: 'rgba(255,255,255,0.32)' },
  done: { height: 6, borderRadius: 3 },
  sun: {
    position: 'absolute',
    top: -7,
    width: 20,
    height: 20,
    marginLeft: -10,
    borderRadius: 10,
    backgroundColor: '#FFF3D0',
    boxShadow: '0 0 18px 5px rgba(255,205,110,0.75)',
  },
  ends: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  end: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 19, color: Colors.text, ...shade },
});
