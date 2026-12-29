// The outline of a drive, as a small drawing.
import { useMemo } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import { Colors } from '@/constants/theme';
import type { Point } from '@/lib/geo';

type Props = { points: Point[]; width: number | `${number}%`; height: number | `${number}%`; box?: [number, number]; color?: string };

export function RouteShape({ points, width, height, box: [w, h] = [170, 108], color = Colors.sign }: Props) {
  const { path, ends } = useMemo(() => {
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const { x, y } of points) {
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    const scale = Math.min((w - 34) / (right - left || 1), (h - 30) / (bottom - top || 1));
    const place = (point: Point) => [w / 2 + (point.x - (left + right) / 2) * scale, h / 2 + (point.y - (top + bottom) / 2) * scale];
    const step = Math.max(1, Math.floor(points.length / 160));
    const line = points.filter((_, index) => index % step === 0 || index === points.length - 1).map(place);
    return { path: `M${line.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`, ends: [line[0], line[line.length - 1]] };
  }, [points, w, h]);
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${w} ${h}`}>
      <Path d={path} stroke="rgba(12,10,14,0.55)" strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={path} stroke={color} strokeWidth={4.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {ends.map(([x, y], index) => (
        <Circle key={index} cx={x} cy={y} r={6} fill="#FFFFFF" stroke={Colors.ink} strokeWidth={2} />
      ))}
    </Svg>
  );
}
