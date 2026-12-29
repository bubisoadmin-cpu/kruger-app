// A small drawn map of one day: the roads around where you were, your drive, and what you saw.
import { Image } from 'expo-image';
import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { figureOf } from '@/constants/figures';
import { getSpecies } from '@/constants/species';
import { Fonts } from '@/constants/theme';
import { PLACES, ROADS, toMap, type Point } from '@/lib/geo';
import type { Trail } from '@/lib/location';
import type { Sighting } from '@/lib/sightings';

type Props = { trails: Trail[]; sightings: Sighting[]; width: number; height: number };

export const DayMap = memo(function DayMap({ trails, sightings, width, height }: Props) {
  const drawing = useMemo(() => {
    const seen = sightings.filter((item) => item.latitude !== undefined).map((item) => ({ item, ...toMap(item.latitude!, item.longitude!) }));
    const all: Point[] = [...trails.flatMap((trail) => trail.points), ...seen];
    if (!all.length) return undefined;
    const xs = all.map((point) => point.x);
    const ys = all.map((point) => point.y);
    const [cx, cy] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    // At least 14 km across, so there are always some roads to recognise.
    const scale = Math.min((width - 70) / Math.max(1400, Math.max(...xs) - Math.min(...xs)), (height - 60) / Math.max(700, Math.max(...ys) - Math.min(...ys)));
    const place = ({ x, y }: Point): [number, number] => [width / 2 + (x - cx) * scale, height / 2 + (y - cy) * scale];
    const line = (points: Point[]) => {
      let path = '';
      let last: [number, number] | undefined;
      points.forEach((point, index) => {
        const at = place(point);
        if (last && index < points.length - 1 && Math.abs(at[0] - last[0]) + Math.abs(at[1] - last[1]) < 2) return;
        path += `${index ? 'L' : 'M'}${at[0].toFixed(1)} ${at[1].toFixed(1)}`;
        last = at;
      });
      return path;
    };
    const near = (point: Point) => Math.abs(point.x - cx) * scale < width / 2 + 40 && Math.abs(point.y - cy) * scale < height / 2 + 40;
    const roads = { tar: '', gravel: '' };
    const signs: { name: string; at: [number, number] }[] = [];
    for (const road of ROADS) {
      if (!road.name || !road.points.some(near)) continue;
      roads[road.tar ? 'tar' : 'gravel'] += line(road.points);
      const at = place(road.points[road.points.length >> 1]);
      const clear = at[0] > 24 && at[0] < width - 24 && at[1] > 14 && at[1] < height - 14;
      if (clear && signs.length < 7 && signs.every((sign) => sign.name !== road.name && Math.hypot(sign.at[0] - at[0], sign.at[1] - at[1]) > 58)) signs.push({ name: road.name, at });
    }
    return {
      ...roads,
      signs,
      drives: trails.map((trail) => line(trail.points)).join(''),
      camps: PLACES.filter((one) => one.kind === 'camp' && near(one)).map((one) => ({ name: one.name, at: place(one) })),
      pins: seen.slice(-14).map(({ item, ...point }) => ({ item, at: place(point) })),
    };
  }, [trails, sightings, width, height]);

  if (!drawing) return null;
  return (
    <View style={[styles.box, { width, height }]}>
      <Svg width={width} height={height}>
        <Path d={drawing.gravel} stroke="#D9BE90" strokeWidth={1.6} fill="none" strokeLinejoin="round" />
        <Path d={drawing.tar} stroke="#9C8B77" strokeWidth={2.8} fill="none" strokeLinejoin="round" />
        <Path d={drawing.drives} stroke="#2E7DF6" strokeWidth={4} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        {drawing.camps.map(({ name, at: [x, y] }) => (
          <Circle key={name} cx={x} cy={y} r={5} fill="#FFFFFF" stroke="#4A3524" strokeWidth={2.4} />
        ))}
      </Svg>
      {drawing.signs.map(({ name, at: [x, y] }) => (
        <View key={name} style={[styles.signBox, { left: x - 30, top: y - 9 }]}>
          <Text style={styles.sign}>{name}</Text>
        </View>
      ))}
      {drawing.camps.map(({ name, at: [x, y] }) => (
        <Text key={name} style={[styles.camp, x > width - 90 ? { right: width - x + 9 } : { left: x + 9 }, { top: y - 9 }]}>
          {name}
        </Text>
      ))}
      {drawing.pins.map(({ item, at: [x, y] }) => {
        const figure = figureOf(item.species);
        return figure ? (
          <Image key={item.id} source={figure?.source} contentFit="contain" style={[styles.figure, { left: x - 21, top: y - 32 }]} />
        ) : (
          <Image key={item.id} source={getSpecies(item.species)?.photo} contentFit="cover" style={[styles.pin, { left: x - 13, top: y - 13 }]} />
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  box: { overflow: 'hidden', borderRadius: 14, backgroundColor: '#EFE3C8' },
  signBox: { position: 'absolute', width: 60, alignItems: 'center' },
  sign: { overflow: 'hidden', borderRadius: 4, paddingHorizontal: 5, paddingTop: 3, fontFamily: Fonts.bold, fontSize: 11, lineHeight: 14, color: '#4A3524', backgroundColor: '#FFF6E0' },
  camp: { position: 'absolute', fontFamily: Fonts.bold, fontSize: 13, lineHeight: 18, paddingTop: 1, color: '#2A1C14' },
  figure: { position: 'absolute', width: 42, height: 38 },
  pin: { position: 'absolute', width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: '#FFFFFF' },
});
