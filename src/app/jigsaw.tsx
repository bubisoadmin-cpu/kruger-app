// The jigsaw table: every loose piece lies under the board. A piece only clicks into its own outline.
import { router, useLocalSearchParams } from 'expo-router';
import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentRef, type RefObject } from 'react';
import { FlatList, Platform, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { RoundButton, SideBySide, SignButton, SmallButton, Tool, Tools } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { Gone } from '@/components/gone';
import { BoardArt, PieceArt } from '@/components/jigsaw/pictures';
import { ZoomPane, type ZoomHandle } from '@/components/zoom-pane';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { buzz } from '@/lib/buzz';
import { usePicture, type Picture } from '@/hooks/use-picture';
import { crafts, saveCraft, type Craft } from '@/lib/crafts';
import { cut, frameOf, REACH, shuffled, type Piece, type Puzzle, type Units } from '@/lib/jigsaw';
import { shrink } from '@/lib/shrink';
import { createStore } from '@/lib/store';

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
  const { outlines, faded } = helps.use();
  const [look, setLook] = useState(false); // showing the finished picture
  const [spread, setSpread] = useState(false); // every piece on the whole screen
  const [hand] = useState(makeHand);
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
  const place = (id: number) => {
    const now = crafts.get().find((one) => one.id === craft.id)?.done ?? craft.done;
    if (now.includes(id)) return;
    saveCraft(craft.id, { done: [...now, id], total });
    hand.set({ chosen: undefined });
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
    setLook(false);
    board.current?.measureInWindow((left, top) => {
      origin.current = { x: left, y: top };
    });
    hand.set({ chosen: undefined, held: { piece, size: pane.current?.locate(0, 0).zoom ?? 1 } });
  };
  const move = (x: number, y: number) => {
    const spot = spotOf(x, y);
    const under = outlineAt(spot.x, spot.y);
    hand.set({ over: under === undefined || done.has(under) ? undefined : under });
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
      hand.set({ held: undefined, over: undefined });
    }, timing.duration);
  };

  // Without dragging: tap a piece, then tap its outline.
  const choose = (piece: Piece) => {
    buzz();
    setLook(false);
    setSpread(false);
    hand.set({ missed: false, chosen: hand.get().chosen === piece.id ? undefined : piece.id });
  };
  const tapBoard = (x: number, y: number) => {
    if (look) return setLook(false);
    const { chosen } = hand.get();
    if (chosen === undefined) return;
    const id = outlineAt(x, y);
    if (id === chosen) return place(chosen);
    if (id === undefined || done.has(id)) return;
    hand.show(id, true);
  };

  const help = () => {
    const piece = puzzle.pieces[hand.get().chosen ?? left[0]?.id];
    if (!piece) return;
    setLook(false);
    place(piece.id);
    hand.show(piece.id);
  };

  // The loose pieces look these up when they need them, so moving one doesn't redraw the others.
  const hands = useRef<Hands>(null);
  useEffect(() => {
    hands.current = { pick: pickUp, move, drop, choose };
  });

  // Each loose piece keeps its own place while you build, so nothing jumps about. The tray is only
  // tidied when a third of the places are empty.
  const [tray, setTray] = useState({ edges, ids: left.map((piece) => piece.id) });
  const wanted = left.length <= tray.ids.length * 0.66 || tray.edges !== edges || left.some((piece) => !tray.ids.includes(piece.id));
  if (wanted && (left.length !== tray.ids.length || tray.edges !== edges)) setTray({ edges, ids: left.map((piece) => piece.id) });
  const places = useMemo(() => tray.ids.map((id) => puzzle.pieces[id]), [tray, puzzle]);

  const inner = trayWidth - 12;
  let { size, columns } = spreadOut(places.length, inner, trayHeight - 12);
  const scrolls = size < LEAST;
  if (scrolls) size = 50;
  if (spread) [size, columns] = [Math.floor((width - 24) / Math.floor((width - 24) / 58)), Math.floor((width - 24) / 58)];
  const rows = Math.max(1, Math.floor((trayHeight - 12) / size));
  const stacks = useMemo(() => {
    const list: Piece[][] = [];
    for (let i = 0; i < places.length; i += rows) list.push(places.slice(i, i + rows));
    return list;
  }, [places, rows]);

  const one = (piece: Piece) => done.has(piece.id) ? <View key={piece.id} style={{ width: size, height: size }} /> : (
    <TrayPiece
      key={piece.id}
      size={size}
      still={spread}
      scrolls={scrolls}
      piece={piece}
      hand={hand}
      puzzle={puzzle}
      picture={small}
      units={units}
      fingerX={fingerX}
      fingerY={fingerY}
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

  const tools = (
    <View style={{ width: beside ? boardWidth : '100%', paddingHorizontal: beside ? 0 : gutter, marginTop: 14 }}>
      <Tools>
        <Tool icon="extension-puzzle-outline" label="Outlines" on={outlines} onPress={() => helps.set({ outlines: !outlines, faded })} />
        <Tool icon="copy-outline" label="Faded" on={faded} onPress={() => helps.set({ outlines, faded: !faded })} />
        <Tool icon="image-outline" label="Finished" on={look} onPress={() => setLook(!look)} />
        <Tool icon="scan-outline" label="Edges" on={edges} onPress={() => setEdges(!edges)} />
        <Tool icon="sparkles-outline" label="Hint" onPress={help} />
      </Tools>
    </View>
  );

  return (
    <View ref={screen} style={[styles.fill, beside && { flexDirection: 'row', gap: gutter, paddingHorizontal: gutter }]}>
      <View style={!beside && finished ? styles.middle : undefined}>
        <View ref={board} collapsable={false} style={[styles.board, { width: boardWidth, height: boardHeight }]}>
          <ZoomPane ref={pane} width={boardWidth} height={boardHeight} sharpness={1.5} onTap={tapBoard}>
            <BoardArt puzzle={puzzle} picture={picture} units={units} done={done} outlines={outlines} faded={faded} whole={look} finished={finished} width={boardWidth * 1.5} height={boardHeight * 1.5} />
            {look ? null : <Under hand={hand} puzzle={puzzle} units={units} width={boardWidth * 1.5} height={boardHeight * 1.5} />}
          </ZoomPane>
        </View>
        {finished ? (
          <View style={styles.finished}>
            <Text style={styles.text}>All {total} pieces are in place. Well done!</Text>
            <SideBySide>
              <SignButton quiet label="Start another" onPress={() => router.replace({ pathname: '/start', params: { kind: 'jigsaw' } })} />
              <SignButton icon="basket-outline" label="Buy it printed" onPress={() => router.push({ pathname: '/print', params: { product: 'jigsaw', photo: craft.photo, species: craft.species, pieces: String(craft.size) } })} />
            </SideBySide>
          </View>
        ) : (
          tools
        )}
      </View>

      {finished ? null : (
        <View style={beside ? { width: trayWidth } : styles.fill}>
          <View style={styles.above}>
            <Hint hand={hand} text={edges ? `${left.length} edge ${left.length === 1 ? 'piece' : 'pieces'} left` : done.size ? `${left.length} ${left.length === 1 ? 'piece' : 'pieces'} left` : 'Drag a piece to its outline, or tap both.'} />
            {scrolls ? <SmallButton label="See all" onPress={() => setSpread(true)} /> : null}
          </View>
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
              <View style={[styles.loose, { width: size * columns + 1 }]}>{places.map(one)}</View>
              {!left.length ? <Text style={styles.text}>All the edges are in. Turn off “Edges” for the rest.</Text> : null}
            </View>
          )}
        </View>
      )}

      <Held hand={hand} puzzle={puzzle} picture={small} units={units} scale={scale} screen={screen} x={fingerX} y={fingerY} />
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

