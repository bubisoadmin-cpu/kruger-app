// The offline map. The ground (pictures and roads) is one layer, and everything that stands on it is
// another: animals, names and road signs. Both follow the same three numbers, frame by frame, so
// moving the map never builds an animal or a picture again.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { memo, useCallback, useDeferredValue, useEffect, useImperativeHandle, useMemo, useState, type ComponentProps, type Ref } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { ExampleTag } from '@/components/example-tag';
import { EDGES } from '@/components/map/edges';
import { Ground } from '@/components/map/ground';
import { Hands } from '@/components/map/hands';
import { Spot, SpotLayer } from '@/components/map/spot';
import { clampView, fitView, type Live, type View3 } from '@/components/map/view';
import type { Figure } from '@/constants/figures';
import { Colors, Fonts } from '@/constants/theme';
import { PLACES, type Place, type PlaceKind, type Point } from '@/lib/geo';

export type Pin = Point & { id: string; photo: number; figure?: Figure; count?: number; label: string; faded?: boolean; example?: boolean };
export type MapHandle = {
  goTo: (point: Point, scale?: number) => void;
  fit: (points: Point[]) => void;
  zoom: (by: number) => void;
  center: () => Point;
};

type Props = {
  width: number;
  height: number;
  pins?: Pin[];
  route?: Point[];
  trails?: Point[][];
  me?: Point;
  play?: { points: Point[]; part: SharedValue<number> }; // a drive being watched, `part` runs from 0 to 1
  follow?: boolean; // keep `me` in view as it moves
  onDrag?: () => void;
  start?: { points?: Point[]; at?: Point; scale?: number };
  // Space covered by buttons and cards, so "fit" keeps clear of them.
  padding?: { top: number; bottom: number };
  onPin?: (id: string) => void;
  onPlace?: (place: Place) => void;
  ref?: Ref<MapHandle>;
};


const PLACE_ICONS: Record<PlaceKind, ComponentProps<typeof Ionicons>['name']> = {
  camp: 'home',
  small: 'bonfire',
  gate: 'enter',
  picnic: 'restaurant',
  water: 'water',
  view: 'telescope',
  hide: 'eye',
};
export const placeIcon = (kind: PlaceKind) => PLACE_ICONS[kind];


const NONE: never[] = [];

