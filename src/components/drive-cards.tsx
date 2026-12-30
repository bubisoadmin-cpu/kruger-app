// The cards on the map while you choose a way somewhere, and while you drive it.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { RoundButton, SignButton, SmallButton } from '@/components/buttons';
import { Glass } from '@/components/glass';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import type { SavedDrive } from '@/lib/drive';
import type { Found } from '@/lib/find';
import { atMinute, duration, gateTimes } from '@/lib/gates';
import type { Guide } from '@/lib/guide';
import type { Drive, Leg, Turn, Way } from '@/lib/route';
import { useSettings } from '@/lib/settings';
import { useFar, useNear } from '@/lib/units';

const ARROWS: Record<Turn, ComponentProps<typeof Ionicons>['name']> = {
  left: 'arrow-back',
  right: 'arrow-forward',
  on: 'arrow-up',
};
const roadName = (leg: Leg) => leg.road || 'a road without a number';
const turnWords = (leg: Leg, first?: boolean) =>
  first ? `Start on ${roadName(leg)}` : leg.turn === 'on' ? `Straight on, ${roadName(leg)}` : `Turn ${leg.turn} onto ${roadName(leg)}`;

export function Turns({ drive }: { drive: Drive }) {
  const far = useFar();
  return (
    <View>
      {drive.legs.map((leg, i) => (
        <View key={i} style={styles.turn}>
          <View style={styles.arrow}>
            <Ionicons name={i ? ARROWS[leg.turn] : 'flag'} size={18} color={Colors.sign} />
          </View>
          <Text style={styles.turnWords}>{turnWords(leg, !i)}</Text>
          <Text style={styles.text}>
            {leg.tar ? 'tar' : 'gravel'}, {far(leg.km)}
          </Text>
        </View>
      ))}
    </View>
  );
}

// When you would get there, and whether that is before the gates close.
function useArrival(minutes: number, to: Found, now: number, home?: { name: string; minutes: number }) {
  const { spare } = useSettings();
  const gate = gateTimes(to.kind === 'gate' ? 'entrance' : 'camp', now);
  const stay = ['camp', 'small', 'gate'].includes(to.kind);
  if (!gate.isOpen)
    return { bad: true, words: `The gates are closed now. Leave at ${gate.open} when they open, and arrive about ${atMinute(gate.opens + minutes)}.` };
  const there = gate.minutes + minutes;
  if (there > gate.closes)
    return { bad: true, words: `Too far for today. The gates close at ${gate.close}, before you’d get there. Go tomorrow from ${gate.open}.` };
  if (stay)
    return there > gate.closes - spare
      ? { bad: true, words: `Arrive about ${atMinute(there)}. That’s very close to ${gate.close}, when the gates close. Leave now.` }
      : { bad: false, words: `Arrive about ${atMinute(there)}, before the gates close at ${gate.close}.` };
  if (!home) return { bad: false, words: `Arrive about ${atMinute(there)}. Be in a camp or out of the park by ${gate.close}.` };
  const turnBack = gate.closes - home.minutes - spare;
  if (there > turnBack)
    return { bad: true, words: `Too late to go there and still reach a camp before the gates close at ${gate.close}. ${home.name} is ${duration(home.minutes)} from there.` };
  return { bad: false, words: `Arrive about ${atMinute(there)}. Leave there by ${atMinute(turnBack)} to reach ${home.name} before the gates close at ${gate.close}.` };
}

type WayProps = {
  to: Found;
  from: string;
  ways: Way[];
  chosen: number;
  now: number;
  home?: { name: string; minutes: number };
  onChoose: (index: number) => void;
  onFrom: () => void;
  onStart: () => void;
  onClose: () => void;
};

