// Watching a drive: play, stop, and drag the bar to any moment.
import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { RoundButton } from '@/components/buttons';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { partsOf, roadAt, type Playback } from '@/lib/playback';
import { useFar } from '@/lib/units';

export function PlaybackCard({ show, part, onClose }: { show: Playback; part: SharedValue<number>; onClose: () => void }) {
  const far = useFar();
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const width = useSharedValue(1);
  const parts = useMemo(() => partsOf(show.points), [show]);
  const whole = Math.max(9000, Math.min(36000, show.km * 420));

  const play = (from: number) => {
    setPlaying(true);
    part.set(from);
    part.set(
      withTiming(1, { duration: whole * (1 - from), easing: Easing.linear }, (finished) => {
        if (finished) scheduleOnRN(setPlaying, false);
      }),
    );
  };
  const stop = () => {
    cancelAnimation(part);
    setPlaying(false);
  };
  // Starts by itself, after the map has moved to the route.
  useEffect(() => {
    part.set(0);
    const timer = setTimeout(() => play(0), 700);
    return () => {
      clearTimeout(timer);
      cancelAnimation(part);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  // The words only need to change a hundred times or so, however smooth the car is.
  useAnimatedReaction(
    () => Math.round(part.get() * 120) / 120,
    (now, before) => {
      if (now !== before) scheduleOnRN(setAt, now);
    },
  );

  const seek = (x: number) => {
    'worklet';
    part.set(Math.max(0, Math.min(1, x / width.get())));
  };
  const drag = usePanGesture({
    minDistance: 0,
    onActivate: () => {
      cancelAnimation(part);
      scheduleOnRN(setPlaying, false);
    },
    onUpdate: (event) => seek(event.x),
  });
  const tap = useTapGesture({
    onDeactivate: (event) => {
      if (event.canceled) return;
      cancelAnimation(part);
      scheduleOnRN(setPlaying, false);
      seek(event.x);
    },
  });
  const gesture = useSimultaneousGestures(drag, tap);
  const done = useAnimatedStyle(() => ({ width: `${part.get() * 100}%` }));
  const knob = useAnimatedStyle(() => ({ left: `${part.get() * 100}%` }));

  const road = roadAt(show.points, parts, at);
  const passed = show.stops.filter((one) => one.at <= at + 0.004);
  const last = passed[passed.length - 1];
  const next = show.stops[passed.length];
  const photo = getSpecies(last?.species)?.photo;

  return (
    <View>
      <View style={styles.row}>
        <View style={styles.words}>
          <Text style={styles.title}>{show.title}</Text>
          <Text numberOfLines={1} style={styles.text}>
            {[show.timeAt(at), `${far(show.km * at)} of ${far(show.km)}`, road].filter(Boolean).join(', ')}
          </Text>
        </View>
        <RoundButton icon={playing ? 'pause' : at >= 0.995 ? 'refresh' : 'play'} label={playing ? 'Pause' : 'Play'} onPress={() => (playing ? stop() : play(at >= 0.995 ? 0 : part.get()))} />
        <RoundButton icon="close" label="Stop watching" onPress={onClose} />
      </View>
      <GestureDetector gesture={gesture}>
        <View collapsable={false} accessibilityLabel="Drag to any moment of the drive" onLayout={(event) => width.set(event.nativeEvent.layout.width)} style={styles.touch}>
          <View style={styles.bar}>
            <Animated.View style={[styles.done, done]} />
            {show.stops.map((one) => (
              <View key={one.id} style={[styles.stop, { left: `${one.at * 100}%` }]} />
            ))}
            <Animated.View style={[styles.knob, knob]} />
          </View>
        </View>
      </GestureDetector>
      <View style={styles.last}>
        {photo ? <Image source={photo} style={styles.photo} contentFit="cover" /> : null}
        <Text numberOfLines={1} style={styles.lastText}>
          {last ? (last.species ? last.text : `Passing ${last.text}`) : at < 0.03 || !next || next.species ? 'On the road' : `Next, ${next.text}`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  words: { flex: 1 },
  title: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 24, letterSpacing: -0.3, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft, fontVariant: ['tabular-nums'] },
  touch: { height: 44, justifyContent: 'center', marginTop: 4 },
  bar: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)', pointerEvents: 'none' },
  done: { height: 6, borderRadius: 3, backgroundColor: Colors.sign },
  stop: { position: 'absolute', top: -1, width: 8, height: 8, marginLeft: -4, borderRadius: 4, backgroundColor: '#FFFFFF' },
  knob: { position: 'absolute', top: -8, width: 22, height: 22, marginLeft: -11, borderRadius: 11, borderWidth: 3, borderColor: Colors.ink, backgroundColor: Colors.sign },
  last: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 34 },
  photo: { width: 34, height: 34, borderRadius: 10 },
  lastText: { flex: 1, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 21, color: Colors.text },
});
