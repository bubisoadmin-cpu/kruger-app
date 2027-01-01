// Everything on the map, as ordinary pieces of a screen: the ground, and on it animals, names and
// road signs. Phones use this. A browser does too when it can't draw with the graphics chip.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { memo, useDeferredValue, useMemo, type ComponentProps, type RefObject } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle } from 'react-native-reanimated';

import { ExampleTag } from '@/components/example-tag';
import { Ground, type GroundProps } from '@/components/map/ground';
import { FIGURE, PLACE_ICONS, type Label, type Pin, type Sign } from '@/components/map/names';
import { Spot, SpotLayer } from '@/components/map/spot';
import type { Live } from '@/components/map/view';
import { Colors, Fonts } from '@/constants/theme';
import type { Place, Point } from '@/lib/geo';

export type SceneProps = GroundProps & {
  signs: Sign[];
  labels: Label[];
  pins: Pin[];
  crowded: Set<string>;
  me?: Point;
  onPin?: (id: string) => void;
  onPlace?: (place: Place) => void;
  // Filled in by a scene that finds out by itself what a tap is on.
  hit?: RefObject<((x: number, y: number) => (() => void) | undefined) | undefined>;
};

const NONE: never[] = [];

export function Standing({ live, view, width, height, route, trails, play, signs, labels, pins, crowded, me, onPin, onPlace }: SceneProps) {
  const thickness = { live, width, height };
  // The ground comes first. Everything standing on it follows right after, so the map opens at once.
  const standing = useDeferredValue(true, false);
  return (
    <>
      <Ground {...thickness} view={view} route={route} trails={trails} play={play} />
      <SpotLayer {...thickness}>
        {(standing ? signs : NONE).map((sign) => (
          <Spot key={sign.key} {...thickness} x={sign.x} y={sign.y} dx={-30} dy={-10} untouched>
            <Appear style={styles.signBox}>
              <Text style={[styles.sign, !sign.tar && styles.signGravel]}>{sign.name}</Text>
            </Appear>
          </Spot>
        ))}
        {(standing ? labels : NONE).map(({ place, named }) => (
          <Spot key={place.kind + place.name} {...thickness} x={place.x} y={place.y} dx={-11} dy={-11}>
            <PlaceMark place={place} named={named} onPlace={onPlace} />
          </Spot>
        ))}
        {(standing ? pins : NONE).map((pin) => (
          <Spot key={pin.id} {...thickness} x={pin.x} y={pin.y} dx={pin.figure ? -FIGURE.width / 2 : -21} dy={pin.figure ? -FIGURE.height + 5 : -50}>
            <PinMark pin={pin} dot={crowded.has(pin.id)} onPin={onPin} />
          </Spot>
        ))}
        {me ? (
          <Spot {...thickness} x={me.x} y={me.y} dx={-17} dy={-17} untouched>
            <View style={styles.me}>
              <View style={styles.meDot} />
            </View>
          </Spot>
        ) : null}
      </SpotLayer>
      {play ? <Car play={play} live={live} width={width} height={height} /> : null}
    </>
  );
}

// Names fade in and out. In a browser its own fade does that: Reanimated's would measure every name
// each time they change, which makes opening and zooming the map slow.
const FADE = { animationKeyframes: { from: { opacity: 0 }, to: { opacity: 1 } }, animationDuration: '180ms' } as object;
const Appear = ({ style, children }: { style?: ComponentProps<typeof View>['style']; children: React.ReactNode }) =>
  Platform.OS === 'web' ? (
    <View style={[style, FADE]}>{children}</View>
  ) : (
    <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)} style={style}>
      {children}
    </Animated.View>
  );

const PlaceMark = memo(function PlaceMark({ place, named, onPlace }: { place: Place; named: boolean; onPlace?: (place: Place) => void }) {
  const minor = place.kind === 'water' || place.kind === 'view';
  return (
    <Appear>
      <Pressable accessibilityRole="button" accessibilityLabel={place.name} hitSlop={8} onPress={() => onPlace?.(place)} style={styles.place}>
        <View style={[styles.dot, minor && styles.dotMinor, place.kind === 'gate' && styles.dotGate]}>
          <Ionicons name={PLACE_ICONS[place.kind]} size={minor ? 10 : 12} color={minor ? '#FFFFFF' : Colors.ink} />
        </View>
        {named ? (
          <Text numberOfLines={1} style={[styles.name, minor && styles.nameMinor]}>
            {place.name}
          </Text>
        ) : null}
      </Pressable>
    </Appear>
  );
});

