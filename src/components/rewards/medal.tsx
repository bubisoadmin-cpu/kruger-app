// The badge itself: an enamel medal with a metal rim. The rim gets richer with every tier, from a
// plain bronze coin to a cut diamond. Without a tier it's dark, with a ring that fills as you go.
import { memo, useId } from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { EMBLEMS, type Emblem } from '@/constants/emblems';
import { Colors } from '@/constants/theme';
import type { Tier } from '@/lib/rewards';

// Light, middle, shade, engraving.
type Metal = [string, string, string, string];
export const METALS: Record<Tier | 'enamel', Metal> = {
  bronze: ['#FFD2AE', '#CE8450', '#8C4C26', '#4B2412'],
  silver: ['#FFFFFF', '#C3CAD1', '#7E8893', '#3F4750'],
  gold: ['#FFF0B0', '#F2B632', '#B0760C', '#5A3A03'],
  platinum: ['#F4FFFE', '#9CCFCD', '#4E888D', '#1C444A'],
  diamond: ['#FFFFFF', '#A6DBFF', '#7E86F2', '#33307E'],
  enamel: ['#FFE9C4', '#D9B27C', '#8D6636', '#3B2612'],
};
const NUMBER: Record<Tier | 'enamel', number> = { enamel: 0, bronze: 1, silver: 2, gold: 3, platinum: 4, diamond: 5 };
const ENAMEL: Record<Emblem, [string, string]> = {
  kinds: ['#6E8F45', '#2C421D'],
  birds: ['#3E8DB0', '#143F55'],
  cats: ['#C0632F', '#5E2412'],
  prey: ['#7A5C9E', '#33224A'],
  photos: ['#4F6BA8', '#1E2A4C'],
  stamps: ['#B98534', '#553710'],
  dawn: ['#DB7A37', '#6E2718'],
  trips: ['#8A8F3E', '#3A3F16'],
  bingo: ['#B4476A', '#521A31'],
  puzzles: ['#3A9A8B', '#134842'],
  quiz: ['#8874C4', '#3A2E68'],
  care: ['#52A46B', '#1C4A2E'],
  sharing: ['#C45A8E', '#5C2145'],
  four: ['#C9482F', '#5B160F'],
  colours: ['#33A0B5', '#5B2E86'],
  book: ['#A5713A', '#4A2C12'],
  card: ['#B4476A', '#521A31'],
  south: ['#C0632F', '#4E1D12'],
  middle: ['#7C9440', '#2F3F18'],
  north: ['#C79A35', '#5A3E0E'],
};

const spot = (r: number, turn: number) => {
  const angle = turn * Math.PI * 2 - Math.PI / 2;
  return `${(60 + r * Math.cos(angle)).toFixed(1)} ${(60 + r * Math.sin(angle)).toFixed(1)}`;
};
// A coin with so many waves around its edge.
function edge(r: number, waves = 0, deep = 0, soft = 1) {
  const steps = waves ? waves * 12 : 90;
  const points = Array.from({ length: steps }, (_, i) => {
    const wave = waves ? Math.cos((waves * i * Math.PI * 2) / steps) : 0;
    return spot(r + deep * Math.sign(wave) * Math.abs(wave) ** soft, i / steps);
  });
  return `M${points.join('L')}Z`;
}
const TWELVE = Array.from({ length: 12 }, (_, i) => i);
const SHAPES: Record<Tier | 'enamel', string> = {
  enamel: edge(50),
  bronze: edge(53),
  silver: edge(53, 10, 2.2),
  gold: edge(53, 18, 3, 0.8),
  platinum: edge(53, 8, 4, 0.6),
  diamond: `M${TWELVE.map((i) => spot(58, i / 12)).join('L')}Z`,
};
// The cut sides of the diamond, one path for each tint.
const cut = (list: number[], side: (i: number) => string) => list.map(side).join('');
const outer = (i: number) => `M${spot(58, i / 12)}L${spot(58, (i + 1) / 12)}L${spot(44, (i + 0.5) / 12)}Z`;
const inner = (i: number) => `M${spot(44, (i - 0.5) / 12)}L${spot(44, (i + 0.5) / 12)}L${spot(58, i / 12)}Z`;
const FACETS = [
  ...['#FFFFFF', '#C9B8FF', '#8FD3FF', '#6F78EA'].map((tint, k) => ({ tint, d: cut(TWELVE.filter((i) => i % 4 === k), outer), opacity: 0.75 })),
  ...['#8FD3FF', '#FFFFFF', '#A99BFF', '#DDF3FF'].map((tint, k) => ({ tint, d: cut(TWELVE.filter((i) => i % 4 === k), inner), opacity: 0.6 })),
];
const RAYS = Array.from({ length: 24 }, (_, i) => `M60 60L${spot(41, i / 24)}L${spot(41, (i + 0.5) / 24)}Z`).join('');
const ROUND = 2 * Math.PI * 54;