export function ParkMap({ width, height, pins = NONE, route, trails, me, play, follow, start, padding, onDrag, onPin, onPlace, ref }: Props) {
  const pad = padding ?? { top: 0, bottom: 0 };
  // Where the map was when the names were last chosen. It is updated when the map comes to rest, and
  // on the way when it has moved a long way.
  const [view, setView] = useState<View3>(() =>
    clampView(
      start?.points?.length
        ? fitView(start.points, width, height, pad)
        : start?.at
          ? { cx: start.at.x, cy: start.at.y, s: start.scale ?? 0.06 }
          : { cx: 7300, cy: 30500, s: width / 10500 },
      width,
      height,
    ),
  );
  const cx = useSharedValue(view.cx);
  const cy = useSharedValue(view.cy);
  const s = useSharedValue(view.s);
  const live = useMemo<Live>(() => ({ cx, cy, s }), [cx, cy, s]);

  const settle = useCallback(() => {
    const next = { cx: cx.get(), cy: cy.get(), s: s.get() };
    setView((old) => (old.cx === next.cx && old.cy === next.cy && old.s === next.s ? old : next));
  }, [cx, cy, s]);

  // Has it moved a third of a screen, or zoomed a lot, since the names were chosen?
  useAnimatedReaction(
    () => {
      const grown = s.get() / view.s;
      return grown > 1.5 || grown < 0.67 || Math.abs(cx.get() - view.cx) * s.get() > width * 0.36 || Math.abs(cy.get() - view.cy) * s.get() > height * 0.36;
    },
    (far, before) => {
      if (far && !before) scheduleOnRN(settle);
    },
    [view, width, height],
  );

  // The map flying somewhere by itself: `fly` runs from 0 to 1.
  const fly = useSharedValue(1);
  const path = useSharedValue({ from: view, to: view });
  useAnimatedReaction(
    () => fly.get(),
    (part, before) => {
      if (before === null || part === before) return;
      const { from, to } = path.get();
      const scale = from.s * (to.s / from.s) ** part;
      // Zooming and sliding at once: this keeps the line across the screen straight.
      const share = Math.abs(to.s / from.s - 1) < 0.01 ? part : (1 / from.s - 1 / scale) / (1 / from.s - 1 / to.s);
      s.set(part === 1 ? to.s : scale);
      cx.set(part === 1 ? to.cx : from.cx + (to.cx - from.cx) * share);
      cy.set(part === 1 ? to.cy : from.cy + (to.cy - from.cy) * share);
    },
  );
  const move = (target: View3) => {
    const to = clampView(target, width, height);
    const from = { cx: cx.get(), cy: cy.get(), s: s.get() };
    const screens = (Math.hypot(to.cx - from.cx, to.cy - from.cy) * Math.min(from.s, to.s)) / width + Math.abs(Math.log2(to.s / from.s)) * 0.5;
    if (screens < 0.004) return;
    path.set({ from, to });
    fly.set(0);
    fly.set(
      withTiming(1, { duration: Math.min(850, 300 + screens * 170), easing: Easing.inOut(Easing.cubic) }, (finished) => {
        if (finished) scheduleOnRN(settle);
      }),
    );
  };

  useImperativeHandle(ref, () => ({
    goTo: (point, scale) => move({ cx: point.x, cy: point.y, s: scale ?? Math.max(s.get(), 0.09) }),
    fit: (points) => points.length && move(fitView(points, width, height, pad)),
    zoom: (by) => move({ cx: cx.get(), cy: cy.get(), s: s.get() * by }),
    center: () => ({ x: cx.get(), y: cy.get() }),
  }));

  // Driving: slide the map along whenever you get near the edge of what you can see.
  useEffect(() => {
    if (!follow || !me) return;
    const [away, down] = [(me.x - cx.get()) * s.get(), (me.y - cy.get()) * s.get()];
    if (Math.abs(away) > width * 0.22 || Math.abs(down) > height * 0.13) move({ cx: me.x, cy: me.y, s: Math.max(s.get(), 0.14) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me, follow]);

  const crowded = useMemo(() => inTheWay(view.s, pins), [view.s, pins]);
  const { labels, signs } = useMemo(() => chooseNames(view, width, height, pins), [view, width, height, pins]);
  const thickness = { live, width, height };
  // The ground comes first. Everything standing on it follows right after, so the map opens at once.
  const standing = useDeferredValue(true, false);

  return (
    <Hands live={live} fly={fly} width={width} height={height} onDrag={onDrag} onSettle={settle} style={[styles.map, { width, height }]}>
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
    </Hands>
  );
}

const FIGURE = { width: 76, height: 66 };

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

// Which names and signs fit on the screen: most important first, and a name is left out when it
// would cover another. It looks a bit further than the screen, so there are names while you slide.
function chooseNames(view: View3, width: number, height: number, pins: Pin[]) {
  const { s } = view;
  const [w, h] = [width * 1.8, height * 1.8];
  const place = (point: Point) => [(point.x - view.cx) * s + w / 2, (point.y - view.cy) * s + h / 2];
  const taken: [number, number, number, number][] = [];
  const free = (x: number, y: number, bw: number, bh: number) => {
    if (x < 0 || y < 0 || x > w || y > h) return false;
    if (taken.some(([tx, ty, tw, th]) => Math.abs(tx - x) < (tw + bw) / 2 && Math.abs(ty - y) < (th + bh) / 2)) return false;
    taken.push([x, y, bw, bh]);
    return true;
  };
  for (const pin of pins) {
    const [x, y] = place(pin);
    taken.push([x, y - 24, 48, 52]);
  }
  const labels: { place: Place; named: boolean }[] = [];
  const show: PlaceKind[][] = [
    ['camp'],
    ['gate'],
    ...(s > 0.045 ? [['picnic', 'small'] as PlaceKind[]] : []),
    ...(s > 0.075 ? [['hide', 'view'] as PlaceKind[], ['water'] as PlaceKind[]] : []),
  ];
  for (const kinds of show)
    for (const item of PLACES) {
      if (!kinds.includes(item.kind)) continue;
      const [x, y] = place(item);
      const minor = item.kind === 'water' || item.kind === 'view';
      const wideName = item.name.length * (minor ? 6.4 : 7.6) + 30;
      const named = (!minor || s > 0.12) && free(x + wideName / 2 - 12, y, wideName, 24);
      if (named || free(x, y, 20, 20)) labels.push({ place: item, named });
    }
  const signs: { key: string; name: string; x: number; y: number; tar: boolean }[] = [];
  if (s > 0.03) {
    const [halfX, halfY] = [w / 2 / s, h / 2 / s];
    const near = EDGES.filter(({ left, right, top, bottom }) => right > view.cx - halfX && left < view.cx + halfX && bottom > view.cy - halfY && top < view.cy + halfY);
    // One sign for about every screen's width of the same road.
    for (const { road } of near.sort((a, b) => b.road.length - a.road.length)) {
      if (!road.name || (s < 0.05 && !road.name.startsWith('H'))) continue;
      const middle = road.points[road.points.length >> 1];
      const [x, y] = place(middle);
      if (signs.some((sign) => sign.name === road.name && Math.hypot(sign.x - middle.x, sign.y - middle.y) * s < 210)) continue;
      if (free(x, y, road.name.length * 8 + 10, 20)) signs.push({ key: `${road.name}/${middle.x}/${middle.y}`, name: road.name, ...middle, tar: road.tar });
    }
  }
  return { labels, signs };
}

// Animals that would stand on top of a newer one become a small dot, until you zoom in.
function inTheWay(s: number, pins: Pin[]) {
  const shown: Pin[] = [];
  const crowded = new Set<string>();
  for (let i = pins.length - 1; i >= 0; i--) {
    const pin = pins[i];
    if (shown.some((one) => Math.abs(one.x - pin.x) * s < 40 && Math.abs(one.y - pin.y) * s < 36)) crowded.add(pin.id);
    else shown.push(pin);
  }
  return crowded;
}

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
function Car({ play, live: { cx, cy, s }, width, height }: { play: NonNullable<Props['play']>; live: Live; width: number; height: number }) {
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
  map: { overflow: 'hidden', backgroundColor: '#1A1214' },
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
