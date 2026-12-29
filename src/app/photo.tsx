// One photo, filling the screen. Swipe to the next one, pinch or double-tap to look closer,
// write under it, or do something with it.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { RoundButton, SignButton } from '@/components/buttons';
import { Calendar } from '@/components/calendar';
import { OwnPhoto } from '@/components/photo';
import { Sheet } from '@/components/sheet';
import { toast } from '@/components/toast';
import { Colors, Fonts, NoRing, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { changeTrip, dayKey, dayText, movePhotos, newTrip, removePhotos, setCaption, setPhotoDay, useTrip, useTrips } from '@/lib/trips';

export default function PhotoScreen() {
  const { trip: id = '', name } = useLocalSearchParams<{ trip?: string; name?: string }>();
  const { width, height, insets, gutter } = useLayout();
  const trip = useTrip(id);
  const others = useTrips().filter((one) => one.id !== id);
  const photos = trip?.photos ?? [];
  const index = photos.findIndex((photo) => photo.name === name);
  const photo = photos[index];
  const [bare, setBare] = useState(false); // only the photo, no buttons
  const [playing, setPlaying] = useState(false);
  const [panel, setPanel] = useState<'day' | 'move'>();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/memories'));

  // The photos lie side by side in one long strip. `strip` is how far along it we are.
  const strip = useSharedValue(index * width);
  const zoom = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const before = useSharedValue(1);

  const show = (to: number) => {
    const next = photos[to];
    if (next) router.setParams({ name: next.name });
  };
  useEffect(() => {
    strip.set(withTiming(index * width, { duration: 240 }));
    zoom.set(1);
    x.set(0);
    y.set(0);
  }, [index, width, strip, zoom, x, y]);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => (index < photos.length - 1 ? show(index + 1) : setPlaying(false)), 3200);
    return () => clearTimeout(timer);
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).tagName === 'TEXTAREA') return;
      if (event.key === 'ArrowRight') show(index + 1);
      if (event.key === 'ArrowLeft') show(index - 1);
      if (event.key === 'Escape') back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const limit = (value: number, size: number, scale: number) => {
    'worklet';
    const room = (size * (scale - 1)) / 2;
    return Math.max(-room, Math.min(room, value));
  };
  const count = photos.length;
  const turn = (step: number) => {
    setPlaying(false);
    show(index + step);
  };
  const pan = usePanGesture({
    minDistance: 8,
    averageTouches: true,
    onUpdate: (event) => {
      if (zoom.get() > 1.01) {
        x.set(limit(x.get() + event.changeX, width, zoom.get()));
        y.set(limit(y.get() + event.changeY, height, zoom.get()));
        return;
      }
      const end = (index === 0 && event.translationX > 0) || (index === count - 1 && event.translationX < 0);
      strip.set(index * width - event.translationX * (end ? 0.25 : 1));
    },
    onDeactivate: (event) => {
      if (zoom.get() > 1.01) return;
      const far = Math.abs(event.translationX) > width * 0.22 || Math.abs(event.velocityX) > 600;
      const step = !far ? 0 : event.translationX < 0 ? 1 : -1;
      const to = Math.max(0, Math.min(count - 1, index + step));
      strip.set(withTiming(to * width, { duration: 220 }));
      if (to !== index) scheduleOnRN(turn, step);
    },
  });
  const pinch = usePinchGesture({
    onActivate: () => {
      before.set(zoom.get());
    },
    onUpdate: (event) => {
      const next = Math.max(1, Math.min(5, before.get() * event.scale));
      const grow = next / zoom.get();
      const [fx, fy] = [event.focalX - width / 2, event.focalY - height / 2];
      zoom.set(next);
      x.set(limit(fx - (fx - x.get()) * grow, width, next));
      y.set(limit(fy - (fy - y.get()) * grow, height, next));
    },
  });
  const twice = useTapGesture({
    numberOfTaps: 2,
    maxDistance: 24,
    onDeactivate: (event) => {
      if (event.canceled) return;
      const next = zoom.get() > 1.01 ? 1 : 2.6;
      const [fx, fy] = [event.x - width / 2, event.y - height / 2];
      x.set(withTiming(limit(fx - fx * next, width, next)));
      y.set(withTiming(limit(fy - fy * next, height, next)));
      zoom.set(withTiming(next));
    },
  });
  const once = useTapGesture({
    maxDistance: 10,
    onDeactivate: (event) => {
      if (!event.canceled) scheduleOnRN(setBare, !bare);
    },
  });
  const gesture = useSimultaneousGestures(pan, pinch, useExclusiveGestures(twice, once));

  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: -strip.get() }] }));
  const closer = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: zoom.get() }] }));

  if (!trip || !photo) {
    return (
      <View style={[styles.screen, { padding: gutter, paddingTop: insets.top + Spacing.lg, gap: Spacing.lg }]}>
        <Text style={styles.text}>That photo isn’t in this trip any more.</Text>
        <SignButton label="Back" onPress={back} />
      </View>
    );
  }

  const isCover = trip.cover === photo.name;
  const leave = (action: () => void) => {
    // Show the next photo, or go back when this was the only one.
    if (count === 1) back();
    else show(index < count - 1 ? index + 1 : index - 1);
    setPanel(undefined);
    action();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
      <GestureDetector gesture={gesture}>
        <View collapsable={false} style={StyleSheet.absoluteFill}>
          <Animated.View style={[StyleSheet.absoluteFill, slide]}>
            {photos.slice(Math.max(0, index - 1), index + 2).map((one, step) => {
              const at = Math.max(0, index - 1) + step;
              return (
                <Animated.View key={one.name} style={[styles.slot, { left: at * width, width, height }, at === index && closer]}>
                  <OwnPhoto name={one.name} style={StyleSheet.absoluteFill} contentFit="contain" />
                </Animated.View>
              );
            })}
          </Animated.View>
        </View>
      </GestureDetector>

      {bare ? null : (
        <>
          <View style={[styles.bar, { top: insets.top + 10, paddingHorizontal: gutter }]}>
            <RoundButton icon="chevron-back" label="Back to the trip" onPress={back} />
            <View style={styles.middle}>
              <Text style={styles.count}>{dayText(dayKey(photo.at))}</Text>
              <Text style={styles.small}>
                {index + 1} of {count}
              </Text>
            </View>
            {count > 1 ? (
              <RoundButton icon={playing ? 'pause' : 'play'} label={playing ? 'Stop the slideshow' : 'Play as a slideshow'} onPress={() => (setPlaying(!playing), index === count - 1 && show(0))} />
            ) : (
              <View style={styles.nothing} />
            )}
          </View>
          <View style={styles.sides}>
            {index > 0 ? <RoundButton icon="chevron-back" label="Previous photo" onPress={() => turn(-1)} /> : <View />}
            {index < count - 1 ? <RoundButton icon="chevron-forward" label="Next photo" onPress={() => turn(1)} /> : null}
          </View>
          <View style={[styles.below, { paddingHorizontal: gutter, paddingBottom: insets.bottom + 12 }]}>
            <TextInput
              key={photo.name}
              accessibilityLabel="Caption"
              defaultValue={photo.caption}
              onFocus={() => setPlaying(false)}
              onChangeText={(text) => setCaption(id, photo.name, text)}
              placeholder="Write something under this photo"
              placeholderTextColor={Colors.textSoft}
              multiline
              style={[styles.input, NoRing]}
            />
            <View style={styles.actions}>
              <Action
                icon={isCover ? 'bookmark' : 'bookmark-outline'}
                label="Cover"
                onPress={() => {
                  changeTrip(id, { cover: photo.name });
                  toast('This is now the cover');
                }}
              />
              <Action icon="extension-puzzle-outline" label="Jigsaw" onPress={() => router.push({ pathname: '/start', params: { kind: 'jigsaw', photo: photo.name } })} />
              <Action icon="color-palette-outline" label="Paint" onPress={() => router.push({ pathname: '/start', params: { kind: 'paint', photo: photo.name } })} />
              <Action icon="calendar-outline" label="Day" onPress={() => setPanel('day')} />
              <Action icon="albums-outline" label="Move" onPress={() => setPanel('move')} />
              <Action icon="trash-outline" label="Remove" onPress={() => leave(() => removePhotos(id, [photo.name]))} />
            </View>
          </View>
        </>
      )}

      {panel === 'day' ? (
        <Sheet title="Which day was this?" onClose={() => setPanel(undefined)}>
          <Calendar
            from={dayKey(photo.at)}
            onChange={(day) => {
              setPhotoDay(id, [photo.name], day);
              setPanel(undefined);
            }}
          />
        </Sheet>
      ) : null}
      {panel === 'move' ? (
        <Sheet title="Move to which trip?" onClose={() => setPanel(undefined)}>
          <View style={{ gap: 10, paddingTop: 6 }}>
            {others.map((other) => (
              <SignButton key={other.id} wide quiet label={other.title} onPress={() => leave(() => movePhotos(id, [photo.name], other.id))} />
            ))}
            <SignButton wide icon="add" label="A new trip" onPress={() => leave(() => movePhotos(id, [photo.name], newTrip({ title: 'New trip' })))} />
          </View>
        </Sheet>
      ) : null}
    </KeyboardAvoidingView>
  );
}

