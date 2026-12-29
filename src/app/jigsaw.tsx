// The jigsaw table: drag pieces up from the tray. A piece clicks in when it is in the right place.
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { memo, useMemo, useRef, useState, type ComponentRef } from 'react';
import { FlatList, Platform, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Image as SvgImage, Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { Chip, RoundButton, SignButton } from '@/components/buttons';
import { ZoomPane, type ZoomHandle } from '@/components/zoom-pane';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { usePicture, type Picture } from '@/hooks/use-picture';
import { crafts, saveCraft, type Craft } from '@/lib/crafts';
import { cut, shuffled, type Piece, type Puzzle } from '@/lib/jigsaw';

const UNITS = 1000; // the picture is always 1000 units wide, whatever the screen

export default function JigsawScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const craft = crafts.use().find((one) => one.id === id && one.kind === 'jigsaw');
  if (!craft) return <Lost />;
  return <Table craft={craft} />;
}

function Lost() {
  const { insets, gutter } = useLayout();
  return (
    <View style={[styles.screen, { paddingTop: insets.top + Spacing.lg, paddingHorizontal: gutter, gap: Spacing.lg }]}>
      <Text style={styles.text}>This jigsaw isn’t on this device.</Text>
      <SignButton label="Start a new one" onPress={() => router.replace({ pathname: '/start', params: { kind: 'jigsaw' } })} />
    </View>
  );
}

function Table({ craft }: { craft: Craft }) {
  const { picture, failed } = usePicture(craft);
  const { insets, gutter } = useLayout();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/create'));
  return (
    <View style={[styles.screen, { paddingTop: insets.top + 10 }]}>
      <View style={[styles.bar, { paddingHorizontal: gutter }]}>
        <RoundButton icon="chevron-back" label="Back" onPress={back} />
        {picture ? null : <Text style={styles.text}>{failed ? 'That picture is no longer here.' : 'Cutting the pieces…'}</Text>}
      </View>
      {picture ? <Board craft={craft} picture={picture} /> : null}
    </View>
  );
}

