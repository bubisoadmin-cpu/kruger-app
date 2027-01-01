// A month to tap days in: one day, or a first and a last day.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RoundButton } from '@/components/buttons';
import { Colors, Fonts } from '@/constants/theme';
import { dayKey, dayText } from '@/lib/trips';
import { dateText } from '@/lib/dates';

type Props = {
  from?: string;
  to?: string;
  range?: boolean;
  marks?: Set<string>; // days with something on them get a dot
  onChange: (from: string, to?: string) => void;
};

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function Calendar({ from, to, range, marks, onChange }: Props) {
  const [today] = useState(() => dayKey(Date.now()));
  const [shown, setShown] = useState(() => (from ?? today).slice(0, 7));
  const [year, month] = shown.split('-').map(Number);
  const first = new Date(year, month - 1, 1, 12);
  const blank = (first.getDay() + 6) % 7;
  const count = new Date(year, month, 0, 12).getDate();
  const turn = (step: number) => setShown(dayKey(new Date(year, month - 1 + step, 1, 12).getTime()).slice(0, 7));
  const end = to ?? from;

  const tap = (key: string) => {
    if (!range) return onChange(key);
    // The first tap is the first day. The next one is the last day, unless it's earlier.
    if (from && !to && key >= from) return onChange(from, key);
    onChange(key);
  };

  return (
    <View>
      <View style={styles.bar}>
        <RoundButton icon="chevron-back" label="Earlier month" onPress={() => turn(-1)} />
        <Text style={styles.month}>{dateText(first, { month: 'long', year: 'numeric' })}</Text>
        <RoundButton icon="chevron-forward" label="Later month" onPress={() => turn(1)} />
      </View>
      <View style={styles.grid}>
        {DAYS.map((day) => (
          <Text key={day} style={[styles.cell, styles.head]}>
            {day}
          </Text>
        ))}
        {Array.from({ length: blank }, (_, index) => (
          <View key={`blank${index}`} style={styles.cell} />
        ))}
        {Array.from({ length: count }, (_, index) => {
          const key = `${shown}-${String(index + 1).padStart(2, '0')}`;
          const edge = key === from || key === end;
          const inside = Boolean(from && end && key > from && key < end);
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={dayText(key, true)}
              accessibilityState={{ selected: edge || inside }}
              onPress={() => tap(key)}
              style={styles.cell}>
              <View style={[styles.day, inside && styles.inside, edge && styles.edge, key === today && !edge && styles.today]}>
                <Text style={[styles.number, edge && { color: Colors.ink }]}>{index + 1}</Text>
                {marks?.has(key) ? <View style={[styles.mark, edge && { backgroundColor: Colors.ink }]} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  month: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, color: Colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  cell: { width: '14.28%', alignItems: 'center', justifyContent: 'center', paddingVertical: 1 },
  head: { paddingBottom: 6, textAlign: 'center', fontFamily: Fonts.medium, fontSize: 14, lineHeight: 19, color: Colors.textSoft },
  day: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  inside: { backgroundColor: 'rgba(255,200,61,0.24)' },
  edge: { backgroundColor: Colors.sign },
  today: { borderWidth: 1.5, borderColor: Colors.sign },
  number: { fontFamily: Fonts.medium, fontSize: 17, lineHeight: 22, paddingTop: 3, color: Colors.text },
  mark: { position: 'absolute', bottom: 5, width: 5, height: 5, borderRadius: 3, backgroundColor: Colors.sign },
});
