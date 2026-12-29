// The offline map. Two layers move together:
//  1. satellite pictures, which only slide and grow, so they are always smooth;
//  2. roads, names and pins, drawn again each time the map comes to rest, so they stay sharp.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import {
  memo,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ComponentRef,
  type Ref,
} from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { PARK_PICTURE, TILES } from '@/constants/map-tiles';
import { ExampleTag } from '@/components/example-tag';
import { Colors, Fonts } from '@/constants/theme';
import { MAP_HEIGHT, MAP_WIDTH, PLACES, ROADS, type Place, type PlaceKind, type Point } from '@/lib/geo';

export type Pin = Point & { id: string; photo: number; figure?: number; count?: number; label: string; faded?: boolean; example?: boolean };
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

type View3 = { cx: number; cy: number; s: number };

const PICTURE = 1 / 16; // size the satellite layer is laid out at, before it is scaled
const TILE = 2048;
const MAX_SCALE = 1.4; // about 3 km across a phone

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

function clampView(view: View3, width: number, height: number): View3 {
  'worklet';
  const least = Math.min(width / MAP_WIDTH, height / MAP_HEIGHT) * 0.96;
  const s = Math.max(least, Math.min(MAX_SCALE, view.s));
  return {
    s,
    cx: Math.max(0, Math.min(MAP_WIDTH, view.cx)),
    cy: Math.max(0, Math.min(MAP_HEIGHT, view.cy)),
  };
}

function fitView(points: Point[], width: number, height: number, padding: { top: number; bottom: number }): View3 {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { x, y } of points) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const room = Math.max(120, height - padding.top - padding.bottom);
  // The right-hand side is kept clear for the buttons.
  const s = Math.min((width - 116) / (right - left || 1), (room - 40) / (bottom - top || 1), 0.5);
  return {
    s,
    cx: (left + right) / 2 + 26 / s,
    cy: (top + bottom) / 2 + (padding.bottom - padding.top) / 2 / s,
  };
}

