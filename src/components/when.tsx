// Choose when you saw something: the day, then the time.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { RoundButton, SideBySide, SignButton } from '@/components/buttons';
import { Calendar } from '@/components/calendar';
import { Sheet } from '@/components/sheet';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { clock } from '@/lib/sightings';
import { dayKey, dayText } from '@/lib/trips';

export const whenText = (at: number) => `${dayText(dayKey(at))}, ${clock(at)}`;

export function When({ at, title = 'When did you see it?', onChange, onClose }: { title?: string; at?: number; onChange: (at?: number) => void; onClose: () => void }) {
  const [time, setTime] = useState(() => at ?? Date.now());
  const [now] = useState(() => Date.now());
  const late = time > now + 60000;
  const move = (minutes: number) => {
    const next = new Date(time);
    // To the nearest five minutes, which is as well as anyone remembers.
    next.setMinutes(Math.round(next.getMinutes() / 5) * 5 + minutes, 0, 0);
    setTime(next.getTime());
  };
  return (
    <Sheet title={title} onClose={onClose}>
      <Calendar
        from={dayKey(time)}
        onChange={(day) => {
          const [year, month, date] = day.split('-').map(Number);
          const next = new Date(time);
          next.setFullYear(year, month - 1, date);
          setTime(next.getTime());
        }}
      />
      <View style={styles.row}>
        <Step label="Hour" less={() => move(-60)} more={() => move(60)} />
        <Text style={styles.time}>{clock(time)}</Text>
        <Step label="5 minutes" less={() => move(-5)} more={() => move(5)} />
      </View>
      <View style={styles.buttons}><SideBySide>
        <SignButton
          wide
          disabled={late}
          label={late ? 'That’s still to come' : `Use ${whenText(time)}`}
          onPress={() => {
            onChange(time);
            onClose();
          }}
        />
        <SignButton
          wide
          quiet
          label="Just now"
          onPress={() => {
            onChange(undefined);
            onClose();
          }}
        />
      </SideBySide></View>
    </Sheet>
  );
}

function Step({ label, less, more }: { label: string; less: () => void; more: () => void }) {
  return (
    <View style={styles.step}>
      <View style={styles.pair}>
        <RoundButton icon="remove" label={`${label} earlier`} onPress={less} />
        <RoundButton icon="add" label={`${label} later`} onPress={more} />
      </View>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing.lg },
  time: { fontFamily: Fonts.display, fontSize: 36, lineHeight: 46, letterSpacing: -1, color: Colors.sign, fontVariant: ['tabular-nums'] },
  step: { alignItems: 'center', gap: 6 },
  pair: { flexDirection: 'row', gap: 8 },
  label: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 18, color: Colors.textSoft },
  buttons: { gap: 10, marginTop: Spacing.lg },
});
