// How the jigsaw draws its pieces and its board. pictures.web.tsx is the version for web pages.
import { memo, useMemo } from 'react';
import Svg, { ClipPath, Defs, G, Image as SvgImage, Path } from 'react-native-svg';

import type { Picture } from '@/hooks/use-picture';
import { frameOf, type Piece, type Puzzle, type Units } from '@/lib/jigsaw';

export type PieceProps = { piece: Piece; puzzle: Puzzle; picture: Picture; units: Units; size: number };
export type BoardProps = {
  puzzle: Puzzle;
  picture: Picture;
  units: Units;
  done: Set<number>;
  outlines: boolean;
  faded: boolean; // the finished picture shows through, very pale
  whole: boolean;
  finished: boolean;
  width: number;
  height: number;
};

export const FADED = 0.32;
export const lineOf = (puzzle: Puzzle) => Math.min(3, puzzle.cell.w / 26);
export const seamOf = (puzzle: Puzzle) => Math.min(2.2, puzzle.cell.w / 40);

export const PieceArt = memo(function PieceArt({ piece, puzzle, picture, units, size }: PieceProps) {
  const { x, y, reach } = frameOf(piece, puzzle);
  const name = `piece${piece.id}`;
  return (
    <Svg width={size} height={size} viewBox={`${x} ${y} ${reach} ${reach}`}>
      <Defs>
        <ClipPath id={name}>
          <Path d={piece.path} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${name})`}>
        <SvgImage href={{ uri: picture.uri }} width={units.w} height={units.h} preserveAspectRatio="none" />
      </G>
      <Path d={piece.path} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth={reach / 80} />
    </Svg>
  );
});

// Every piece in place is one shape cut out of one picture, so 500 pieces stay as fast as 24.
export const BoardArt = memo(function BoardArt({ puzzle, picture, units, done, outlines, faded, whole, finished, width, height }: BoardProps) {
  const placed = useMemo(() => puzzle.pieces.filter((piece) => done.has(piece.id)).map((piece) => piece.path).join(''), [puzzle, done]);
  const every = useMemo(() => puzzle.pieces.map((piece) => piece.path).join(''), [puzzle]);
  const all = finished || whole;
  const photo = (opacity: number) => <SvgImage href={{ uri: picture.uri }} width={units.w} height={units.h} preserveAspectRatio="none" opacity={opacity} />;
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${units.w} ${units.h}`}>
      <Defs>
        <ClipPath id="placed">
          <Path d={placed || 'M0 0Z'} />
        </ClipPath>
      </Defs>
      <Path d={`M0 0H${units.w}V${units.h}H0Z`} fill="#CFC6B8" />
      {faded && !all ? photo(FADED) : null}
      {outlines && !all ? <Path d={every} fill="none" stroke="rgba(70,48,38,0.62)" strokeWidth={lineOf(puzzle)} /> : null}
      <G clipPath={all ? undefined : 'url(#placed)'}>{photo(1)}</G>
      {whole ? null : <Path d={placed} fill="none" stroke={finished ? 'rgba(20,12,10,0.22)' : 'rgba(20,12,10,0.5)'} strokeWidth={seamOf(puzzle)} />}
    </Svg>
  );
});
