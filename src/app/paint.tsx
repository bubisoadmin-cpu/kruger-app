// Paint by number: pick a colour, tap the shapes with its number.
// Colouring in: the same shapes without numbers, in any colours you like.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { memo, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Image as SvgImage, Path, Text as SvgText } from 'react-native-svg';

import { RoundButton, SideBySide, SignButton, Tool, Tools } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { toast } from '@/components/toast';
import { ZoomPane, type ZoomHandle } from '@/components/zoom-pane';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { linesOf } from '@/lib/book/pictures';
import { buzz } from '@/lib/buzz';
import { crafts, saveCraft, type Craft } from '@/lib/crafts';
import { drawnPainting, type Layer } from '@/lib/drawn-painting';
import { paintingFrom, type Painting } from '@/lib/paint';

import { pictureUri } from '@/lib/picture';
import { WIDE } from '@/lib/scenery';

// A photo has the animal's own lines as a see-through picture to lay over the paint; they come a moment
// later. A drawing from the colouring books has its layers instead.
type LinedPainting = Painting & { lines?: string; layers?: Layer[] };

export default function PaintScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const craft = crafts.use().find((one) => one.id === id && one.kind !== 'jigsaw');
  const { insets, gutter } = useLayout();
  const [painting, setPainting] = useState<LinedPainting>();
  const [failed, setFailed] = useState(false);
  const { photo, species, size, drawn, fine, kind } = craft ?? {};

  useEffect(() => {
    if (!size) return;
    let current = true;
    if (drawn && species) {
      drawnPainting(species, drawn, kind === 'paint', !fine).then(
        (made) => current && setPainting(made),
        () => current && setFailed(true),
      );
      return () => {
        current = false;
      };
    }
    pictureUri({ photo, species })
      .then((uri) => paintingFrom(uri, size))
      .then((made) => {
        if (!current) return;
        setPainting(made);
        return linesOf({ photo, species }).then(
          (lines) => current && setPainting({ ...made, lines }),
          () => {}, // It can be painted without them.
        );
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [photo, species, size, drawn, fine, kind]);

  const pane = useRef<ZoomHandle>(null);
  const part = craft?.total ? craft.done.length / craft.total : 0;
  return (
    <View style={[styles.screen, { paddingTop: insets.top + 10 }]}>
      <Dusk />
      <View style={[styles.bar, { paddingHorizontal: gutter }]}>
        <RoundButton icon="chevron-back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/activities'))} />
        {!craft || failed ? (
          <Text style={styles.text}>That picture isn’t on this device any more.</Text>
        ) : painting ? (
          <>
            <Text accessibilityRole="header" style={styles.count}>
              {part >= 1 ? 'Finished!' : `${Math.floor(part * 100)}% ${craft.kind === 'paint' ? 'painted' : 'coloured'}`}
            </Text>
            <RoundButton icon="remove" label="Zoom out" onPress={() => pane.current?.zoom(1 / 1.8)} />
            <RoundButton icon="add" label="Zoom in" onPress={() => pane.current?.zoom(1.8)} />
          </>
        ) : (
          <Text style={styles.text}>{craft.kind === 'paint' ? 'Mixing the paint…' : 'Drawing the lines…'}</Text>
        )}
      </View>
      {craft && painting ? <Easel craft={craft} painting={painting} pane={pane} /> : null}
    </View>
  );
}

const CRAYONS = ['#1E1A1C', '#6B6468', '#B9B4B2', '#FFFFFF', '#5A3420', '#9A5B2E', '#D29A5B', '#F3D9AE', '#C6282D', '#EF5B2B', '#FF9C1A', '#FFD23E', '#2F5D2C', '#5E9C3A', '#A8CF5A', '#12766B', '#1D3E8A', '#2F7FD6', '#8CCBF2', '#6A3FA8', '#C05BC4', '#F48FB0'];

function Easel({ craft, painting, pane }: { craft: Craft; painting: LinedPainting; pane: RefObject<ZoomHandle | null> }) {
  const { width, height, insets, gutter } = useLayout();
  const free = craft.kind === 'colour';
  const paneWidth = Math.min(width - gutter * 2, ((height - insets.top - insets.bottom - 280) * painting.width) / painting.height, 1000);
  const paneHeight = (paneWidth * painting.height) / painting.width;
  const total = painting.shapes.length;
  const done = useMemo(() => new Set(craft.done), [craft.done]);
  const [look, setLook] = useState(false); // showing what it will be
  const history = useRef<{ id: number; before?: string }[]>([]);

  useEffect(() => {
    if (craft.total !== total) saveCraft(craft.id, { total });
  }, [craft.id, craft.total, total]);

  // How many shapes of each colour are still to do.
  const left = useMemo(() => {
    const counts = painting.colors.map(() => 0);
    painting.shapes.forEach((shape, id) => {
      if (!done.has(id)) counts[shape.color]++;
    });
    return counts;
  }, [painting, done]);
  const [color, setColor] = useState(() => (free ? painting.colors.length >> 1 : Math.max(0, left.findIndex((count) => count > 0))));
  const pots = free ? [...new Set([...painting.colors, ...CRAYONS])] : painting.colors;
  const finished = done.size >= total;

  const fill = (id: number) => {
    const filled = new Set([...craft.done, id]);
    saveCraft(craft.id, { done: [...filled], total });
    buzz(filled.size === total ? 'done' : 'tap');
    // That colour finished? Move on to the next one that isn't.
    const more = (which: number) => painting.shapes.some((shape, one) => shape.color === which && !filled.has(one));
    if (!more(color)) {
      const next = painting.colors.findIndex((_, i) => more((color + i) % painting.colors.length));
      if (next >= 0) setColor((color + next) % painting.colors.length);
    }
  };

  // Any colour in any shape. The same colour again rubs it out.
  const crayon = (id: number) => {
    const before = craft.paints?.[id];
    const paints = { ...craft.paints };
    if (before === pots[color]) delete paints[id];
    else paints[id] = pots[color];
    history.current.push({ id, before });
    saveCraft(craft.id, { paints, done: [...craft.done.filter((one) => one !== id), ...(paints[id] ? [id] : [])], total });
    buzz();
  };

  const undo = () => {
    if (!free) return saveCraft(craft.id, { done: craft.done.slice(0, -1) });
    const last = history.current.pop() ?? { id: craft.done[craft.done.length - 1], before: undefined };
    const paints = { ...craft.paints };
    if (last.before) paints[last.id] = last.before;
    else delete paints[last.id];
    saveCraft(craft.id, { paints, done: [...craft.done.filter((one) => one !== last.id), ...(last.before ? [last.id] : [])] });
  };

  const tap = (x: number, y: number) => {
    if (look) return setLook(false);
    const px = Math.floor((x / paneWidth) * painting.width);
    const py = Math.floor((y / paneHeight) * painting.height);
    const at = (cx: number, cy: number) => (cx < 0 || cy < 0 || cx >= painting.width || cy >= painting.height ? -1 : painting.owner[cy * painting.width + cx]);
    const under = at(px, py);
    if (free) return under >= 0 ? crayon(under) : undefined;
    // Forgiving for small shapes: look around the finger for the nearest one in this colour.
    const reach = Math.max(1.5, (((painting.layers ? 14 : 9) / paneWidth) * painting.width) / (pane.current?.locate(0, 0).zoom ?? 1));
    let best = -1;
    let closest = Infinity;
    for (let dy = -Math.ceil(reach); dy <= reach; dy++)
      for (let dx = -Math.ceil(reach); dx <= reach; dx++) {
        const id = at(px + dx, py + dy);
        const away = Math.hypot(dx, dy);
        if (id >= 0 && away <= reach && away < closest && painting.shapes[id].color === color && !done.has(id)) {
          closest = away;
          best = id;
        }
      }
    if (best >= 0) return fill(best);
    if (under >= 0 && !done.has(under)) toast(`That part is number ${painting.shapes[under].color + 1}`);
  };

  // Stuck on the last few? Goes to one that is still open, without marking it.
  const find = () => {
    const open = painting.shapes.flatMap((shape, id) => (!done.has(id) && (free || shape.color === color) ? [shape] : []));
    if (!open.length) return;
    setLook(false);
    const shape = open[Math.floor(Math.random() * open.length)];
    pane.current?.show((shape.x / painting.width) * paneWidth, (shape.y / painting.height) * paneHeight, Math.min(8, Math.max(painting.layers ? 1.6 : 2.5, (painting.layers ? 60 : 26) / shape.room)));
  };

  // The colour of every part of a drawing, or nothing where it is still white.
  const colours = useMemo(
    () => painting.shapes.map((shape, id) => (look ? painting.colors[shape.color] : free ? craft.paints?.[id] : done.has(id) ? painting.colors[shape.color] : undefined)),
    [painting, look, free, craft.paints, done],
  );

  const box = `0 0 ${painting.width} ${painting.height}`;
  const [w, h] = [paneWidth * 2, paneHeight * 2];

  return (
    <View style={styles.fill}>
      <View style={[styles.canvas, { width: paneWidth, height: paneHeight }]}>
        <ZoomPane ref={pane} width={paneWidth} height={paneHeight} sharpness={2} most={8} onTap={tap}>
          {painting.layers ? <Drawing painting={painting} layers={painting.layers} width={w} height={h} numbers={!free && !look} colours={colours} /> : (
          <>
          <Numbers painting={painting} width={w} height={h} numbers={!free} />
          <Svg width={w} height={h} viewBox={box} style={StyleSheet.absoluteFill}>
            {look ? <Paint painting={painting} /> : free ? <Paint painting={painting} paints={craft.paints ?? NONE} /> : <Paint painting={painting} done={done} />}
          </Svg>
          {free ? <Lines painting={painting} width={w} height={h} /> : null}
          </>
          )}
        </ZoomPane>
      </View>

      <View style={{ paddingHorizontal: gutter, marginVertical: 14 }}>
        <Tools>
          <Tool icon="image-outline" label="Finished look" on={look} onPress={() => setLook(!look)} />
          <Tool icon="search-outline" label="Find one" disabled={finished} onPress={find} />
          <Tool icon="arrow-undo-outline" label="Undo" disabled={!done.size} onPress={undo} />
        </Tools>
      </View>

      {finished && !free ? (
        <View style={styles.finished}>
          <Text style={styles.text}>Every part is painted. Well done!</Text>
          <SideBySide>
            <SignButton quiet label="Start another" onPress={() => router.replace({ pathname: '/start', params: { kind: craft.kind } })} />
            <SignButton icon="basket-outline" label="Buy it printed" onPress={() => router.push({ pathname: '/print', params: { product: 'painting', photo: craft.photo, species: craft.species } })} />
          </SideBySide>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.palette}
          contentContainerStyle={[styles.pots, { paddingHorizontal: gutter, paddingBottom: insets.bottom + 20 }]}>
          {pots.map((paint, index) =>
            free || left[index] ? (
              <Pressable
                key={paint + index}
                accessibilityRole="button"
                accessibilityLabel={free ? `Colour ${index + 1}` : `Colour ${index + 1}, ${left[index]} parts left`}
                accessibilityState={{ selected: index === color }}
                onPress={() => {
                  setColor(index);
                  setLook(false);
                }}
                style={styles.pot}>
                <View style={[styles.paint, { backgroundColor: paint }, index === color && styles.paintOn]}>
                  {free ? (
                    index === color ? <Ionicons name="checkmark" size={24} color={isLight(paint) ? Colors.ink : '#FFFFFF'} /> : null
                  ) : (
                    <Text style={[styles.number, { color: isLight(paint) ? Colors.ink : '#FFFFFF' }]}>{index + 1}</Text>
                  )}
                </View>
                {free ? null : <Text style={styles.left}>{left[index]} left</Text>}
              </Pressable>
            ) : null,
          )}
        </ScrollView>
      )}
    </View>
  );
}

const NONE = {};
const isLight = (hex: string) =>
  parseInt(hex.slice(1, 3), 16) * 0.3 + parseInt(hex.slice(3, 5), 16) * 0.59 + parseInt(hex.slice(5, 7), 16) * 0.11 > 140;

// The outlines and numbers never change, so they are drawn only once. Paint goes over the top.
const Numbers = memo(function Numbers({ painting, width, height, numbers }: { painting: LinedPainting; width: number; height: number; numbers: boolean }) {
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${painting.width} ${painting.height}`}>
      <Path d={`M0 0H${painting.width}V${painting.height}H0Z`} fill="#FFFFFF" />
      {numbers ? <Ink painting={painting} opacity={0.45} /> : null}
      <Path d={painting.shapes.map((shape) => shape.path).join('')} fill="none" stroke={numbers ? '#8E8A92' : '#CFCAD3'} strokeWidth={0.35} />
      {(numbers ? painting.shapes : []).map((shape, id) => {
        const size = Math.max(1.6, Math.min(5.5, shape.room * 0.95));
        return (
          <SvgText key={id} x={shape.x} y={shape.y + size * 0.36} fontSize={size} fill="#4A4650" textAnchor="middle">
            {shape.color + 1}
          </SvgText>
        );
      })}
    </Svg>
  );
});

// A drawing, from back to front, so that whatever stands in front hides the paint and lines behind it.
function Drawing({ painting, layers, width, height, numbers, colours }: { painting: Painting; layers: Layer[]; width: number; height: number; numbers: boolean; colours: (string | undefined)[] }) {
  return (
    <>
      <Svg width={width} height={height} viewBox={`0 0 ${painting.width} ${painting.height}`}>
        {layers.map((layer, i) => (
          <OneLayer key={i} layer={layer} painting={painting} scale={painting.width / WIDE} colours={layer.shapes.map((id) => colours[id] ?? '').join()} />
        ))}
      </Svg>
      {numbers ? <DrawnNumbers painting={painting} width={width} height={height} hidden={colours} /> : null}
    </>
  );
}

// Only drawn again when one of its own parts gets a colour.
const OneLayer = memo(function OneLayer({ layer, painting, scale, colours }: { layer: Layer; painting: Painting; scale: number; colours: string }) {
  const { d, fill, line, thick, move: [x, y, size] = [0, 0, 1], shapes, animal } = layer;
  const place = `translate(${x * scale} ${y * scale}) scale(${size * scale})`;
  const own = colours.split(',');
  const flat = !animal && shapes.length ? own[0] || fill : fill;
  const paths = new Map<string, string>();
  if (animal) shapes.forEach((id, i) => own[i] && paths.set(own[i], (paths.get(own[i]) ?? '') + painting.shapes[id].path));
  return (
    <G>
      <Path d={d} transform={place} fill={flat ?? 'none'} stroke={line} strokeWidth={line ? (thick ?? 2) : 0} strokeLinejoin="round" strokeLinecap="round" />
      {animal ? <Path d={shapes.map((id) => painting.shapes[id].path).join('')} fill="none" stroke="#B5AEB6" strokeWidth={0.6} /> : null}
      {[...paths].map(([colour, path]) => (
        <Path key={colour} d={path} fill={colour} fillRule="evenodd" stroke={colour} strokeWidth={0.7} />
      ))}
    </G>
  );
});

const DrawnNumbers = memo(function DrawnNumbers({ painting, width, height, hidden }: { painting: Painting; width: number; height: number; hidden: (string | undefined)[] }) {
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${painting.width} ${painting.height}`} style={StyleSheet.absoluteFill}>
      {painting.shapes.map((shape, id) => {
        const size = Math.max(4, Math.min(13, shape.room * 0.95));
        return hidden[id] ? null : (
          <SvgText key={id} x={shape.x} y={shape.y + size * 0.36} fontFamily={Fonts.bold} fontSize={size} fill="#4A4650" textAnchor="middle">
            {shape.color + 1}
          </SvgText>
        );
      })}
    </Svg>
  );
});

