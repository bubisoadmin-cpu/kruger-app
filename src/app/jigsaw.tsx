// The jigsaw table: every loose piece lies under the board. A piece only clicks into its own outline.
import { router, useLocalSearchParams } from 'expo-router';
import { memo, useEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Image as SvgImage, Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { RoundButton, SignButton, Tool, Tools } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { Gone } from '@/components/gone';
import { ZoomPane, type ZoomHandle } from '@/components/zoom-pane';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { buzz } from '@/lib/buzz';
import { usePicture, type Picture } from '@/hooks/use-picture';
import { crafts, saveCraft, type Craft } from '@/lib/crafts';
import { cut, shuffled, type Piece, type Puzzle } from '@/lib/jigsaw';
import { shrink } from '@/lib/shrink';

const UNITS = 1000; // the picture is always 1000 units wide, whatever the screen

export default function JigsawScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const craft = crafts.use().find((one) => one.id === id && one.kind === 'jigsaw');
  if (!craft) return <Gone text="This jigsaw isn’t on this device." label="Start a new one" to={{ pathname: '/start', params: { kind: 'jigsaw' } }} />;
  return <Table craft={craft} />;
}

function Table({ craft }: { craft: Craft }) {
  const { picture, failed } = usePicture(craft);
  const { insets, gutter } = useLayout();
  const pane = useRef<ZoomHandle>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/activities'));
  return (
    <View style={[styles.screen, { paddingTop: insets.top + 10 }]}>
      <Dusk />
      <View style={[styles.bar, { paddingHorizontal: gutter }]}>
        <RoundButton icon="chevron-back" label="Back" onPress={back} />
        {picture ? (
          <>
            <Text accessibilityRole="header" style={styles.count}>
              {craft.total && craft.done.length >= craft.total ? 'Finished!' : craft.total ? `${craft.done.length} of ${craft.total}` : 'Jigsaw'}
            </Text>
            <RoundButton icon="remove" label="Zoom out" onPress={() => pane.current?.zoom(1 / 1.7)} />
            <RoundButton icon="add" label="Zoom in" onPress={() => pane.current?.zoom(1.7)} />
          </>
        ) : (
          <Text style={styles.text}>{failed ? 'That picture is no longer here.' : 'Cutting the pieces…'}</Text>
        )}
      </View>
      {picture ? <Board craft={craft} picture={picture} pane={pane} /> : null}
    </View>
  );
}

// The biggest square tiles that let all the pieces lie next to each other.
function spreadOut(count: number, width: number, height: number) {
  let best = { size: 0, columns: 1 };
  for (let columns = 1; columns <= Math.max(1, count); columns++) {
    const size = Math.min(width / columns, height / Math.ceil(count / columns), 104);
    if (size > best.size) best = { size, columns };
  }
  return best;
}

const LEAST = 38; // smaller pieces than this are too hard to pick up, so then the tray scrolls