export function WayCard({ to, from, ways, chosen, now, home, onChoose, onFrom, onStart, onClose }: WayProps) {
  const far = useFar();
  const [turns, setTurns] = useState(false);
  const way = ways[chosen];
  const arrival = useArrival(way.minutes, to, now, home);
  return (
    <>
      <View style={styles.head}>
        <View style={styles.words}>
          <Text accessibilityRole="header" style={styles.title}>
            To {to.name}
          </Text>
          <View style={styles.fromRow}>
            <Text numberOfLines={2} style={[styles.text, { flexShrink: 1 }]}>
              From {from}
            </Text>
            <SmallButton label="Change" spoken={`Starting from ${from}. Change`} onPress={onFrom} />
          </View>
        </View>
        <RoundButton icon="close" label="Close" onPress={onClose} />
      </View>
      <View style={styles.ways}>
        {ways.map((one, index) => (
          <Pressable
            key={one.label}
            accessibilityRole="button"
            accessibilityState={{ selected: index === chosen }}
            disabled={ways.length === 1}
            onPress={() => onChoose(index)}
            style={[styles.way, index === chosen && ways.length > 1 && styles.wayOn]}>
            <Text style={styles.label}>{one.label}</Text>
            <Text style={styles.big}>{duration(one.minutes)}</Text>
            <Text style={styles.text}>
              {far(one.km)}
              {one.gravelKm > 0.5 ? `, ${far(one.gravelKm)} gravel` : ', all tar'}
            </Text>
          </Pressable>
        ))}
      </View>
      {turns ? (
        <ScrollView style={styles.scroll}>
          <Turns drive={way} />
          <Text style={[styles.text, styles.note]}>
            The time leaves room for slowing down to look. Without any stops, at the speed limit (50 km/h on tar, 40 on gravel), it is {duration(way.least)}.
          </Text>
        </ScrollView>
      ) : (
        <View style={[styles.arrive, arrival.bad && styles.warn]}>
          <Ionicons name={arrival.bad ? 'warning' : 'time-outline'} size={20} color={arrival.bad ? '#FFB38A' : Colors.sign} />
          <Text style={[styles.text, styles.words, arrival.bad && styles.warnText]}>{arrival.words}</Text>
        </View>
      )}
      <View style={styles.buttons}>
        <View style={styles.words}>
          <SignButton wide icon="navigate" label="Start drive" onPress={onStart} />
        </View>
        <SignButton quiet label={turns ? 'Hide turns' : 'Turns'} onPress={() => setTurns(!turns)} />
      </View>
    </>
  );
}

// At the top while driving: the next turn, big enough to read at a glance.
export function NextTurn({ guide, drive, style }: { guide: Guide; drive: SavedDrive; style: object }) {
  const near = useNear();
  const { progress, arrived } = guide;
  const { next } = progress;
  const end = drive.to ?? drive.from;
  return (
    <Glass strong radius={24} style={[styles.next, style]}>
      <View style={styles.nextArrow}>
        <Ionicons name={arrived ? 'checkmark' : progress.off ? 'alert' : next ? ARROWS[next.turn] : 'flag'} size={32} color={Colors.ink} />
      </View>
      <View style={styles.words}>
        {arrived ? (
          <Text style={styles.nextWords}>You’re at {end}</Text>
        ) : progress.off ? (
          <>
            <Text style={styles.nextWords}>You’ve left the route</Text>
            <Text style={styles.text}>The yellow line shows where to join it again.</Text>
          </>
        ) : (
          <>
            <Text style={styles.nextFar}>{near(next ? next.inKm : progress.leftKm)}</Text>
            <Text style={styles.nextWords}>{next ? turnWords(next) : `Then you’re at ${end}`}</Text>
          </>
        )}
      </View>
    </Glass>
  );
}

export function DrivingCard({ guide, drive, now, onEnd }: { guide: Guide; drive: SavedDrive; now: number; onEnd: () => void }) {
  const far = useFar();
  const { progress, arrived } = guide;
  const gate = gateTimes('camp', now);
  const late = gate.isOpen && gate.left < progress.leftMinutes;
  return (
    <View style={styles.head}>
      <View style={styles.words}>
        <Text style={styles.title}>{arrived ? 'You’re there' : `${duration(progress.leftMinutes)} to go`}</Text>
        <Text style={[styles.text, late && styles.warnText]}>
          {arrived
            ? 'Enjoy it.'
            : late
              ? `The gates close at ${gate.close}, before you get there. Go to the nearest camp.`
              : `${far(progress.leftKm)}, arrive about ${atMinute(gate.minutes + progress.leftMinutes)}`}
        </Text>
        {drive.goal ? null : <Text style={styles.text}>{drive.backBy}</Text>}
      </View>
      <SignButton quiet={!arrived} label={arrived ? 'Done' : 'End'} onPress={onEnd} />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  words: { flex: 1 },
  title: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 27, letterSpacing: -0.4, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
  fromRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ways: { flexDirection: 'row', gap: 10, marginTop: 12 },
  way: { flex: 1, borderRadius: 18, borderWidth: 2, borderColor: 'transparent', paddingHorizontal: 14, paddingTop: 11, paddingBottom: 9, backgroundColor: 'rgba(255,255,255,0.08)' },
  wayOn: { borderColor: Colors.sign },
  label: { fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, color: Colors.text },
  big: { fontFamily: Fonts.display, fontSize: 25, lineHeight: 32, letterSpacing: -0.7, color: Colors.sign },
  arrive: { flexDirection: 'row', gap: 10, marginTop: 12, paddingHorizontal: 4 },
  warn: { borderRadius: 14, padding: 12, backgroundColor: 'rgba(190,70,30,0.35)' },
  warnText: { color: '#FFE3D3' },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 14 },
  scroll: { maxHeight: 230, marginTop: 10 },
  turn: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 },
  arrow: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  turnWords: { flex: 1, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 21, color: Colors.text },
  note: { marginTop: 8 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  nextArrow: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.sign },
  nextFar: { fontFamily: Fonts.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.8, color: Colors.sign },
  nextWords: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 24, letterSpacing: -0.3, color: Colors.text },
});