const Ink = ({ painting, opacity }: { painting: LinedPainting; opacity: number }) =>
  painting.lines ? <SvgImage href={{ uri: painting.lines }} width={painting.width} height={painting.height} preserveAspectRatio="none" opacity={opacity} /> : null;

const Lines = memo(function Lines({ painting, width, height }: { painting: LinedPainting; width: number; height: number }) {
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${painting.width} ${painting.height}`} style={StyleSheet.absoluteFill}>
      <Ink painting={painting} opacity={0.92} />
    </Svg>
  );
});

// What is painted so far: the shapes that are done in their own colours, or the colours you chose.
// With neither, the whole picture as it will be.
const Paint = memo(function Paint({ painting, done, paints }: { painting: LinedPainting; done?: Set<number>; paints?: Record<number, string> }) {
  const layers = useMemo(() => {
    const paths = new Map<string, string>();
    painting.shapes.forEach((shape, id) => {
      const colour = paints ? paints[id] : !done || done.has(id) ? painting.colors[shape.color] : undefined;
      if (colour) paths.set(colour, (paths.get(colour) ?? '') + shape.path);
    });
    return [...paths];
  }, [painting, done, paints]);
  return (
    <G>
      {layers.map(([colour, path]) => (
        <Path key={colour} d={path} fill={colour} fillRule="evenodd" stroke={colour} strokeWidth={0.45} />
      ))}
      {/* The animal's own lines come out where you have painted. */}
      {paints || !layers.length ? null : (
        <>
          <Defs>
            <ClipPath id="painted">
              <Path d={done ? layers.map(([, path]) => path).join('') : `M0 0H${painting.width}V${painting.height}H0Z`} clipRule="evenodd" />
            </ClipPath>
          </Defs>
          <G clipPath="url(#painted)">
            <Ink painting={painting} opacity={0.75} />
          </G>
        </>
      )}
    </G>
  );
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ground },
  fill: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  text: { flexShrink: 1, fontFamily: Fonts.body, fontSize: 17, lineHeight: 25, color: Colors.text },
  canvas: { alignSelf: 'center', borderRadius: 14, boxShadow: '0 16px 40px rgba(0,0,0,0.5)' },
  count: { flex: 1, marginLeft: 4, fontFamily: Fonts.display, fontSize: 24, lineHeight: 30, paddingTop: 4, letterSpacing: -0.6, color: Colors.text },
  palette: { flex: 1 },
  pots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, paddingTop: 6, maxWidth: 900, width: '100%', alignSelf: 'center' },
  pot: { alignItems: 'center', gap: 4 },
  paint: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.25)' },
  paintOn: { borderColor: Colors.sign, transform: [{ scale: 1.1 }] },
  number: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 24, paddingTop: 3 },
  left: { fontFamily: Fonts.body, fontSize: 13, lineHeight: 17, color: Colors.textSoft },
  finished: { alignItems: 'center', gap: Spacing.md },
});