function Board({ craft, picture, pane }: { craft: Craft; picture: Picture; pane: RefObject<ZoomHandle | null> }) {
  const { width, height, insets, gutter } = useLayout();
  const units = useMemo(() => ({ w: UNITS, h: (UNITS * picture.height) / picture.width }), [picture]);
  const puzzle = useMemo(() => cut(units.w, units.h, craft.size), [units, craft.size]);
  const total = puzzle.pieces.length;
  const small = useSmaller(picture);

  // The board on top and the pieces under it, or next to each other on a wide screen.
  const beside = width > height * 1.1 && width > 700;
  const room = height - insets.top - insets.bottom - 68;
  const boardWidth = Math.min(beside ? width * 0.56 - gutter : width - gutter * 2, ((beside ? room - 96 : room * 0.46) * units.w) / units.h);
  const boardHeight = (boardWidth * units.h) / units.w;
  const scale = boardWidth / UNITS;
  const trayWidth = beside ? width - boardWidth - gutter * 3 : width - 16;
  const trayHeight = beside ? room - 40 : room - boardHeight - 106;

  const board = useRef<ComponentRef<typeof View>>(null);
  const screen = useRef<ComponentRef<typeof View>>(null);
  const [edges, setEdges] = useState(false);
  const [outlines, setOutlines] = useState(true);
  const [look, setLook] = useState(false); // showing the finished picture
  const [spread, setSpread] = useState(false); // every piece on the whole screen
  const [chosen, setChosen] = useState<number>();
  const [over, setOver] = useState<number>(); // the outline under the piece in your hand
  const [missed, setMissed] = useState(false); // tapped an outline the piece doesn't fit
  const [held, setHeld] = useState<{ piece: Piece; size: number }>();
  const start = useRef({ x: 0, y: 0 });
  const origin = useRef({ x: 0, y: 0 });
  const fingerX = useSharedValue(-500);
  const fingerY = useSharedValue(-500);

  const done = useMemo(() => new Set(craft.done), [craft.done]);
  const order = useMemo(() => shuffled(puzzle.pieces.map((piece) => piece.id), craft.size * 7 + 3), [puzzle, craft.size]);
  const left = useMemo(
    () => order.filter((id) => !done.has(id) && (!edges || puzzle.pieces[id].edge)).map((id) => puzzle.pieces[id]),
    [order, done, edges, puzzle],
  );
  const finished = done.size >= total;

  useEffect(() => {
    if (craft.total !== total) saveCraft(craft.id, { total });
  }, [craft.id, craft.total, total]);
  useEffect(() => {
    if (over === undefined || held) return;
    const timer = setTimeout(() => setOver(undefined), 900);
    return () => clearTimeout(timer);
  }, [over, held]);

  const place = (id: number) => {
    const now = crafts.get().find((one) => one.id === craft.id)?.done ?? craft.done;
    if (now.includes(id)) return;
    saveCraft(craft.id, { done: [...now, id], total });
    setChosen(undefined);
    buzz(now.length + 1 === total ? 'done' : 'tap');
  };

  // Which outline is at this spot of the picture.
  const outlineAt = (x: number, y: number) => {
    const column = Math.floor(x / (puzzle.cell.w * scale));
    const row = Math.floor(y / (puzzle.cell.h * scale));
    return column < 0 || row < 0 || column >= puzzle.columns || row >= puzzle.rows ? undefined : row * puzzle.columns + column;
  };
  const spotOf = (x: number, y: number) => pane.current!.locate(x - origin.current.x, y - LIFT - origin.current.y);

  const pickUp = (piece: Piece, x: number, y: number) => {
    start.current = { x, y };
    setChosen(undefined);
    setLook(false);
    board.current?.measureInWindow((left, top) => {
      origin.current = { x: left, y: top };
    });
    setHeld({ piece, size: pane.current?.locate(0, 0).zoom ?? 1 });
  };
  const move = (x: number, y: number) => {
    const spot = spotOf(x, y);
    const under = outlineAt(spot.x, spot.y);
    setOver(under === undefined || done.has(under) ? undefined : under);
  };

  const drop = (piece: Piece, x: number, y: number) => {
    const spot = spotOf(x, y);
    const middle = { x: (piece.column + 0.5) * puzzle.cell.w * scale, y: (piece.row + 0.5) * puzzle.cell.h * scale };
    // Only its own outline takes a piece. Tiny outlines forgive a finger's width.
    const fits = outlineAt(spot.x, spot.y) === piece.id || Math.hypot(spot.x - middle.x, spot.y - middle.y) < 14 / spot.zoom;
    const corner = pane.current!.locate(0, 0);
    const to = fits
      ? { x: origin.current.x + (middle.x - corner.x) * spot.zoom, y: origin.current.y + LIFT + (middle.y - corner.y) * spot.zoom }
      : start.current;
    const timing = { duration: fits ? 90 : 240 };
    fingerX.set(withTiming(to.x, timing));
    fingerY.set(withTiming(to.y, timing));
    setTimeout(() => {
      if (fits) place(piece.id);
      setHeld(undefined);
      setOver(undefined);
    }, timing.duration);
  };

  // Without dragging: tap a piece, then tap its outline.
  const choose = (piece: Piece) => {
    buzz();
    setLook(false);
    setSpread(false);
    setMissed(false);
    setChosen(chosen === piece.id ? undefined : piece.id);
  };
  const tapBoard = (x: number, y: number) => {
    if (look) return setLook(false);
    if (chosen === undefined) return;
    const id = outlineAt(x, y);
    if (id === chosen) return place(chosen);
    if (id === undefined || done.has(id)) return;
    setOver(id);
    setMissed(true);
  };

  const help = () => {
    const piece = puzzle.pieces[chosen ?? left[0]?.id];
    if (!piece) return;
    setLook(false);
    setOver(piece.id);
    place(piece.id);
  };

  // The loose pieces look these up when they need them, so moving one doesn't redraw the others.
  const hands = useRef<Hands>(null);
  useEffect(() => {
    hands.current = { pick: pickUp, move, drop, choose };
  });

  const inner = trayWidth - 12;
  let { size, columns } = spreadOut(left.length, inner, trayHeight - 12);
  const scrolls = size < LEAST;
  if (scrolls) size = 50;
  if (spread) [size, columns] = [Math.floor((width - 24) / Math.floor((width - 24) / 58)), Math.floor((width - 24) / 58)];
  const rows = Math.max(1, Math.floor((trayHeight - 12) / size));
  const stacks = useMemo(() => {
    const list: Piece[][] = [];
    for (let i = 0; i < left.length; i += rows) list.push(left.slice(i, i + rows));
    return list;
  }, [left, rows]);

  const one = (piece: Piece) => (
    <TrayPiece
      key={piece.id}
      size={size}
      still={spread}
      scrolls={scrolls}
      piece={piece}
      chosen={chosen === piece.id}
      puzzle={puzzle}
      picture={small}
      units={units}
      fingerX={fingerX}
      fingerY={fingerY}
      away={held?.piece.id === piece.id}
      hands={hands}
    />
  );

  if (spread && !finished)
    return (
      <View style={styles.fill}>
        <FlatList
          key={columns}
          data={left}
          numColumns={columns}
          keyExtractor={(piece) => String(piece.id)}
          initialNumToRender={60}
          windowSize={5}
          contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: insets.bottom + 100 }}
          renderItem={({ item }) => one(item)}
        />
        <View style={[styles.under, { bottom: insets.bottom + 14, paddingHorizontal: gutter }]}>
          <SignButton label="Back to the puzzle" icon="grid-outline" onPress={() => setSpread(false)} />
        </View>
      </View>
    );

  const hint = chosen !== undefined ? (missed ? 'It doesn’t fit there. Try another outline.' : 'Now tap the outline it fits in.') : done.size ? undefined : 'Drag a piece to its outline, or tap both.';
  const tools = (
    <View style={{ width: beside ? boardWidth : '100%', paddingHorizontal: beside ? 0 : gutter, marginTop: 14 }}>
      <Tools>
        <Tool icon="extension-puzzle-outline" label="Outlines" on={outlines} onPress={() => setOutlines(!outlines)} />
        <Tool icon="image-outline" label="Finished" on={look} onPress={() => setLook(!look)} />
        <Tool icon="scan-outline" label="Edges" on={edges} onPress={() => setEdges(!edges)} />
        {scrolls ? <Tool icon="apps-outline" label="See all" onPress={() => setSpread(true)} /> : null}
        <Tool icon="sparkles-outline" label="Hint" onPress={help} />
      </Tools>
    </View>
  );

  return (
    <View ref={screen} style={[styles.fill, beside && { flexDirection: 'row', gap: gutter, paddingHorizontal: gutter }]}>
      <View style={!beside && finished ? styles.middle : undefined}>
        <View ref={board} collapsable={false} style={[styles.board, { width: boardWidth, height: boardHeight }]}>
          <ZoomPane ref={pane} width={boardWidth} height={boardHeight} sharpness={1.5} onTap={tapBoard}>
            <Placed puzzle={puzzle} picture={picture} units={units} done={done} outlines={outlines} whole={look} finished={finished} width={boardWidth * 1.5} height={boardHeight * 1.5} />
            {over !== undefined && !look ? (
              <Svg width={boardWidth * 1.5} height={boardHeight * 1.5} viewBox={`0 0 ${units.w} ${units.h}`} style={StyleSheet.absoluteFill}>
                <Path d={puzzle.pieces[over].path} fill="rgba(255,196,74,0.35)" stroke={Colors.sign} strokeWidth={Math.max(4, puzzle.cell.w / 26)} />
              </Svg>
            ) : null}
          </ZoomPane>
        </View>
        {finished ? (
          <View style={styles.finished}>
            <Text style={styles.text}>All {total} pieces are in place. Well done!</Text>
            <SignButton label="Start another" onPress={() => router.replace({ pathname: '/start', params: { kind: 'jigsaw' } })} />
          </View>
        ) : (
          tools
        )}
      </View>

      {finished ? null : (
        <View style={beside ? { width: trayWidth } : styles.fill}>
          <Text style={styles.hint}>{hint ?? (edges ? `${left.length} edge ${left.length === 1 ? 'piece' : 'pieces'} left` : `${left.length} ${left.length === 1 ? 'piece' : 'pieces'} left`)}</Text>
          {scrolls ? (
            <FlatList
              key={rows}
              horizontal
              data={stacks}
              keyExtractor={(stack) => String(stack[0].id)}
              showsHorizontalScrollIndicator={false}
              initialNumToRender={9}
              maxToRenderPerBatch={4}
              windowSize={3}
              style={[styles.tray, { height: trayHeight }]}
              contentContainerStyle={{ padding: 6 }}
              renderItem={({ item }) => <View>{item.map(one)}</View>}
            />
          ) : (
            <View style={[styles.tray, styles.loose, { height: trayHeight }]}>
              <View style={[styles.loose, { width: size * columns + 1 }]}>{left.map(one)}</View>
              {!left.length ? <Text style={styles.text}>All the edges are in. Turn off “Edges” for the rest.</Text> : null}
            </View>
          )}
        </View>
      )}

      {held ? <Held held={held} puzzle={puzzle} picture={small} units={units} scale={scale} screen={screen} x={fingerX} y={fingerY} /> : null}
    </View>
  );
}

