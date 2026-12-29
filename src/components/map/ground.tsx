// The ground of the map on a phone: satellite pictures that slide and grow, and roads over them.
// The roads are drawn again when the map has moved a lot. The old drawing stays until the new one
// is on the screen, so nothing blinks. (In a browser, ground.web.tsx is used instead.)
import { Image } from 'expo-image';
import { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { EDGES } from '@/components/map/edges';
import { TILE, TILES_FROM, type Live, type View3 } from '@/components/map/view';
import { PARK_PICTURE, TILES } from '@/constants/map-tiles';
import { Colors } from '@/constants/theme';
import { MAP_HEIGHT, MAP_WIDTH, type Point } from '@/lib/geo';

export type GroundProps = {
  live: Live;
  view: View3; // where the map came to rest last
  width: number;
  height: number;
  route?: Point[];
  trails?: Point[][];
  play?: { points: Point[]; part: SharedValue<number> };
};

const PICTURE = 1 / 16; // size the pictures are laid out at, before they are scaled
const LivePath = Animated.createAnimatedComponent(Path);

export function Ground({ live, view, width, height, route, trails, play }: GroundProps) {
  const { cx, cy, s } = live;
  const picture = useAnimatedStyle(() => ({
    transform: [
      { translateX: width / 2 - cx.get() * s.get() },
      { translateY: height / 2 - cy.get() * s.get() },
      { scale: s.get() / PICTURE },
    ],
  }));
  const [layers, setLayers] = useState([view]);
  if (layers[layers.length - 1] !== view) setLayers([layers[layers.length - 1], view]);
  useEffect(() => {
    const timer = setTimeout(() => setLayers([view]), 160);
    return () => clearTimeout(timer);
  }, [view]);

  return (
    <View style={[StyleSheet.absoluteFill, styles.untouched]}>
      <Animated.View style={[styles.picture, picture]}>
        <Satellite view={view} width={width} height={height} />
      </Animated.View>
      {layers.map((one) => (
        <Lines key={`${one.cx}/${one.cy}/${one.s}`} view={one} live={live} width={width} height={height} route={route} trails={trails} play={play} />
      ))}
    </View>
  );
}

const Satellite = memo(function Satellite({ view, width, height }: { view: View3; width: number; height: number }) {
  const tiles =
    view.s < TILES_FROM
      ? []
      : TILES.filter(
          (tile) =>
            Math.abs((tile.x + 0.5) * TILE - view.cx) < width / view.s + TILE / 2 && Math.abs((tile.y + 0.5) * TILE - view.cy) < height / view.s + TILE / 2,
        );
  return (
    <>
      <Image source={PARK_PICTURE} style={StyleSheet.absoluteFill} contentFit="fill" allowDownscaling={false} priority="high" />
      {tiles.map((tile) => (
        <Image
          key={`${tile.x}-${tile.y}`}
          source={tile.source}
          allowDownscaling={false}
          transition={160}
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

type LinesProps = Omit<GroundProps, 'view'> & { view: View3 };
const Lines = memo(function Lines({ view, live: { cx, cy, s: scale }, width, height, route, trails, play }: LinesProps) {
  // Twice the size of the screen, so there is map to see while you drag.
  const [w, h] = [width * 2, height * 2];
  const { s } = view;
  const follow = useAnimatedStyle(() => ({
    transform: [
      { translateX: (view.cx - cx.get()) * scale.get() },
      { translateY: (view.cy - cy.get()) * scale.get() },
      { scale: scale.get() / view.s },
    ],
  }));

  const drawing = useMemo(() => {
    const measured = { long: 0 }; // how long the last line was, on the screen
    const line = (points: Point[]) => {
      let path = '';
      let [lastX, lastY] = [NaN, NaN];
      let long = 0;
      points.forEach((point, i) => {
        const [x, y] = [(point.x - view.cx) * s + w / 2, (point.y - view.cy) * s + h / 2];
        // Skip points too close together to see.
        if (i > 0 && i < points.length - 1 && Math.abs(x - lastX) + Math.abs(y - lastY) < 1.6) return;
        if (i) long += Math.hypot(x - lastX, y - lastY);
        path += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
        [lastX, lastY] = [x, y];
      });
      measured.long = long;
      return path;
    };
    const [halfX, halfY] = [w / 2 / s, h / 2 / s];
    let [tar, gravel, other] = ['', '', ''];
    for (const { road, left, right, top, bottom } of EDGES) {
      if (right < view.cx - halfX || left > view.cx + halfX || bottom < view.cy - halfY || top > view.cy + halfY) continue;
      if (!road.name) {
        if (s > 0.05) other += line(road.points);
      } else if (road.tar) tar += line(road.points);
      else gravel += line(road.points);
    }
    const watched = play ? line(play.points) : '';
    const watchedLong = measured.long || 1;
    return { tar, gravel, other, watched, watchedLong, route: route?.length ? line(route) : '', trails: trails?.map(line).join('') };
  }, [view, s, w, h, route, trails, play]);

  const part = play?.part;
  const filled = useAnimatedProps(() => ({ strokeDashoffset: drawing.watchedLong * (1 - (part?.get() ?? 0)) }));
  const thick = s > 0.15 ? 1.5 : s > 0.05 ? 1.1 : 0.75;
  const round = { fill: 'none', strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

  return (
    <Animated.View style={[styles.lines, { left: -width / 2, top: -height / 2, width: w, height: h }, follow]}>
      <Svg width={w} height={h}>
        <Path d={drawing.other} stroke="rgba(255,255,255,0.4)" strokeWidth={1.2 * thick} fill="none" strokeDasharray="4 4" />
        <Path d={drawing.gravel + drawing.tar} stroke="rgba(24,17,13,0.6)" strokeWidth={5 * thick} {...round} />
        <Path d={drawing.gravel} stroke="#EBD3A9" strokeWidth={2 * thick} {...round} />
        <Path d={drawing.tar} stroke="#FFFFFF" strokeWidth={3 * thick} {...round} />
        {drawing.trails ? <Path d={drawing.trails} stroke="#5CC8FF" strokeWidth={4} {...round} /> : null}
        {drawing.route ? (
          <>
            <Path d={drawing.route} stroke="rgba(16,12,10,0.7)" strokeWidth={9} {...round} />
            <Path d={drawing.route} stroke={Colors.sign} strokeWidth={5.5} {...round} />
          </>
        ) : null}
        {drawing.watched ? (
          <>
            <Path d={drawing.watched} stroke="rgba(16,12,10,0.7)" strokeWidth={9} {...round} />
            <Path d={drawing.watched} stroke="#FFF3D0" strokeOpacity={0.6} strokeWidth={5} {...round} />
            <LivePath
              d={drawing.watched}
              animatedProps={filled}
              stroke={Colors.sign}
              strokeWidth={5.5}
              strokeDasharray={[drawing.watchedLong, drawing.watchedLong]}
              fill="none"
              strokeLinejoin="round"
            />
          </>
        ) : null}
      </Svg>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  untouched: { pointerEvents: 'none' },
  picture: { position: 'absolute', left: 0, top: 0, width: MAP_WIDTH * PICTURE, height: MAP_HEIGHT * PICTURE, transformOrigin: '0 0' },
  lines: { position: 'absolute' },
});