export function ParkMap({ width, height, pins, route, trails, me, play, follow, start, padding, onDrag, onPin, onPlace, ref }: Props) {
  const pad = padding ?? { top: 0, bottom: 0 };
  const [settled, setSettled] = useState<View3>(() =>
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
  const cx = useSharedValue(settled.cx);
  const cy = useSharedValue(settled.cy);
  const s = useSharedValue(settled.s);
  const live = useMemo(() => ({ cx, cy, s }), [cx, cy, s]);
  const before = useSharedValue(1);

  const settle = (x: number, y: number, scale: number) => setSettled({ cx: x, cy: y, s: scale });

  const move = (target: View3) => {
    const to = clampView(target, width, height);
    const timing = { duration: 320, easing: Easing.out(Easing.cubic) };
    cx.set(withTiming(to.cx, timing));
    cy.set(withTiming(to.cy, timing));
    s.set(
      withTiming(to.s, timing, (finished) => {
        if (finished) scheduleOnRN(settle, to.cx, to.cy, to.s);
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

  const pan = usePanGesture({
    minDistance: 4,
    averageTouches: true,
    onBegin: () => {
      cancelAnimation(cx);
      cancelAnimation(cy);
    },
    onUpdate: (event) => {
      const next = clampView(
        { cx: cx.get() - event.changeX / s.get(), cy: cy.get() - event.changeY / s.get(), s: s.get() },
        width,
        height,
      );
      cx.set(next.cx);
      cy.set(next.cy);
    },
    onActivate: () => {
      if (onDrag) scheduleOnRN(onDrag);
    },
    onDeactivate: (event) => {
      const scale = s.get();
      // Coast to a stop, like a real map pushed across a table.
      cx.set(withDecay({ velocity: -event.velocityX / scale, clamp: [0, MAP_WIDTH], deceleration: 0.994 }));
      cy.set(
        withDecay({ velocity: -event.velocityY / scale, clamp: [0, MAP_HEIGHT], deceleration: 0.994 }, () => {
          scheduleOnRN(settle, cx.get(), cy.get(), s.get());
        }),
      );
    },
  });

  const pinch = usePinchGesture({
    onActivate: () => {
      before.set(s.get());
    },
    onUpdate: (event) => {
      // Zoom around the fingers, so what you pinch stays under them.
      const old = s.get();
      const next = clampView({ cx: cx.get(), cy: cy.get(), s: before.get() * event.scale }, width, height);
      const shift = 1 / old - 1 / next.s;
      s.set(next.s);
      cx.set(cx.get() + (event.focalX - width / 2) * shift);
      cy.set(cy.get() + (event.focalY - height / 2) * shift);
    },
    onDeactivate: () => {
      scheduleOnRN(settle, cx.get(), cy.get(), s.get());
    },
  });

  const gesture = useSimultaneousGestures(pan, pinch);

  // On computers, the mouse wheel zooms.
  const box = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const element = box.current as unknown as HTMLElement;
    let timer: ReturnType<typeof setTimeout>;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const edge = element.getBoundingClientRect();
      const old = s.get();
      const next = clampView({ cx: cx.get(), cy: cy.get(), s: old * Math.exp(-event.deltaY * 0.0016) }, width, height);
      const shift = 1 / old - 1 / next.s;
      s.set(next.s);
      cx.set(cx.get() + (event.clientX - edge.left - width / 2) * shift);
      cy.set(cy.get() + (event.clientY - edge.top - height / 2) * shift);
      clearTimeout(timer);
      timer = setTimeout(() => setSettled({ cx: cx.get(), cy: cy.get(), s: s.get() }), 140);
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      clearTimeout(timer);
      element.removeEventListener('wheel', onWheel);
    };
  }, [width, height, cx, cy, s]);

  const picture = useAnimatedStyle(() => ({
    transform: [
      { translateX: width / 2 - cx.get() * s.get() },
      { translateY: height / 2 - cy.get() * s.get() },
      { scale: s.get() / PICTURE },
    ],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <View ref={box} collapsable={false} style={[styles.map, { width, height }]}>
        <Animated.View style={[styles.picture, picture]}>
          <Satellite view={settled} width={width} height={height} />
        </Animated.View>
        <Overlay
          // A fresh layer for each resting place, lined up from its very first frame.
          key={`${settled.cx}/${settled.cy}/${settled.s}/${width}/${height}`}
          view={settled}
          live={live}
          width={width}
          height={height}
          pins={pins}
          route={route}
          trails={trails}
          onPin={onPin}
          onPlace={onPlace}
        />
        {play ? <Playing key={`play${settled.cx}/${settled.cy}/${settled.s}`} play={play} view={settled} live={live} width={width} height={height} /> : null}
        {me ? <Me at={me} live={live} width={width} height={height} /> : null}
      </View>
    </GestureDetector>
  );
}

const Satellite = memo(function Satellite({ view, width, height }: { view: View3; width: number; height: number }) {
  // Only load the squares near the screen, and only once zoomed in enough to need them.
  const reachX = width / view.s;
  const reachY = height / view.s;
  const tiles =
    view.s < 0.045
      ? []
      : TILES.filter(
          (tile) =>
            Math.abs((tile.x + 0.5) * TILE - view.cx) < reachX / 1.6 + TILE / 2 &&
            Math.abs((tile.y + 0.5) * TILE - view.cy) < reachY / 1.6 + TILE / 2,
        );
  return (
    <>
      <Image source={PARK_PICTURE} style={StyleSheet.absoluteFill} contentFit="fill" allowDownscaling={false} priority="high" />
      {tiles.map((tile) => (
        <Image
          key={`${tile.x}-${tile.y}`}
          source={tile.source}
          allowDownscaling={false}
          style={{
            position: 'absolute',
            left: tile.x * TILE * PICTURE,
            top: tile.y * TILE * PICTURE,
            // A hair bigger than the square, so no gap shows between them.
            width: TILE * PICTURE + 0.15,
            height: TILE * PICTURE + 0.15,
          }}
          contentFit="fill"
        />
      ))}
    </>
  );
});

const EDGES = ROADS.map((road) => {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { x, y } of road.points) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  return { road, left, top, right, bottom };
});

type Live = { cx: SharedValue<number>; cy: SharedValue<number>; s: SharedValue<number> };

// You, on a layer of your own, so the roads aren't drawn again every time you move.
function Me({ at, live: { cx, cy, s }, width, height }: { at: Point; live: Live; width: number; height: number }) {
  const place = useAnimatedStyle(() => ({
    transform: [
      { translateX: width / 2 + (at.x - cx.get()) * s.get() - 17 },
      { translateY: height / 2 + (at.y - cy.get()) * s.get() - 17 },
    ],
  }));
  return (
    <Animated.View style={[styles.me, { left: 0, top: 0 }, place]}>
      <View style={styles.meDot} />
    </Animated.View>
  );
}

const LivePath = Animated.createAnimatedComponent(Path);

// A little car that drives along the line, with the line filling up behind it.
function Playing({ play, view, live: { cx, cy, s: scale }, width, height }: { play: NonNullable<Props['play']>; view: View3; live: Live; width: number; height: number }) {
  const { part } = play;
  const [w, h] = [width * 2, height * 2];
  const line = useMemo(() => {
    const spots: [number, number][] = [];
    play.points.forEach((point, index) => {
      const spot: [number, number] = [(point.x - view.cx) * view.s + w / 2, (point.y - view.cy) * view.s + h / 2];
      const last = spots[spots.length - 1];
      if (!last || index === play.points.length - 1 || Math.hypot(spot[0] - last[0], spot[1] - last[1]) >= 1.5) spots.push(spot);
    });
    const along = [0];
    for (let i = 1; i < spots.length; i++) along.push(along[i - 1] + Math.hypot(spots[i][0] - spots[i - 1][0], spots[i][1] - spots[i - 1][1]));
    return { path: `M${spots.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`, spots, along, long: along[along.length - 1] || 1 };
  }, [play.points, view, w, h]);

  const follow = useAnimatedStyle(() => ({
    transform: [
      { translateX: (view.cx - cx.get()) * scale.get() },
      { translateY: (view.cy - cy.get()) * scale.get() },
      { scale: scale.get() / view.s },
    ],
  }));
  const filled = useAnimatedProps(() => ({ strokeDashoffset: line.long * (1 - part.get()) }));
  const car = useAnimatedStyle(() => {
    const { spots, along, long } = line;
    const far = part.get() * long;
    let [low, high] = [0, along.length - 1];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (along[middle] <= far) low = middle;
      else high = middle;
    }
    const share = Math.min(1, (far - along[low]) / (along[high] - along[low] || 1));
    return {
      transform: [
        { translateX: spots[low][0] + (spots[high][0] - spots[low][0]) * share - 18 },
        { translateY: spots[low][1] + (spots[high][1] - spots[low][1]) * share - 18 },
        { scale: view.s / scale.get() },
      ],
    };
  });

  return (
    <Animated.View style={[styles.overlay, styles.untouched, { left: -width / 2, top: -height / 2, width: w, height: h }, follow]}>
      <Svg width={w} height={h}>
        <Path d={line.path} stroke="rgba(16,12,10,0.7)" strokeWidth={9} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <Path d={line.path} stroke="#FFF3D0" strokeOpacity={0.55} strokeWidth={5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <LivePath d={line.path} animatedProps={filled} stroke={Colors.sign} strokeWidth={5.5} strokeDasharray={[line.long, line.long]} fill="none" strokeLinejoin="round" />
      </Svg>
      <Animated.View style={[styles.car, car]}>
        <Ionicons name="car-sport" size={20} color={Colors.ink} />
      </Animated.View>
    </Animated.View>
  );
}

type OverlayProps = Omit<Props, 'start' | 'padding' | 'ref' | 'me' | 'play' | 'follow' | 'onDrag'> & {
  view: View3;
  live: Live;
};

const NONE: never[] = [];

const Overlay = memo(function Overlay({ view, live, width, height, pins = NONE, route, trails = NONE, onPin, onPlace }: OverlayProps) {
  const { cx, cy, s: scale } = live;
  // Twice the size of the screen, so there is map to see while you drag.
  const w = width * 2;
  const h = height * 2;
  const { s } = view;

  const follow = useAnimatedStyle(() => ({
    transform: [
      { translateX: (view.cx - cx.get()) * scale.get() },
      { translateY: (view.cy - cy.get()) * scale.get() },
      { scale: scale.get() / view.s },
    ],
  }));

  const drawing = useMemo(() => {
    const place = (point: Point) => [(point.x - view.cx) * s + w / 2, (point.y - view.cy) * s + h / 2];
    const line = (points: Point[]) => {
      let path = '';
      let [lastX, lastY] = [NaN, NaN];
      points.forEach((point, i) => {
        const [x, y] = place(point);
        // Skip points too close together to see.
        if (i > 0 && i < points.length - 1 && Math.abs(x - lastX) + Math.abs(y - lastY) < 1.6) return;
        path += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
        [lastX, lastY] = [x, y];
      });
      return path;
    };
    const [halfX, halfY] = [w / 2 / s, h / 2 / s];
    const visible = EDGES.filter(
      (edge) =>
        edge.right > view.cx - halfX &&
        edge.left < view.cx + halfX &&
        edge.bottom > view.cy - halfY &&
        edge.top < view.cy + halfY,
    );
    let [tar, gravel, other] = ['', '', ''];
    for (const { road } of visible) {
      if (!road.name) {
        if (s > 0.05) other += line(road.points);
      } else if (road.tar) tar += line(road.points);
      else gravel += line(road.points);
    }

    // Names: most important first, and a name is left out when it would cover another.
    const taken: [number, number, number, number][] = [];
    const free = (x: number, y: number, bw: number, bh: number) => {
      if (x < 0 || y < 0 || x > w || y > h) return false;
      if (taken.some(([tx, ty, tw, th]) => Math.abs(tx - x) < (tw + bw) / 2 && Math.abs(ty - y) < (th + bh) / 2)) return false;
      taken.push([x, y, bw, bh]);
      return true;
    };
    for (const pin of pins) {
      const [x, y] = place(pin);
      taken.push([x, y - 22, 40, 48]);
    }
    const labels: { place: Place; x: number; y: number; named: boolean }[] = [];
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
        if (named || free(x, y, 20, 20)) labels.push({ place: item, x, y, named });
      }
    const signs: { name: string; x: number; y: number; tar: boolean }[] = [];
    if (s > 0.03) {
      // One sign for about every screen's width of the same road.
      for (const { road } of [...visible].sort((a, b) => b.road.length - a.road.length)) {
        if (!road.name || (s < 0.05 && !road.name.startsWith('H'))) continue;
        const [x, y] = place(road.points[road.points.length >> 1]);
        if (signs.some((sign) => sign.name === road.name && Math.hypot(sign.x - x, sign.y - y) < 210)) continue;
        if (free(x, y, road.name.length * 8 + 10, 20)) signs.push({ name: road.name, x, y, tar: road.tar });
      }
    }
    return {
      tar,
      gravel,
      other,
      labels,
      signs,
      route: route?.length ? line(route) : '',
      trails: trails.map(line).join(''),
      pins: pins.map((pin) => ({ pin, at: place(pin) })),
    };
  }, [view, s, w, h, pins, route, trails]);

  const thick = s > 0.15 ? 1.5 : s > 0.05 ? 1.1 : 0.75;

  return (
    <Animated.View style={[styles.overlay, { left: -width / 2, top: -height / 2, width: w, height: h }, follow]}>
      <Svg width={w} height={h} style={styles.drawing}>
        <Path d={drawing.other} stroke="rgba(255,255,255,0.4)" strokeWidth={1.2 * thick} fill="none" strokeDasharray="4 4" />
        <Path d={drawing.gravel + drawing.tar} stroke="rgba(16,12,10,0.55)" strokeWidth={5 * thick} fill="none" strokeLinejoin="round" />
        <Path d={drawing.gravel} stroke="#E9CFA3" strokeWidth={2 * thick} fill="none" strokeLinejoin="round" />
        <Path d={drawing.tar} stroke="#FFFFFF" strokeWidth={3 * thick} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        {drawing.route ? (
          <>
            <Path d={drawing.route} stroke="rgba(16,12,10,0.7)" strokeWidth={9} fill="none" strokeLinejoin="round" strokeLinecap="round" />
            <Path d={drawing.route} stroke={Colors.sign} strokeWidth={5.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          </>
        ) : null}
        {drawing.trails ? (
          <Path d={drawing.trails} stroke="#58C7FF" strokeWidth={4} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        ) : null}
      </Svg>

      {drawing.signs.map((sign) => (
        <View key={`${sign.name}${sign.x}`} style={[styles.signBox, { left: sign.x - 30, top: sign.y - 10 }]}>
          <Text style={[styles.sign, !sign.tar && styles.signGravel]}>{sign.name}</Text>
        </View>
      ))}

      {drawing.labels.map(({ place, x, y, named }) => {
        const minor = place.kind === 'water' || place.kind === 'view';
        return (
          <Pressable
            key={place.kind + place.name}
            accessibilityRole="button"
            accessibilityLabel={place.name}
            hitSlop={8}
            onPress={() => onPlace?.(place)}
            style={[styles.place, { left: x - 11, top: y - 11 }]}>
            <View style={[styles.dot, minor && styles.dotMinor, place.kind === 'gate' && styles.dotGate]}>
              <Ionicons name={PLACE_ICONS[place.kind]} size={minor ? 10 : 12} color={minor ? '#FFFFFF' : Colors.ink} />
            </View>
            {named ? (
              <Text numberOfLines={1} style={[styles.name, minor && styles.nameMinor]}>
                {place.name}
              </Text>
            ) : null}
          </Pressable>
        );
      })}

      {drawing.pins.map(({ pin, at }) => (
        <Pressable
          key={pin.id}
          accessibilityRole="button"
          accessibilityLabel={pin.label}
          onPress={() => onPin?.(pin.id)}
          style={[pin.figure ? styles.stand : styles.pin, { left: at[0] - (pin.figure ? 32 : 21), top: at[1] - 50 }, pin.faded && styles.pinFaded]}>
          {pin.figure ? (
            // The little animal stands on the spot where you saw it.
            <Image source={pin.figure} style={styles.figure} contentFit="contain" contentPosition="bottom" />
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
        </Pressable>
      ))}

    </Animated.View>
  );
});

const outline = { textShadowColor: 'rgba(10,8,8,0.95)', textShadowRadius: 5 };

const styles = StyleSheet.create({
  map: { overflow: 'hidden', backgroundColor: '#0E0B0B' },
  picture: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: MAP_WIDTH * PICTURE,
    height: MAP_HEIGHT * PICTURE,
    transformOrigin: '0 0',
  },
  overlay: { position: 'absolute', pointerEvents: 'box-none' },
  untouched: { pointerEvents: 'none' },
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
  drawing: { pointerEvents: 'none' },
  signBox: { position: 'absolute', width: 60, height: 20, alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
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
  place: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 4 },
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
  pin: { position: 'absolute', width: 42, alignItems: 'center' },
  stand: { position: 'absolute', width: 64, height: 56, alignItems: 'center' },
  figure: { width: 64, height: 56 },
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
    position: 'absolute',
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