// Loose pieces are small, so they are cut from a smaller copy: that keeps hundreds of them quick.
function useSmaller(picture: Picture) {
  const [small, setSmall] = useState(picture);
  useEffect(() => {
    let current = true;
    if (Math.max(picture.width, picture.height) > 1000)
      shrink(picture.uri, 900, 0.85)
        .then(({ uri }) => current && setSmall({ ...picture, uri }))
        .catch(() => {});
    return () => {
      current = false;
    };
  }, [picture]);
  return small;
}

const LIFT = 44;
const REACH = 1.6; // a piece with its knobs, compared to one without
type Units = { w: number; h: number };

// Every piece in place is one shape cut out of one picture, so 500 pieces stay as fast as 24.
const Placed = memo(function Placed(props: {
  puzzle: Puzzle;
  picture: Picture;
  units: Units;
  done: Set<number>;
  outlines: boolean;
  whole: boolean;
  finished: boolean;
  width: number;
  height: number;
}) {
  const { puzzle, picture, units, done, outlines, whole, finished, width, height } = props;
  const placed = useMemo(() => puzzle.pieces.filter((piece) => done.has(piece.id)).map((piece) => piece.path).join(''), [puzzle, done]);
  const every = useMemo(() => puzzle.pieces.map((piece) => piece.path).join(''), [puzzle]);
  const all = finished || whole;
  const picturePart = <SvgImage href={{ uri: picture.uri }} width={units.w} height={units.h} preserveAspectRatio="none" />;
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${units.w} ${units.h}`}>
      <Defs>
        <ClipPath id="placed">
          <Path d={placed || 'M0 0Z'} />
        </ClipPath>
      </Defs>
      <Path d={`M0 0H${units.w}V${units.h}H0Z`} fill="#CFC6B8" />
      {outlines && !all ? <Path d={every} fill="none" stroke="rgba(70,48,38,0.62)" strokeWidth={Math.min(3, puzzle.cell.w / 26)} /> : null}
      <G clipPath={all ? undefined : 'url(#placed)'}>{picturePart}</G>
      {whole ? null : <Path d={placed} fill="none" stroke={finished ? 'rgba(20,12,10,0.22)' : 'rgba(20,12,10,0.5)'} strokeWidth={Math.min(2.2, puzzle.cell.w / 40)} />}
    </Svg>
  );
});

function PieceArt({ piece, puzzle, picture, units, size }: { piece: Piece; puzzle: Puzzle; picture: Picture; units: Units; size: number }) {
  // Room around the piece for its knobs.
  const reach = Math.max(puzzle.cell.w, puzzle.cell.h) * REACH;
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

type Hands = {
  pick: (piece: Piece, x: number, y: number) => void;
  move: (x: number, y: number) => void;
  drop: (piece: Piece, x: number, y: number) => void;
  choose: (piece: Piece) => void;
};

type TrayProps = {
  size: number;
  still: boolean; // only tapping, no dragging
  scrolls: boolean;
  chosen: boolean;
  piece: Piece;
  puzzle: Puzzle;
  picture: Picture;
  units: Units;
  fingerX: SharedValue<number>;
  fingerY: SharedValue<number>;
  away: boolean; // it is in your hand
  hands: RefObject<Hands | null>;
};

const TrayPiece = memo(function TrayPiece({ size, still, scrolls, chosen, away, piece, puzzle, picture, units, fingerX, fingerY, hands }: TrayProps) {
  const pick = (x: number, y: number) => hands.current?.pick(piece, x, y);
  const move = (x: number, y: number) => hands.current?.move(x, y);
  const drop = (x: number, y: number) => hands.current?.drop(piece, x, y);
  const choose = () => hands.current?.choose(piece);
  const pan = usePanGesture({
    enabled: !still,
    // In a tray that scrolls, up or down lifts the piece and sideways scrolls.
    activeOffsetY: scrolls ? [-8, 8] : [-5, 5],
    activeOffsetX: scrolls ? undefined : [-5, 5],
    failOffsetX: scrolls ? [-14, 14] : undefined,
    onActivate: (event) => {
      fingerX.set(event.absoluteX);
      fingerY.set(event.absoluteY);
      scheduleOnRN(pick, event.absoluteX, event.absoluteY + LIFT);
    },
    onUpdate: (event) => {
      fingerX.set(event.absoluteX);
      fingerY.set(event.absoluteY);
      scheduleOnRN(move, event.absoluteX, event.absoluteY);
    },
    onDeactivate: (event) => {
      scheduleOnRN(drop, event.absoluteX, event.absoluteY);
    },
  });
  const tap = useTapGesture({
    maxDuration: 500,
    maxDistance: 8,
    onDeactivate: (event) => {
      if (!event.canceled) scheduleOnRN(choose);
    },
  });
  const gesture = useSimultaneousGestures(pan, tap);
  const art = size * 1.14; // knobs may reach over the neighbours a little
  return (
    <GestureDetector gesture={gesture} touchAction={still ? 'pan-y' : scrolls ? 'pan-x' : 'none'}>
      <View
        collapsable={false}
        accessible
        accessibilityRole="button"
        accessibilityLabel={`Piece ${piece.id + 1}`}
        accessibilityState={{ selected: chosen }}
        style={[styles.slot, { width: size, height: size }, chosen && styles.slotOn, away && styles.away]}>
        <Art piece={piece} puzzle={puzzle} picture={picture} units={units} size={art} />
      </View>
    </GestureDetector>
  );
});

const Art = memo(PieceArt);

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
  const size = Math.max(puzzle.cell.w, puzzle.cell.h) * REACH * scale * held.size;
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
  screen: { flex: 1, backgroundColor: Colors.ground },
  fill: { flex: 1 },
  middle: { flex: 1, justifyContent: 'center', paddingBottom: 40 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  text: { fontFamily: Fonts.body, fontSize: 17, lineHeight: 25, color: Colors.text },
  board: { alignSelf: 'center', borderRadius: 14, boxShadow: '0 16px 40px rgba(0,0,0,0.5)' },
  count: { flex: 1, marginLeft: 4, fontFamily: Fonts.display, fontSize: 24, lineHeight: 30, paddingTop: 4, letterSpacing: -0.6, color: Colors.text },
  hint: { marginVertical: 6, paddingHorizontal: 12, textAlign: 'center', fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  tray: { flexGrow: 0, marginHorizontal: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.07)' },
  loose: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', justifyContent: 'center' },
  slot: { alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  slotOn: { backgroundColor: 'rgba(255,196,74,0.45)' },
  away: { opacity: 0.12 },
  under: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  finished: { alignItems: 'center', gap: Spacing.md, marginTop: Spacing.lg },
  held: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' },
});