function Action({ icon, label, onPress }: { icon: ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={23} color={Colors.text} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: 'hidden', backgroundColor: '#0D090B', justifyContent: 'flex-end' },
  slot: { position: 'absolute', top: 0, pointerEvents: 'none' },
  bar: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  middle: { alignItems: 'center' },
  nothing: { width: 44 },
  count: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 22, color: Colors.text, textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 8 },
  small: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 18, color: Colors.text, textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 8 },
  sides: { position: 'absolute', left: 12, right: 12, top: '46%', flexDirection: 'row', justifyContent: 'space-between', pointerEvents: 'box-none' },
  text: { fontFamily: Fonts.body, fontSize: 17, lineHeight: 25, color: Colors.text },
  below: { paddingTop: 12, gap: 10, alignItems: 'center', backgroundColor: 'rgba(13,9,11,0.74)' },
  input: {
    width: '100%',
    maxWidth: 640,
    minHeight: 48,
    maxHeight: 110,
    borderRadius: 14,
    paddingHorizontal: Spacing.md,
    paddingTop: 13,
    paddingBottom: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
    fontFamily: Fonts.body,
    fontSize: 17,
    lineHeight: 23,
    color: Colors.text,
  },
  actions: { flexDirection: 'row', width: '100%', maxWidth: 640 },
  action: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 6 },
  label: { fontFamily: Fonts.medium, fontSize: 13, lineHeight: 17, color: Colors.text },
});
