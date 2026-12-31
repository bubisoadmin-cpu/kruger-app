// Choose when a drive starts: the day, the hour and the minutes. Only times the gates are open.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Chip, SideBySide, SignButton } from '@/components/buttons';
import { Calendar } from '@/components/calendar';
import { Sheet } from '@/components/sheet';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { atMinute, gateTimes } from '@/lib/gates';
import { useSettings } from '@/lib/settings';
import { timeText } from '@/lib/units';
import { dayText, nextDay } from '@/lib/trips';

export type Leave = { day: string; minute: number };

// The day it is in the park, whatever the phone is set to.
export const parkDay = (now = Date.now()) => new Date(now + 2 * 3600000).toISOString().slice(0, 10);
export const gatesOn = (day: string, kind: 'camp' | 'entrance') => gateTimes(kind, new Date(`${day}T10:00:00Z`).getTime());

export function leaveText({ day, minute }: Leave, today = parkDay()) {
  const name = day === today ? 'Today' : day === nextDay(today) ? 'Tomorrow' : dayText(day);
  return `${name} at ${atMinute(minute)}`;
}

type Props = { at: Leave; kind: 'camp' | 'entrance'; onChange: (at: Leave) => void; onClose: () => void };

export function LeaveTime({ at, kind, onChange, onClose }: Props) {
  const [now] = useState(() => gateTimes(kind));
  const { halfDays } = useSettings();
  const [today] = useState(() => parkDay());
  const [day, setDay] = useState(at.day);
  const [minute, setMinute] = useState(Math.floor(at.minute / 5) * 5);
  const [other, setOther] = useState(at.day > nextDay(today));
  const gate = gatesOn(day, kind);
  const possible = (value: number) => value >= gate.opens && value <= gate.closes - 60 && (day !== today || value > now.minutes - 5);
  const hours = Array.from({ length: 24 }, (_, hour) => hour).filter((hour) => possible(hour * 60) || possible(hour * 60 + 55));
  const hour = Math.floor(minute / 60);
  // When the time can't be used on this day, the nearest one that can.
  const steps = Array.from({ length: 12 }, (_, i) => hour * 60 + i * 5);
  const good = possible(minute);

  const pickHour = (next: number) => {
    const same = next * 60 + (minute % 60);
    setMinute(possible(same) ? same : (Array.from({ length: 12 }, (_, i) => next * 60 + i * 5).find(possible) ?? same));
  };

  return (
    <Sheet title="When do you leave?" onClose={onClose}>
      <View style={styles.days}><SideBySide>
        <Chip label="Today" on={!other && day === today} onPress={() => (setOther(false), setDay(today))} />
        <Chip label="Tomorrow" on={!other && day === nextDay(today)} onPress={() => (setOther(false), setDay(nextDay(today)))} />
        <Chip label="Another day" on={other} onPress={() => setOther(true)} />
      </SideBySide></View>
      {other ? (
        <View style={styles.month}>
          <Calendar from={day} onChange={(next) => next >= today && setDay(next)} />
        </View>
      ) : null}
      {hours.length ? (
        <>
          <Text style={styles.label}>Hour</Text>
          <View style={styles.grid}>
            {hours.map((one) => (
              <Cell key={one} text={halfDays ? timeText(one * 60).replace(':00', '') : String(one).padStart(2, '0')} label={halfDays ? atMinute(one * 60) : `${one} o’clock`} on={one === hour} onPress={() => pickHour(one)} />
            ))}
          </View>
          <Text style={styles.label}>Minutes</Text>
          <View style={styles.grid}>
            {steps.map((one) => (
              <Cell key={one} text={`:${String(one % 60).padStart(2, '0')}`} label={atMinute(one)} on={one === minute} off={!possible(one)} onPress={() => setMinute(one)} />
            ))}
          </View>
        </>
      ) : null}
      <Text style={styles.text}>
        {hours.length
          ? `Gates ${day === today ? 'are open' : 'open'} from ${gate.open} to ${gate.close}.${halfDays ? '' : ' These are 24-hour times: 14:00 is 2 in the afternoon.'}`
          : 'It’s too late for a drive today. Choose tomorrow.'}
      </Text>
      <SignButton
        wide
        disabled={!good || !hours.length}
        label={good ? `Leave ${leaveText({ day, minute }, today).replace(/^T/, 't')}` : 'Choose a time'}
        onPress={() => {
          onChange({ day, minute });
          onClose();
        }}
      />
    </Sheet>
  );
}

function Cell({ text, label, on, off, onPress }: { text: string; label: string; on: boolean; off?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on, disabled: off }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [styles.cell, on && styles.cellOn, off && styles.cellOff, pressed && { opacity: 0.7 }]}>
      <Text style={[styles.cellText, on && { color: Colors.ink }]}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  month: { marginTop: Spacing.md },
  label: { marginTop: Spacing.lg, marginBottom: 8, fontFamily: Fonts.bold, fontSize: 17, lineHeight: 22, color: Colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  cell: { width: '16.66%', height: 52, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: Colors.sheet, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.1)' },
  cellOn: { backgroundColor: Colors.sign },
  cellOff: { opacity: 0.3 },
  cellText: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 24, paddingTop: 3, color: Colors.text },
  text: { marginTop: Spacing.md, marginBottom: Spacing.md, fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
});
