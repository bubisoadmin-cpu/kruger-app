// The offline map. The ground (pictures and roads) is one layer, and everything that stands on it is
// another: animals, names and road signs. Both follow the same three numbers, frame by frame, so
// moving the map never builds an animal or a picture again.
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
import { StyleSheet } from 'react-native';
import { Easing, useAnimatedReaction, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Hands } from '@/components/map/hands';
import { chooseNames, inTheWay, type Pin } from '@/components/map/names';
import { Scene } from '@/components/map/scene';
import { clampView, fitView, type Live, type View3 } from '@/components/map/view';
import type { Place, Point } from '@/lib/geo';

export { placeIcon, type Pin } from '@/components/map/names';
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
  const hit = useRef<(x: number, y: number) => (() => void) | undefined>(undefined);

  return (
    <Hands live={live} fly={fly} width={width} height={height} onDrag={onDrag} onSettle={settle} hit={hit} style={[styles.map, { width, height }]}>
      <Scene live={live} view={view} width={width} height={height} route={route} trails={trails} play={play} signs={signs} labels={labels} pins={pins} crowded={crowded} me={me} onPin={onPin} onPlace={onPlace} hit={hit} />
    </Hands>
  );
}

const styles = StyleSheet.create({
  map: { overflow: 'hidden', backgroundColor: '#1A1214' },
});
