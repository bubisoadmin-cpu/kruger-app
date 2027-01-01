// The drives you saved to do again, and the ones you recorded. Both can be watched on the map.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { RoundButton, SignButton } from '@/components/buttons';
import { Glass } from '@/components/glass';
import { RouteShape } from '@/components/route-shape';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { currentDrive, dropDrive, keptDrives } from '@/lib/drive';
import { duration } from '@/lib/gates';
import { removeTrail, trails, useRecording } from '@/lib/location';
import type { Point } from '@/lib/geo';
import { clock } from '@/lib/sightings';
import { useFar } from '@/lib/units';
import { dateText } from '@/lib/dates';

export function YourDrives() {
  const far = useFar();
  const kept = keptDrives.use();
  const recording = useRecording();
  const driven = trails.use().filter((trail, index) => trail.points.length > 1 && !(recording && index === 0));

  return (
    <>
      {kept.length ? <Heading text="Saved drives" /> : null}
      {kept.map((drive) => (
        <Row
          key={drive.id}
          points={drive.points}
          title={drive.to ? `${drive.from} to ${drive.to}`.replace(/^w/, 'W') : `From ${drive.from} and back`}
          text={`${far(drive.km)}, ${duration(drive.minutes)}`}
          color={Colors.sign}
          button="Open"
          onOpen={() => {
            currentDrive.set({ ...drive, backBy: `About ${duration(drive.minutes)}.` });
            router.navigate('/map');
          }}
          onRemove={() => dropDrive(drive)}
        />
      ))}
      {driven.length ? <Heading text="Drives you recorded" /> : null}
      {driven.slice(0, 20).map((trail) => (
        <Row
          key={trail.id}
          points={trail.points}
          title={dateText(trail.start, { weekday: 'long', day: 'numeric', month: 'long' })}
          text={`${far(trail.km)}, ${clock(trail.start)} to ${clock(trail.end)}${trail.practice ? ', practice' : ''}`}
          color="#58C7FF"
          button="Watch"
          onOpen={() => router.navigate({ pathname: '/map', params: { watch: trail.id } })}
          onRemove={() => removeTrail(trail)}
        />
      ))}
    </>
  );
}

const Heading = ({ text }: { text: string }) => (
  <Text accessibilityRole="header" style={styles.heading}>
    {text}
  </Text>
);

type RowProps = { points: Point[]; title: string; text: string; color: string; button: string; onOpen: () => void; onRemove: () => void };

function Row({ points, title, text, color, button, onOpen, onRemove }: RowProps) {
  return (
    <Glass radius={22} style={styles.row}>
      <View style={styles.shape}>
        <RouteShape points={points} width={92} height={92} box={[92, 92]} color={color} />
      </View>
      <View style={styles.words}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.text}>{text}</Text>
        <View style={styles.buttons}>
          <View style={{ flex: 1 }}>
            <SignButton quiet label={button} onPress={onOpen} />
          </View>
          <RoundButton icon="trash-outline" label={`Remove ${title}`} onPress={onRemove} />
        </View>
      </View>
    </Glass>
  );
}

const styles = StyleSheet.create({
  heading: { marginTop: Spacing.xl, marginBottom: 12, fontFamily: Fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4, color: Colors.text },
  row: { flexDirection: 'row', gap: 14, padding: 12, marginBottom: 10 },
  shape: { width: 92, height: 92, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.08)' },
  words: { flex: 1, gap: 2, justifyContent: 'center' },
  title: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 23, letterSpacing: -0.3, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
});
