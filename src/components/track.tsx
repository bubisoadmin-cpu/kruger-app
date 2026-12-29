// A footprint, drawn as if pressed into sand. Our own drawings: they show the shape, not the size.
import { Fragment, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import type { TrackKind } from '@/constants/tracks';

const pad = (x: number, y: number, rx: number, ry: number, turn = 0) => (
  <Ellipse key={`${x}-${y}`} cx={x} cy={y} rx={rx} ry={ry} transform={`rotate(${turn} ${x} ${y})`} />
);
// A thin claw mark, pointing away from the foot.
const claw = (x: number, y: number, length: number, turn = 0, w = 1.8) => (
  <Path key={`c${x}-${y}`} d={`M${x - w} ${y} Q${x} ${y - length * 1.3} ${x + w} ${y} Z`} transform={`rotate(${turn} ${x} ${y})`} />
);
const both = (d: string) => (
  <>
    <Path d={d} />
    <Path d={d} transform="translate(100 0) scale(-1 1)" />
  </>
);

// One toe of a bird: soft pads in a row, each thinner than the last, then the claw.
function toe(turn: number, length: number, w: number, nail = 5, x = 50, y = 66) {
  const parts = length > 30 ? 4 : length > 18 ? 3 : 2;
  const step = length / parts;
  return (
    <G key={turn} transform={`rotate(${turn} ${x} ${y})`}>
      {Array.from({ length: parts }, (_, i) => (
        <Ellipse key={i} cx={x} cy={y - step * (i + 0.5)} rx={w * (1 - i * 0.12)} ry={step * 0.56} />
      ))}
      <Path d={`M${x - w * 0.42} ${y - length + 1} L${x} ${y - length - nail} L${x + w * 0.42} ${y - length + 1} Z`} />
    </G>
  );
}
const heel = (r: number) => <Circle cx={50} cy={66} r={r} />;

const CAT_PAD =
  'M50 52 C60 52 65 60 72 68 C80 77 78 91 68 91.5 C63 91.7 62 88.5 58 88.5 C55 88.5 54 92.5 50 92.5 C46 92.5 45 88.5 42 88.5 C38 88.5 37 91.7 32 91.5 C22 91 20 77 28 68 C35 60 40 52 50 52 Z';
const DOG_PAD =
  'M50 58 C57 58 61 64 68 72 C76 81 72 91 63 90.5 C58 90.2 55 86.5 50 86.5 C45 86.5 42 90.2 37 90.5 C28 91 24 81 32 72 C39 64 43 58 50 58 Z';
const catToes = (
  <>
    {pad(26, 50, 8, 11.5, -22)}
    {pad(41, 32, 8.4, 12.5, -7)}
    {pad(61, 32, 8.4, 12.5, 8)}
    {pad(75, 51, 8, 11.5, 22)}
  </>
);

const DRAWN: Record<TrackKind, ReactNode> = {
  cat: <>{catToes}<Path d={CAT_PAD} /></>,
  cheetah: <>{catToes}{claw(20.5, 36, 6, -22)}{claw(39, 17, 6, -7)}{claw(63, 17, 6, 8)}{claw(80.5, 37, 6, 22)}<Path d={CAT_PAD} /></>,
  dog: (
    <>
      {pad(29, 55, 7.6, 12, -12)}
      {pad(41.5, 34, 7.8, 13, -3)}
      {pad(58.5, 34, 7.8, 13, 3)}
      {pad(71, 55, 7.6, 12, 12)}
      {claw(26, 40, 7, -12, 2)}
      {claw(41, 18, 7, -3, 2)}
      {claw(59, 18, 7, 3, 2)}
      {claw(74, 40, 7, 12, 2)}
      <Path d={DOG_PAD} />
    </>
  ),
  hyena: (
    <>
      {pad(27, 48, 9, 13, -20)}
      {pad(42, 31, 9.2, 14, -4)}
      {pad(61, 31, 9.2, 14, 6)}
      {pad(77, 50, 9, 13, 22)}
      {claw(21.5, 33, 5, -20, 2.8)}
      {claw(41, 15, 5, -4, 2.8)}
      {claw(62.5, 15, 5, 6, 2.8)}
      {claw(83, 36, 5, 22, 2.8)}
      <Path d="M46 54 C60 50 70 60 77 69 C84 79 78 88 68 88 C59 88 54 94 42 96 C28 98 19 90 22 77 C25 65 34 57 46 54 Z" />
    </>
  ),
  badger: (
    <>
      {pad(22, 55, 5.6, 8, -18)}
      {pad(35, 46, 6, 8.6, -8)}
      {pad(50, 43, 6, 8.8)}
      {pad(65, 46, 6, 8.6, 8)}
      {pad(78, 55, 5.6, 8, 18)}
      {claw(15.5, 36, 13, -18, 2)}
      {claw(31, 24, 14, -8, 2)}
      {claw(50, 20, 14, 0, 2)}
      {claw(69, 24, 14, 8, 2)}
      {claw(84.5, 36, 13, 18, 2)}
      <Path d="M50 57 C64 57 76 65 77 76 C78 85 68 86 61 83 C54 80 46 80 39 83 C32 86 22 85 23 76 C24 65 36 57 50 57 Z" />
      {pad(41, 95, 7, 5)}
    </>
  ),
  mongoose: (
    <>
      {pad(24, 58, 5, 7.6, -24)}
      {pad(37, 43, 5.4, 8.6, -8)}
      {pad(52, 39, 5.4, 8.8)}
      {pad(67, 45, 5.4, 8.6, 10)}
      {pad(77, 61, 5, 7.6, 24)}
      {claw(20, 47, 6, -24, 1.4)}
      {claw(35, 31, 7, -8, 1.4)}
      {claw(52, 27, 7, 0, 1.4)}
      {claw(69, 33, 7, 10, 1.4)}
      {claw(81, 50, 6, 24, 1.4)}
      {pad(37, 72, 8, 8.5, -20)}
      {pad(52, 64, 8, 8)}
      {pad(66, 74, 8, 8.5, 20)}
    </>
  ),
  squirrel: (
    <>
      <G transform="translate(-19 12) scale(.72)">
        {pad(34, 44, 4.6, 8, -18)}{pad(46, 35, 4.6, 8.6, -4)}{pad(59, 35, 4.6, 8.6, 6)}{pad(71, 45, 4.6, 8, 20)}
        {pad(42, 60, 6.4, 6.4)}{pad(63, 60, 6.4, 6.4)}{pad(52.5, 55, 6, 5.6)}{pad(44, 78, 6, 7)}{pad(62, 78, 6, 7)}
      </G>
      <G transform="translate(35 4) scale(.76)">
        {pad(28, 47, 4.6, 8, -30)}{pad(39, 33, 4.6, 9, -10)}{pad(50, 29, 4.6, 9)}{pad(61, 33, 4.6, 9, 10)}{pad(73, 49, 4.6, 8, 32)}
        <Path d="M50 46 C62 46 68 54 65 64 C62 76 60 90 57 104 C55 112 45 112 43 104 C40 90 38 76 35 64 C32 54 38 46 50 46 Z" />
      </G>
    </>
  ),
  baboon: (
    <>
      <G transform="translate(-20 -2) scale(.74)">
        {pad(35, 32, 4.8, 14, -14)}{pad(47, 26, 5, 15, -4)}{pad(59, 27, 5, 15, 5)}{pad(71, 35, 4.6, 13, 16)}{pad(82, 70, 4.8, 11, 52)}
        <Path d="M52 48 C68 48 78 58 76 72 C74 86 64 94 54 93 C40 92 31 80 32 66 C33 54 40 48 52 48 Z" />
      </G>
      <G transform="translate(41 20) scale(.74)">
        {pad(36, 27, 4.8, 9, -12)}{pad(47, 21, 5, 10, -3)}{pad(58, 22, 5, 10, 4)}{pad(69, 28, 4.6, 9, 12)}{pad(22, 58, 5.6, 14, -38)}
        <Path d="M52 34 C67 34 75 42 73 56 C71 72 68 88 62 104 C58 114 45 114 42 104 C38 90 32 76 32 58 C32 42 38 34 52 34 Z" />
      </G>
    </>
  ),
  elephant: (
    <>
      <Circle cx={31} cy={44} r={25} />
      <Ellipse cx={74} cy={76} rx={19} ry={27} />
    </>
  ),
  hippo: (
    <>
      {pad(19, 56, 9.5, 15, -34)}
      {pad(38, 30, 10, 17, -10)}
      {pad(62, 30, 10, 17, 10)}
      {pad(81, 56, 9.5, 15, 34)}
      <Path d="M50 44 C68 44 78 60 77 76 C76 92 64 98 50 98 C36 98 24 92 23 76 C22 60 32 44 50 44 Z" />
    </>
  ),
  zebra: (
    <Path
      fillRule="evenodd"
      d="M50 14 C73 14 84 36 83 60 C82 80 76 95 66 98 C60 99 58 92 55 80 L50 58 L45 80 C42 92 40 99 34 98 C24 95 18 80 17 60 C16 36 27 14 50 14 Z"
    />
  ),
  buffalo: both('M47.5 20 C28 18 13 42 14 68 C15 90 33 101 43 94 C49 89 49 76 48.5 58 Z'),
  giraffe: both('M48 9 C36 8 26 22 23 48 C20 74 19 98 27 104 C36 109 46 105 47.5 94 C49 72 49 36 48 9 Z'),
  antelope: both('M47 14 C39 22 27 46 26 70 C25 88 32 97 40 95 C47 93 48 82 48 66 C48 44 48 26 47 14 Z'),
  klipspringer: both('M44 32 C35 34 29 46 30 60 C31 74 36 82 41 81 C46 80 47 68 47 56 C47 42 47 31 44 32 Z'),
  warthog: (
    <>
      {both('M46.5 24 C33 24 24 40 24 58 C24 76 32 84 40 82 C47 80 48 68 48 54 C48 40 48 28 46.5 24 Z')}
      {pad(26, 98, 4.5, 6.5, 18)}
      {pad(74, 98, 4.5, 6.5, -18)}
    </>
  ),
  talons: <>{toe(-44, 38, 5.6, 9)}{toe(0, 46, 5.8, 10)}{toe(42, 37, 5.6, 9)}{toe(176, 27, 5.8, 11)}{heel(8)}</>,
  perch: <>{toe(-28, 34, 2.9, 7)}{toe(0, 42, 3, 7)}{toe(28, 34, 2.9, 7)}{toe(180, 33, 3.2, 10)}{heel(3.6)}</>,
  ground: <>{toe(-46, 38, 4.4, 5)}{toe(0, 46, 4.6, 5)}{toe(46, 38, 4.4, 5)}{pad(47, 87, 2.8, 5, 12)}{heel(6)}</>,
  wader: <>{toe(-54, 43, 2.7, 5)}{toe(-2, 52, 2.8, 5)}{toe(50, 44, 2.7, 5)}{toe(170, 27, 2.6, 5)}{heel(4.4)}</>,
  three: <>{toe(-48, 40, 4.4, 4, 50, 78)}{toe(0, 50, 4.6, 4, 50, 78)}{toe(48, 40, 4.4, 4, 50, 78)}<Circle cx={50} cy={78} r={6.4} /></>,
  ostrich: (
    <>
      <Path d="M44 12 C55 14 60 34 59 58 C58 84 54 102 43 103 C31 104 27 88 28 62 C29 36 34 11 44 12 Z" />
      <Path d="M71 45 C78 46 80 56 77 67 C74 80 67 90 61 88 C57 86 60 76 62 66 C64 55 66 44 71 45 Z" />
      {claw(44, 14, 8, 2, 3)}
    </>
  ),
  twotwo: <>{toe(-22, 40, 4, 8, 50, 60)}{toe(24, 38, 4, 8, 50, 60)}{toe(148, 34, 4, 8, 50, 60)}{toe(-150, 36, 4, 8, 50, 60)}<Circle cx={50} cy={60} r={5.6} /></>,
  joined: (
    <>
      {toe(-20, 36, 3.6, 6)}{toe(0, 43, 3.7, 6)}{toe(20, 34, 3.6, 6)}{toe(180, 25, 3.6, 7)}{heel(5)}
      <Path d="M50 68 L42 45 Q50 40 58 45 Z" />
    </>
  ),
  webbed: (
    <>
      {toe(-34, 50, 3, 4, 50, 86)}{toe(0, 58, 3.1, 4, 50, 86)}{toe(34, 50, 3, 4, 50, 86)}
      <Path opacity={0.5} d="M50 90 L22 45 Q37 49 50 29 Q63 49 78 45 Z" />
      <Circle cx={47} cy={101} r={2.4} />
    </>
  ),
  cormorant: (
    <>
      {toe(-62, 34, 3, 4, 56, 82)}{toe(-24, 50, 3, 4, 56, 82)}{toe(8, 58, 3.1, 4, 56, 82)}{toe(36, 60, 3, 4, 56, 82)}
      <Path opacity={0.5} d="M56 86 L27 66 Q35 53 36 38 Q50 44 64 25 Q74 38 91 35 Z" />
    </>
  ),
  long: <>{toe(-38, 48, 1.9, 9)}{toe(2, 50, 1.9, 8)}{toe(40, 48, 1.9, 9)}{toe(174, 31, 1.9, 11)}{heel(3)}</>,
  mousebird: <>{toe(-34, 34, 3, 9, 50, 84)}{toe(-11, 46, 3.1, 9, 50, 84)}{toe(12, 45, 3.1, 9, 50, 84)}{toe(35, 33, 3, 9, 50, 84)}<Circle cx={50} cy={84} r={5} /></>,
};

// Fine lines that show up lighter inside the print.
const LINES: Partial<Record<TrackKind, string>> = {
  elephant:
    'M12 36 L24 40 L31 30 L42 34 L52 28 M24 40 L22 54 L33 60 M42 34 L44 48 L33 60 L36 67 M44 48 L55 46 M22 54 L10 55 M60 66 L70 70 L78 60 L90 66 M70 70 L68 84 L78 90 L82 76 L78 60 M82 76 L92 82 M68 84 L58 88 M78 90 L75 101',
};

export function Track({ kind, size = 144 }: { kind: TrackKind; size?: number }) {
  const lines = LINES[kind];
  return (
    <View style={[styles.sand, { width: size, height: size }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox="-5 2 110 110">
        {/* The light edge first, then the print itself, so it looks pressed in. */}
        <G fill="#FFF3D6" transform="translate(1.6 1.8)">
          <Fragment>{DRAWN[kind]}</Fragment>
        </G>
        <G fill="#6B4A2E">
          <Fragment>{DRAWN[kind]}</Fragment>
        </G>
        {lines ? <Path d={lines} stroke="#A98357" strokeWidth={1.1} fill="none" strokeLinecap="round" /> : null}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  sand: { borderRadius: 22, overflow: 'hidden', backgroundColor: '#D9B98A', experimental_backgroundImage: 'linear-gradient(150deg, #E6CBA0 0%, #CFA974 100%)' },
});