const PinMark = memo(
  function PinMark({ pin, dot, onPin }: { pin: Pin; dot: boolean; onPin?: (id: string) => void }) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={pin.label}
        onPress={() => onPin?.(pin.id)}
        style={({ pressed }) => [pin.figure ? styles.stand : styles.pin, dot && styles.behind, pin.faded && styles.pinFaded, pressed && styles.pressed]}>
        <View style={[styles.dotPin, pin.figure ? styles.dotStand : styles.dotPhoto, SOFT, !dot && styles.gone]} />
        <View style={[pin.figure ? styles.stand : styles.pin, SOFT, dot && styles.gone]}>
          {pin.figure ? (
            // The animal stands on the spot where you saw it.
            <>
              <View style={styles.shadow} />
              <Image source={pin.figure.source} style={{ width: FIGURE.width * pin.figure.size, height: (FIGURE.height - 5) * pin.figure.size }} contentFit="contain" contentPosition="bottom" />
            </>
          ) : (
            <>
              <Image source={pin.photo} style={styles.pinPhoto} contentFit="cover" />
              <View style={styles.pinPoint} />
            </>
          )}
          {pin.example ? (
            <View style={styles.example}>
              <ExampleTag />
            </View>
          ) : null}
          {pin.count && pin.count > 1 ? <Text style={styles.pinCount}>{pin.count}</Text> : null}
        </View>
      </Pressable>
    );
  },
  (a, b) =>
    a.onPin === b.onPin &&
    a.dot === b.dot &&
    a.pin.id === b.pin.id &&
    a.pin.label === b.pin.label &&
    a.pin.count === b.pin.count &&
    a.pin.faded === b.pin.faded &&
    a.pin.photo === b.pin.photo &&
    a.pin.figure === b.pin.figure,
);

// A little car that drives along the line.
function Car({ play, live: { cx, cy, s }, width, height }: { play: NonNullable<GroundProps['play']>; live: Live; width: number; height: number }) {
  const { part, points } = play;
  const line = useMemo(() => {
    const along = [0];
    for (let i = 1; i < points.length; i++) along.push(along[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
    return { along, points, long: along[along.length - 1] || 1 };
  }, [points]);
  const car = useAnimatedStyle(() => {
    const { along, long } = line;
    const far = part.get() * long;
    let [low, high] = [0, along.length - 1];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (along[middle] <= far) low = middle;
      else high = middle;
    }
    const share = Math.max(0, Math.min(1, (far - along[low]) / (along[high] - along[low] || 1)));
    const [a, b] = [line.points[low], line.points[high]];
    return {
      transform: [
        { translateX: width / 2 + (a.x + (b.x - a.x) * share - cx.get()) * s.get() - 18 },
        { translateY: height / 2 + (a.y + (b.y - a.y) * share - cy.get()) * s.get() - 18 },
      ],
    };
  });
  return (
    <Animated.View style={[styles.car, car]}>
      <Ionicons name="car-sport" size={20} color={Colors.ink} />
    </Animated.View>
  );
}

const outline = { textShadowColor: 'rgba(10,8,8,0.95)', textShadowRadius: 5 };

const SOFT = Platform.OS === 'web' ? ({ transitionProperty: 'opacity, transform', transitionDuration: '200ms' } as object) : null;

const styles = StyleSheet.create({
  behind: { zIndex: -1 },
  gone: { opacity: 0, transform: [{ scale: 0.3 }] },
  dotPin: { position: 'absolute', width: 14, height: 14, borderRadius: 7, borderWidth: 2.5, borderColor: Colors.ink, backgroundColor: Colors.sign },
  dotStand: { bottom: -2, left: FIGURE.width / 2 - 7 },
  dotPhoto: { bottom: -7, left: 14 },
  car: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: Colors.ink,
    backgroundColor: '#FFFFFF',
    boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
  },
  signBox: { width: 60, height: 20, alignItems: 'center', justifyContent: 'center' },
  sign: {
    overflow: 'hidden',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingTop: 3,
    backgroundColor: '#1F5B3A',
    color: Colors.sign,
    fontFamily: Fonts.bold,
    fontSize: 11,
    lineHeight: 14,
  },
  signGravel: { backgroundColor: '#3B2A1C', color: '#F6DDB3' },
  place: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    boxShadow: '0 1px 4px rgba(0,0,0,0.6)',
  },
  dotGate: { backgroundColor: Colors.sign },
  dotMinor: { width: 18, height: 18, marginLeft: 2, backgroundColor: 'rgba(28,98,140,0.95)' },
  name: { fontFamily: Fonts.bold, fontSize: 14, lineHeight: 18, paddingTop: 2, color: '#FFFFFF', ...outline },
  nameMinor: { fontFamily: Fonts.medium, fontSize: 12, lineHeight: 16 },
  pin: { width: 42, alignItems: 'center' },
  stand: { width: FIGURE.width, height: FIGURE.height, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 5, transformOrigin: 'bottom' },
  // Where it stands on the ground.
  shadow: { position: 'absolute', bottom: 1, width: 44, height: 10, borderRadius: 22, backgroundColor: 'rgba(8,6,4,0.5)', filter: 'blur(3px)' },
  pressed: { transform: [{ scale: 0.94 }] },
  pinCount: {
    position: 'absolute',
    right: -4,
    top: -2,
    minWidth: 20,
    overflow: 'hidden',
    borderRadius: 10,
    paddingHorizontal: 5,
    paddingTop: 4,
    textAlign: 'center',
    fontFamily: Fonts.bold,
    fontSize: 13,
    lineHeight: 16,
    color: Colors.ink,
    backgroundColor: Colors.sign,
  },
  example: { position: 'absolute', top: '100%', marginTop: 2 },
  pinFaded: { opacity: 0.72 },
  pinPhoto: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2.5,
    borderColor: Colors.sign,
    backgroundColor: Colors.night,
  },
  pinPoint: { width: 3, height: 9, backgroundColor: Colors.sign, borderRadius: 2 },
  me: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(66,153,255,0.3)',
    pointerEvents: 'none',
  },
  meDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: '#2E7DF6' },
});
