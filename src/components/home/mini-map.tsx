// The little drawn map on the home screen: the roads and rivers around Skukuza and Lower Sabie,
// with your own sightings on it.
import { memo } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import { Colors } from '@/constants/theme';
import mini from '@/data/mini-map.json';
import type { Sighting } from '@/lib/sightings';

// The same sums that were used to draw the lines, so sightings land in the right place.
const spot = (latitude: number, longitude: number) => [(longitude - 31.63) * 195.65 + 216, (-24.93 - latitude) * 215 + 71.4];

export const MiniMap = memo(function MiniMap({ seen }: { seen: Sighting[] }) {
  const pins = seen
    .filter((item) => item.latitude !== undefined)
    .map((item) => spot(item.latitude!, item.longitude!))
    .filter(([x, y]) => x > 8 && x < 352 && y > 8 && y < 162)
    .slice(0, 12);
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 170" preserveAspectRatio="xMidYMid slice">
      <Path d={mini.rivers} stroke="rgba(92,205,222,0.75)" strokeWidth={2.2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <Path d={mini.gravel} stroke="rgba(240,205,150,0.75)" strokeWidth={1.1} fill="none" strokeLinejoin="round" />
      <Path d={mini.tar} stroke="#FFFFFF" strokeWidth={2.2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      {mini.camps.map(([x, y]) => (
        <Circle key={x} cx={x} cy={y} r={4.6} fill={Colors.ink} stroke="#FFFFFF" strokeWidth={2} />
      ))}
      {pins.map(([x, y], index) => (
        <Circle key={index} cx={x} cy={y} r={5} fill={Colors.sign} stroke={Colors.ink} strokeWidth={1.4} />
      ))}
    </Svg>
  );
});