// What helps while you build. It is remembered for the next puzzle.
const helps = createStore('jigsaw-helps', { outlines: true, faded: true });

// What your hand is doing. Kept outside the board, so that moving a piece only touches that piece.
type HandNow = { held?: { piece: Piece; size: number }; over?: number; chosen?: number; missed?: boolean };
function makeHand() {
  let now: HandNow = {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();
  const set = (part: HandNow) => {
    if ((Object.keys(part) as (keyof HandNow)[]).every((key) => now[key] === part[key])) return;
    if ('over' in part) clearTimeout(timer);
    now = { ...now, ...part };
    listeners.forEach((listener) => listener());
  };
  return {
    get: () => now,
    set,
    // Lights an outline up for a moment.
    show: (over: number, missed = false) => {
      set({ over, missed });
      timer = setTimeout(() => set({ over: undefined }), 900);
    },
    listen: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
type Hand = ReturnType<typeof makeHand>;
function useHand<T>(hand: Hand, pick: (now: HandNow) => T) {
  const read = () => pick(hand.get());
  return useSyncExternalStore(hand.listen, read, read);
}

// The outline under the piece in your hand.
function Under({ hand, puzzle, units, width, height }: { hand: Hand; puzzle: Puzzle; units: Units; width: number; height: number }) {
  const over = useHand(hand, (now) => now.over);
  if (over === undefined) return null;
  const { x, y, reach } = frameOf(puzzle.pieces[over], puzzle);
  const [sx, sy] = [width / units.w, height / units.h];
  return (
    <View style={{ position: 'absolute', left: x * sx, top: y * sy }}>
      <Svg width={reach * sx} height={reach * sy} viewBox={`${x} ${y} ${reach} ${reach}`}>
        <Path d={puzzle.pieces[over].path} fill="rgba(255,196,74,0.35)" stroke={Colors.sign} strokeWidth={Math.max(4, puzzle.cell.w / 26)} />
      </Svg>
    </View>
  );
}

function Hint({ hand, text }: { hand: Hand; text: string }) {
  const [chosen, missed] = [useHand(hand, (now) => now.chosen !== undefined), useHand(hand, (now) => now.missed)];
  return <Text style={styles.hint}>{chosen ? (missed ? 'It doesn’t fit there. Try another outline.' : 'Now tap the outline it fits in.') : text}</Text>;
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
  hand: Hand;
  piece: Piece;
  puzzle: Puzzle;
  picture: Picture;
  units: Units;
  fingerX: SharedValue<number>;
  fingerY: SharedValue<number>;
  hands: RefObject<Hands | null>;
};

const TrayPiece = memo(function TrayPiece({ size, still, scrolls, hand, piece, puzzle, picture, units, fingerX, fingerY, hands }: TrayProps) {
  const chosen = useHand(hand, (now) => now.chosen === piece.id);
  const away = useHand(hand, (now) => now.held?.piece.id === piece.id);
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
        <PieceArt piece={piece} puzzle={puzzle} picture={picture} units={units} size={art} />
      </View>
    </GestureDetector>
  );
});

// The piece in your hand, at the size it will be on the board.
type HeldProps = {
  puzzle: Puzzle;
  picture: Picture;
  units: Units;
  scale: number;
  screen: React.RefObject<ComponentRef<typeof View> | null>;
  x: SharedValue<number>;
  y: SharedValue<number>;
};
function Held({ hand, ...props }: HeldProps & { hand: Hand }) {
  const held = useHand(hand, (now) => now.held);
  return held ? <InHand held={held} {...props} /> : null;
}

function InHand({ held, puzzle, picture, units, scale, screen, x, y }: HeldProps & { held: { piece: Piece; size: number } }) {
  const size = Math.max(puzzle.cell.w, puzzle.cell.h) * REACH * scale * held.size;
  const top = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() - size / 2 }, { translateY: y.get() - top.get() - LIFT - size / 2 }],
  }));
  return (
    <Animated.View
      onLayout={() => screen.current?.measureInWindow((_x, y0) => top.set(y0))}
      // The phone keeps the piece as one picture while it moves.
      renderToHardwareTextureAndroid
      shouldRasterizeIOS
      style={[styles.held, Platform.OS === 'web' && MOVES, { width: size, height: size }, style]}>
      <PieceArt piece={held.piece} puzzle={puzzle} picture={picture} units={units} size={size} />
    </Animated.View>
  );
}

const MOVES = { willChange: 'transform' } as object;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ground },
  fill: { flex: 1 },
  middle: { flex: 1, justifyContent: 'center', paddingBottom: 40 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  text: { fontFamily: Fonts.body, fontSize: 17, lineHeight: 25, color: Colors.text },
  board: { alignSelf: 'center', borderRadius: 14, boxShadow: '0 16px 40px rgba(0,0,0,0.5)' },
  count: { flex: 1, marginLeft: 4, fontFamily: Fonts.display, fontSize: 24, lineHeight: 30, paddingTop: 4, letterSpacing: -0.6, color: Colors.text },
  above: { minHeight: 34, marginVertical: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 12 },
  hint: { flexShrink: 1, textAlign: 'center', fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  tray: { flexGrow: 0, marginHorizontal: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.07)' },
  loose: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', justifyContent: 'center' },
  slot: { alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  slotOn: { backgroundColor: 'rgba(255,196,74,0.45)' },
  away: { opacity: 0.12 },
  under: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  finished: { alignItems: 'center', gap: Spacing.md, marginTop: Spacing.lg },
  held: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' },
});
