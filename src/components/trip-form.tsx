// The panel where you name a trip and choose its days. Used for a new trip and to change one.
import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Chip, SideBySide, SignButton } from '@/components/buttons';
import { Calendar } from '@/components/calendar';
import { Sheet } from '@/components/sheet';
import { Colors, Fonts, NoRing, Spacing } from '@/constants/theme';
import { sightings } from '@/lib/sightings';
import { changeTrip, dayKey, newTrip, rangeText, type Trip } from '@/lib/trips';

type Props = {
  trip?: Trip;
  dates?: { from: string; to: string };
  onClose: () => void;
  onDone: (id: string) => void;
};

export function TripForm({ trip, dates, onClose, onDone }: Props) {
  const [title, setTitle] = useState(trip?.title ?? '');
  const [from, setFrom] = useState(trip ? trip.from : dates?.from);
  const [to, setTo] = useState(trip ? trip.to : dates?.to);
  const [chosen, setChosen] = useState(Boolean(from));
  const seen = sightings.use();
  const marks = useMemo(() => new Set(seen.map((item) => dayKey(item.at))), [seen]);
  const missing = chosen && !from;

  function save() {
    const part = {
      title: title.trim() || 'Our Kruger trip',
      from: chosen ? from : undefined,
      to: chosen ? (to ?? from) : undefined,
    };
    if (trip) changeTrip(trip.id, part);
    onDone(trip?.id ?? newTrip(part));
  }

  return (
    <Sheet title={trip ? 'Change this trip' : 'New trip'} onClose={onClose}>
      <Text style={styles.label}>What is it called?</Text>
      <TextInput
        accessibilityLabel="Name of the trip"
        value={title}
        onChangeText={setTitle}
        placeholder="Our Kruger trip"
        placeholderTextColor={Colors.textSoft}
        style={[styles.input, NoRing]}
      />
      <Text style={styles.label}>Which days?</Text>
      <View style={styles.chips}><SideBySide>
        <Chip label="Use the dates of my photos" on={!chosen} onPress={() => setChosen(false)} />
        <Chip label="Choose the days" on={chosen} onPress={() => setChosen(true)} />
      </SideBySide></View>
      {chosen ? (
        <>
          <Text style={styles.hint}>
            {!from
              ? 'Tap the first day.'
              : !to
                ? `From ${rangeText(from, from)}. Now tap the last day.`
                : `${rangeText(from, to)}. Tap a day to start again.`}
          </Text>
          <Calendar
            range
            from={from}
            to={to}
            marks={marks}
            onChange={(first, last) => {
              setFrom(first);
              setTo(last);
            }}
          />
          {marks.size ? <Text style={styles.hint}>A dot is a day with sightings.</Text> : null}
        </>
      ) : (
        <Text style={styles.hint}>Add your photos, and the app works out the days from when they were taken.</Text>
      )}
      <View style={styles.button}>
        <SignButton wide disabled={missing} label={missing ? 'Tap the first day' : trip ? 'Save' : 'Make this trip'} onPress={save} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  label: { marginTop: Spacing.sm, marginBottom: 10, fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, color: Colors.text },
  input: {
    minHeight: 52,
    marginBottom: Spacing.md,
    borderRadius: 14,
    paddingHorizontal: Spacing.md,
    paddingTop: 14,
    paddingBottom: 11,
    backgroundColor: 'rgba(255,255,255,0.1)',
    fontFamily: Fonts.body,
    fontSize: 18,
    color: Colors.text,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hint: { marginVertical: 14, fontFamily: Fonts.body, fontSize: 16, lineHeight: 22, color: Colors.textSoft },
  button: { marginTop: Spacing.md },
});