function Board({ craft, picture }: { craft: Craft; picture: Picture }) {
  const { width, height, insets, gutter } = useLayout();
  const units = { w: UNITS, h: (UNITS * picture.height) / picture.width };
  const puzzle = useMemo(() => cut(UNITS, (UNITS * picture.height) / picture.width, craft.size), [picture, craft.size]);
  const boardWidth = Math.min(width - gutter * 2, ((height - insets.top - insets.bottom - 290) * units.w) / units.h, 1000);
  const boardHeight = (boardWidth * units.h) / units.w;
  const scale = boardWidth / UNITS;
  // Bigger pieces in the tray when the screen has room to spare.
  const tray = Math.max(84, Math.min(132, height - insets.top - insets.bottom - boardHeight - 260));

  const pane = useRef<ZoomHandle>(null);
  const board = useRef<ComponentRef<typeof View>>(null);
  const screen = useRef<ComponentRef<typeof View>>(null);
  const [edges, setEdges] = useState(false);
  const [ghost, setGhost] = useState(true);
  const [held, setHeld] = useState<{ piece: Piece; size: number }>();
  const origin = useRef({ x: 0, y: 0 });
  const fingerX = useSharedValue(-500);
  const fingerY = useSharedValue(-500);

  const done = useMemo(() => new Set(craft.done), [craft.done]);
  const order = useMemo(() => shuffled(puzzle.pieces.map((piece) => piece.id), craft.size * 7 + 3), [puzzle, craft.size]);
  const left = useMemo(
    () => order.filter((id) => !done.has(id) && (!edges || puzzle.pieces[id].edge)).map((id) => puzzle.pieces[id]),
    [order, done, edges, puzzle],
  );
  const finished = done.size >= puzzle.pieces.length;

  const place = (ids: number[]) => {
    saveCraft(craft.id, { done: [...craft.done, ...ids], total: puzzle.pieces.length });
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const pickUp = (piece: Piece) => {
    board.current?.measureInWindow((x, y) => {
      origin.current = { x, y };
    });
    setHeld({ piece, size: pane.current?.locate(0, 0).zoom ?? 1 });
  };

  const drop = (piece: Piece, x: number, y: number) => {
    setHeld(undefined);
    // The piece is held a little above the finger, so you can see it.
    const spot = pane.current!.locate(x - origin.current.x, y - LIFT - origin.current.y);
    const want = {
      x: (piece.column + 0.5) * puzzle.cell.w * scale,
      y: (piece.row + 0.5) * puzzle.cell.h * scale,
    };
    const near = Math.max(puzzle.cell.w * scale * 0.5, 16 / spot.zoom);
    if (Math.hypot(spot.x - want.x, spot.y - want.y) < near) place([piece.id]);
  };

  return (
    <View ref={screen} style={styles.fill}>
      <View ref={board} collapsable={false} style={[styles.board, { width: boardWidth, height: boardHeight }]}>
        <ZoomPane ref={pane} width={boardWidth} height={boardHeight} sharpness={1.5}>
          <Placed puzzle={puzzle} picture={picture} units={units} done={done} ghost={ghost} finished={finished} width={boardWidth * 1.5} height={boardHeight * 1.5} />
        </ZoomPane>
      </View>

      <View style={styles.tools}>
        <Text style={styles.count}>{finished ? 'Finished!' : `${done.size} of ${puzzle.pieces.length}`}</Text>
        <RoundButton icon="remove" label="Zoom out" onPress={() => pane.current?.zoom(1 / 1.7)} />
        <RoundButton icon="add" label="Zoom in" onPress={() => pane.current?.zoom(1.7)} />
        <RoundButton icon={ghost ? 'eye' : 'eye-off'} label={ghost ? 'Hide the faint picture' : 'Show the faint picture'} onPress={() => setGhost(!ghost)} />
      </View>

      {finished ? (
        <View style={styles.finished}>
          <Text style={styles.text}>All {puzzle.pieces.length} pieces are in place.</Text>
          <SignButton label="Start another" onPress={() => router.replace({ pathname: '/start', params: { kind: 'jigsaw' } })} />
        </View>
      ) : (
        <>
          <FlatList
            horizontal
            data={left}
            keyExtractor={(piece) => String(piece.id)}
            showsHorizontalScrollIndicator={false}
            initialNumToRender={6}
            maxToRenderPerBatch={4}
            windowSize={3}
            style={[styles.tray, { height: tray + 16 }]}
            contentContainerStyle={{ paddingHorizontal: gutter, gap: 6, alignItems: 'center' }}
            renderItem={({ item }) => (
              <TrayPiece size={tray} piece={item} puzzle={puzzle} picture={picture} units={units} fingerX={fingerX} fingerY={fingerY} onPick={pickUp} onDrop={drop} />
            )}
          />
          <View style={[styles.options, { paddingHorizontal: gutter, paddingBottom: insets.bottom + 10 }]}>
            <Chip label="Edges only" on={edges} onPress={() => setEdges(!edges)} />
            <Chip label="Place one for me" onPress={() => left.length && place([left[0].id])} />
          </View>
        </>
      )}

      {held ? <Held held={held} puzzle={puzzle} picture={picture} units={units} scale={scale} screen={screen} x={fingerX} y={fingerY} /> : null}
    </View>
  );
}

const LIFT = 44;
type Units = { w: number; h: number };

// Every piece in place is one shape cut out of one picture, so 500 pieces stay as fast as 24.
const Placed = memo(function Placed(props: {
  puzzle: Puzzle;
  picture: Picture;
  units: Units;
  done: Set<number>;
  ghost: boolean;
  finished: boolean;
  width: number;
  height: number;
}) {
  const { puzzle, picture, units, done, ghost, finished, width, height } = props;
  const placed = useMemo(() => puzzle.pieces.filter((piece) => done.has(piece.id)).map((piece) => piece.path).join(''), [puzzle, done]);
  const picturePart = <SvgImage href={{ uri: picture.uri }} width={units.w} height={units.h} preserveAspectRatio="none" />;
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${units.w} ${units.h}`}>
      <Defs>
        <ClipPath id="placed">
          <Path d={placed || 'M0 0Z'} />
        </ClipPath>
      </Defs>
      <Path d={`M0 0H${units.w}V${units.h}H0Z`} fill="#CFC6B8" />
      {ghost && !finished ? <G opacity={0.2}>{picturePart}</G> : null}
      <G clipPath={finished ? undefined : 'url(#placed)'}>{picturePart}</G>
      <Path d={placed} fill="none" stroke={finished ? 'rgba(20,12,10,0.22)' : 'rgba(20,12,10,0.5)'} strokeWidth={Math.min(2.2, puzzle.cell.w / 40)} />
    </Svg>
  );
});

function PieceArt({ piece, puzzle, picture, units, size }: { piece: Piece; puzzle: Puzzle; picture: Picture; units: Units; size: number }) {
  // Room around the piece for its knobs.
  const reach = Math.max(puzzle.cell.w, puzzle.cell.h) * 1.62;
  const x = (piece.column + 0.5) * puzzle.cell.w - reach / 2;
  const y = (piece.row + 0.5) * puzzle.cell.h - reach / 2;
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
}

type TrayProps = {
  size: number;
  piece: Piece;
  puzzle: Puzzle;
  picture: Picture;
  units: Units;
  fingerX: SharedValue<number>;
  fingerY: SharedValue<number>;
  onPick: (piece: Piece) => void;
  onDrop: (piece: Piece, x: number, y: number) => void;
};

const TrayPiece = memo(
  function TrayPiece({ size, piece, puzzle, picture, units, fingerX, fingerY, onPick, onDrop }: TrayProps) {
    const lifted = useSharedValue(false);
    const pan = usePanGesture({
      // Upwards lifts the piece. Sideways scrolls the tray.
      activeOffsetY: [-8, 8],
      failOffsetX: [-14, 14],
      onActivate: (event) => {
        fingerX.set(event.absoluteX);
        fingerY.set(event.absoluteY);
        lifted.set(true);
        scheduleOnRN(onPick, piece);
      },
      onUpdate: (event) => {
        fingerX.set(event.absoluteX);
        fingerY.set(event.absoluteY);
      },
      onDeactivate: (event) => {
        scheduleOnRN(onDrop, piece, event.absoluteX, event.absoluteY);
      },
      onFinalize: () => {
        lifted.set(false);
      },
    });
    const style = useAnimatedStyle(() => ({ opacity: lifted.get() ? 0.15 : 1 }));
    return (
      <GestureDetector gesture={pan} touchAction="pan-x">
        <Animated.View collapsable={false} accessibilityLabel={`Piece ${piece.id + 1}`} style={[{ width: size, height: size }, style]}>
          <PieceArt piece={piece} puzzle={puzzle} picture={picture} units={units} size={size} />
        </Animated.View>
      </GestureDetector>
    );
  },
);

// The piece in your hand, at the size it will be on the board.
function Held(props: {
  held: { piece: Piece; size: number };
  puzzle: Puzzle;
  picture: Picture;
  units: Units;
  scale: number;
  screen: React.RefObject<ComponentRef<typeof View> | null>;
  x: SharedValue<number>;
  y: SharedValue<number>;
}) {
  const { held, puzzle, picture, units, scale, screen, x, y } = props;
  const size = Math.max(puzzle.cell.w, puzzle.cell.h) * 1.62 * scale * held.size;
  const top = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() - size / 2 }, { translateY: y.get() - top.get() - LIFT - size / 2 }],
  }));
  return (
    <Animated.View
      onLayout={() => screen.current?.measureInWindow((_x, y0) => top.set(y0))}
      style={[styles.held, { width: size, height: size }, style]}>
      <PieceArt piece={held.piece} puzzle={puzzle} picture={picture} units={units} size={size} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#1B1518' },
  fill: { flex: 1, justifyContent: 'center', paddingBottom: 40 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: 12 },
  text: { fontFamily: Fonts.body, fontSize: 17, lineHeight: 25, color: Colors.text },
  board: { alignSelf: 'center', borderRadius: 14, boxShadow: '0 16px 40px rgba(0,0,0,0.5)' },
  tools: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: 12, marginVertical: 14 },
  count: { minWidth: 110, fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, paddingTop: 3, color: Colors.text },
  tray: { flexGrow: 0, backgroundColor: 'rgba(255,255,255,0.06)' },
  options: { flexDirection: 'row', gap: 8, paddingTop: 12, justifyContent: 'center' },
  finished: { alignItems: 'center', gap: Spacing.md },
  held: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' },
});