type Props = { emblem: Emblem; tier?: Tier | 'enamel'; size: number; part?: number };
export const Medal = memo(function Medal({ emblem, tier, size, part = 0 }: Props) {
  // Screens you left stay loaded, so every medal needs names of its own for its colours.
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [light, dark] = ENAMEL[emblem];
  if (!tier)
    return (
      <Svg width={size} height={size} viewBox="0 0 120 120">
        <Circle cx={60} cy={60} r={54} fill="#2A2024" stroke="#43353A" strokeWidth={4} />
        {part > 0 ? <Circle cx={60} cy={60} r={54} fill="none" stroke={Colors.sign} strokeWidth={4} strokeLinecap="round" strokeDasharray={`${Math.max(0.02, Math.min(1, part)) * ROUND} ${ROUND}`} transform="rotate(-90 60 60)" /> : null}
        <Path d={EMBLEMS[emblem]} fill="#7B686E" transform="translate(33 33) scale(0.54)" />
      </Svg>
    );
  const [shine, metal, shade, ink] = METALS[tier];
  const number = NUMBER[tier];
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Defs>
        <LinearGradient id={`${id}rim`} x1="0.15" y1="0" x2="0.85" y2="1">
          <Stop offset="0" stopColor={shine} />
          <Stop offset="0.32" stopColor={metal} />
          <Stop offset="0.52" stopColor={shine} />
          <Stop offset="0.72" stopColor={metal} />
          <Stop offset="1" stopColor={shade} />
        </LinearGradient>
        <LinearGradient id={`${id}lip`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade} />
          <Stop offset="1" stopColor={shine} />
        </LinearGradient>
        <RadialGradient id={`${id}glaze`} cx="0.5" cy="0.36" r="0.7">
          <Stop offset="0" stopColor={light} />
          <Stop offset="1" stopColor={dark} />
        </RadialGradient>
        <LinearGradient id={`${id}mark`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shine} />
          <Stop offset="1" stopColor={metal} />
        </LinearGradient>
      </Defs>
      <Path d={SHAPES[tier]} fill={`url(#${id}rim)`} stroke={shade} strokeWidth={1} />
      {tier === 'diamond' ? FACETS.map((one, i) => <Path key={i} d={one.d} fill={one.tint} opacity={one.opacity} />) : null}
      <Circle cx={60} cy={60} r={43.5} fill={`url(#${id}lip)`} />
      <Circle cx={60} cy={60} r={41} fill={`url(#${id}glaze)`} />
      <Path d={RAYS} fill="#FFFFFF" opacity={0.07} />
      <G transform="translate(32 32) scale(0.56)">
        <Path d={EMBLEMS[emblem]} fill={dark} opacity={0.8} transform="translate(0 5)" />
        <Path d={EMBLEMS[emblem]} fill={`url(#${id}mark)`} />
      </G>
      <Path d="M24 47A38 38 0 0 1 96 47A60 34 0 0 1 24 47Z" fill="#FFFFFF" opacity={0.1} />
      {Array.from({ length: number }, (_, i) => {
        const angle = Math.PI / 2 + (i - (number - 1) / 2) * 0.17;
        return <Circle key={i} cx={60 + 47.4 * Math.cos(angle)} cy={60 + 47.4 * Math.sin(angle)} r={1.9} fill={ink} />;
      })}
    </Svg>
  );
});
