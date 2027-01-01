// What the map draws in a browser: one picture, made by the graphics chip (see gl.ts). The buttons
// for keyboards and screen readers lie over it unseen, and take their places when the map rests.
import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, useDeferredValue, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { StyleSheet } from 'react-native';

import { openBoard, type Board, type Ink, type Line, type Stamp, type Thing } from '@/components/map/gl';
import { FIGURE, PLACE_ICONS, type Pin, type Sign } from '@/components/map/names';
import { Standing, type SceneProps } from '@/components/map/standing';
import type { View3 } from '@/components/map/view';
import { Colors, Fonts } from '@/constants/theme';
import type { Place, PlaceKind, Point } from '@/lib/geo';

type Pen = CanvasRenderingContext2D;
const SIGN: Ink = [1, 196 / 255, 74 / 255, 1];
const DARK: Ink = [16 / 255, 12 / 255, 10 / 255, 0.7];
const PALE: Ink = [1, 243 / 255, 208 / 255, 0.6];
const TRAIL: Ink = [92 / 255, 200 / 255, 1, 1];

// The letters of the app and its icons have to be here before anything is painted with them.
let lettersHere = false;
const letters = () =>
  Promise.all([Ionicons.loadFont(), ...[Fonts.bold, Fonts.medium].map((font) => document.fonts.load(`14px ${font}`))])
    .then(() => document.fonts.load(`12px ${Ionicons.getFontFamily()}`))
    .catch(() => {})
    .finally(() => {
      lettersHere = true;
    });

let ruler: Pen | null;
const widths = new Map<string, number>();
function widthOf(text: string, size: number, font: string) {
  const key = `${font}${size}${text}`;
  let wide = widths.get(key);
  if (wide === undefined) {
    ruler ??= document.createElement('canvas').getContext('2d')!;
    ruler.font = `${size}px ${font}`;
    wide = ruler.measureText(text).width;
    if (lettersHere) widths.set(key, wide);
  }
  return wide;
}
function write(pen: Pen, text: string, size: number, font: string, color: string, x = 0, y = 0, align: CanvasTextAlign = 'center') {
  pen.font = `${size}px ${font}`;
  pen.textAlign = align;
  pen.fillStyle = color;
  pen.fillText(text, x, y + size * 0.35); // capitals stand 0.7 high, so this puts them in the middle
}
function icon(pen: Pen, name: keyof typeof Ionicons.glyphMap, size: number, color: string) {
  const code = Ionicons.glyphMap[name];
  pen.font = `${size}px ${Ionicons.getFontFamily()}`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillStyle = color;
  pen.fillText(typeof code === 'number' ? String.fromCodePoint(code) : code, 0, 0);
  pen.textBaseline = 'alphabetic';
}
function circle(pen: Pen, radius: number, color: string, x = 0, y = 0) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, 7);
  pen.fillStyle = color;
  pen.fill();
}
function panel(pen: Pen, w: number, h: number, radius: number, color: string) {
  pen.beginPath();
  pen.roundRect(-w / 2, -h / 2, w, h, radius);
  pen.fillStyle = color;
  pen.fill();
}
function shade(pen: Pen, blur: number, color: string, down = 0) {
  const sharp = pen.getTransform().a; // shadows don't grow along with the rest
  pen.shadowBlur = blur * sharp;
  pen.shadowOffsetY = down * sharp;
  pen.shadowColor = color;
}

const isMinor = (kind: PlaceKind) => kind === 'water' || kind === 'view';
const placeStamp = (kind: PlaceKind): Stamp => ({
  key: `icon ${kind}`,
  w: 34,
  h: 34,
  paint: (pen) => {
    const minor = isMinor(kind);
    shade(pen, 4, 'rgba(0,0,0,0.6)', 1);
    circle(pen, minor ? 9 : 11, minor ? 'rgb(28,98,140)' : kind === 'gate' ? Colors.sign : '#FFFFFF');
    shade(pen, 0, 'transparent');
    icon(pen, PLACE_ICONS[kind], minor ? 10 : 12, minor ? '#FFFFFF' : Colors.ink);
  },
});
const nameLook = (kind: PlaceKind) => (isMinor(kind) ? ([12, Fonts.medium] as const) : ([14, Fonts.bold] as const));
const nameStamp = (place: Place): Stamp => {
  const [size, font] = nameLook(place.kind);
  return {
    key: `name ${isMinor(place.kind)} ${place.name}`,
    w: widthOf(place.name, size, font) + 16,
    h: size + 18,
    paint: (pen) => {
      shade(pen, 5, 'rgba(10,8,8,0.95)');
      write(pen, place.name, size, font, '#FFFFFF');
      write(pen, place.name, size, font, '#FFFFFF');
    },
  };
};
const signStamp = ({ name, tar }: Sign): Stamp => {
  const wide = widthOf(name, 11, Fonts.bold) + 10;
  return {
    key: `sign ${tar} ${name}`,
    w: wide + 2,
    h: 19,
    paint: (pen) => {
      panel(pen, wide, 17, 4, tar ? '#1F5B3A' : '#3B2A1C');
      write(pen, name, 11, Fonts.bold, tar ? Colors.sign : '#F6DDB3');
    },
  };
};
const DOT: Stamp = {
  key: 'dot',
  w: 16,
  h: 16,
  paint: (pen) => {
    circle(pen, 7, Colors.ink);
    circle(pen, 4.5, Colors.sign);
  },
};
const ME: Stamp = {
  key: 'me',
  w: 36,
  h: 36,
  paint: (pen) => {
    circle(pen, 17, 'rgba(66,153,255,0.3)');
    circle(pen, 8, '#FFFFFF');
    circle(pen, 5, '#2E7DF6');
  },
};
const CAR: Stamp = {
  key: 'car',
  w: 64,
  h: 64,
  paint: (pen) => {
    shade(pen, 12, 'rgba(0,0,0,0.5)', 4);
    circle(pen, 18, Colors.ink);
    shade(pen, 0, 'transparent');
    circle(pen, 15.5, '#FFFFFF');
    icon(pen, 'car-sport', 20, Colors.ink);
  },
};
const TAG_WIDE = () => widthOf('Example', 12, Fonts.medium) + 14;
const tagStamp = (): Stamp => ({
  key: 'example',
  w: TAG_WIDE() + 2,
  h: 23,
  paint: (pen) => {
    panel(pen, TAG_WIDE(), 21, 6, 'rgba(255,241,229,0.26)');
    pen.globalCompositeOperation = 'destination-out';
    panel(pen, TAG_WIDE() - 2, 19, 5, '#000000');
    pen.globalCompositeOperation = 'source-over';
    panel(pen, TAG_WIDE() - 2, 19, 5, 'rgba(20,14,16,0.6)');
    write(pen, 'Example', 12, Fonts.medium, 'rgba(255,241,229,0.9)');
  },
});
const countWide = (count: number) => Math.max(20, widthOf(`${count}`, 13, Fonts.bold) + 10);
const countStamp = (count: number): Stamp => ({
  key: `count ${count}`,
  w: countWide(count) + 2,
  h: 22,
  paint: (pen) => {
    panel(pen, countWide(count), 20, 10, Colors.sign);
    write(pen, `${count}`, 13, Fonts.bold, Colors.ink);
  },
});
const figureStamp = ({ figure }: Pin): Stamp => ({
  key: `figure ${figure!.source}`,
  w: FIGURE.width + 4,
  h: FIGURE.height + 8, // the animal's feet are 8 above the bottom
  needs: figure!.source,
  paint: (pen, image) => {
    const feet = FIGURE.height / 2 - 4;
    const ground = pen.createRadialGradient(0, 0, 4, 0, 0, 25);
    ground.addColorStop(0, 'rgba(8,6,4,0.55)');
    ground.addColorStop(0.55, 'rgba(8,6,4,0.38)');
    ground.addColorStop(1, 'rgba(8,6,4,0)');
    pen.save();
    pen.translate(0, feet - 1);
    pen.scale(1, 0.27);
    circle(pen, 25, 'transparent');
    pen.fillStyle = ground;
    pen.fill();
    pen.restore();
    const fit = Math.min((FIGURE.width * figure!.size) / image!.naturalWidth, ((FIGURE.height - 5) * figure!.size) / image!.naturalHeight);
    const [w, h] = [image!.naturalWidth * fit, image!.naturalHeight * fit];
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(image!, -w / 2, feet - h, w, h);
  },
});
const photoStamp = ({ photo }: Pin): Stamp => ({
  key: `photo ${photo}`,
  w: 44,
  h: 54,
  needs: photo,
  paint: (pen, image) => {
    pen.fillStyle = Colors.sign;
    pen.fillRect(-1.5, 14, 3, 10);
    circle(pen, 21, Colors.sign, 0, -5);
    pen.save();
    circle(pen, 18.5, Colors.night, 0, -5);
    pen.clip();
    const [iw, ih] = [image!.naturalWidth, image!.naturalHeight];
    const fit = 37 / Math.min(iw, ih);
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(image!, (-iw * fit) / 2, -5 - (ih * fit) / 2, iw * fit, ih * fit);
    pen.restore();
  },
});

const nameFrom = (kind: PlaceKind) => (isMinor(kind) ? 13 : 15);

// Everything that stands on the map, from underneath to on top.
function gather(signs: Sign[], labels: SceneProps['labels'], pins: Pin[], crowded: Set<string>, me: Point | undefined, car: Point | undefined) {
  const things: Thing[] = signs.map((sign) => ({ key: sign.key, x: sign.x, y: sign.y, dx: 0, dy: 0, stamp: signStamp(sign), on: true }));
  for (const { place, named } of labels) {
    const key = place.kind + place.name;
    const { x, y } = place;
    things.push({ key, x, y, dx: 0, dy: 0, stamp: placeStamp(place.kind), on: true });
    if (!named) continue;
    const [size, font] = nameLook(place.kind);
    things.push({ key: `${key}/name`, x, y, dx: nameFrom(place.kind) + widthOf(place.name, size, font) / 2, dy: 0, stamp: nameStamp(place), on: true });
  }
  for (const pin of pins) things.push({ key: `${pin.id}/dot`, x: pin.x, y: pin.y, dx: 0, dy: 0, stamp: DOT, on: crowded.has(pin.id), strong: pin.faded ? 0.72 : 1, pops: true });
  for (const pin of pins) {
    const same = { x: pin.x, y: pin.y, on: !crowded.has(pin.id), strong: pin.faded ? 0.72 : 1, pops: true };
    things.push(
      pin.figure
        ? { ...same, key: pin.id, dx: 0, dy: -(FIGURE.height / 2 - 4), stamp: figureStamp(pin) }
        : { ...same, key: pin.id, dx: 0, dy: -24, stamp: photoStamp(pin) },
    );
    if (pin.example) things.push({ ...same, key: `${pin.id}/example`, dx: 0, dy: pin.figure ? 17.5 : 13.5, stamp: tagStamp() });
    if (pin.count && pin.count > 1)
      things.push({ ...same, key: `${pin.id}/count`, dx: (pin.figure ? FIGURE.width / 2 : 21) + 4 - countWide(pin.count) / 2, dy: pin.figure ? -53 : -42, stamp: countStamp(pin.count) });
  }
  if (me) things.push({ key: 'me', ...me, dx: 0, dy: 0, stamp: ME, on: true });
  if (car) things.push({ key: 'car', ...car, dx: 0, dy: 0, stamp: CAR, on: true });
  return things;
}

// Where something is on the screen, and how big the part is that you can tap.
const pinBox = (pin: Pin, dot: boolean) => (dot ? [-14, -14, 28, 28] : pin.figure ? [-38, -61, 76, 66] : [-21, -50, 42, 51]);
const placeBox = ({ place, named }: SceneProps['labels'][number]) => {
  const [size, font] = nameLook(place.kind);
  return [-11, -11, named ? 26 + widthOf(place.name, size, font) : 22, 22];
};

let able: boolean | undefined;
function canDraw() {
  if (able === undefined) {
    const test = document.createElement('canvas').getContext('webgl2');
    able = Boolean(test);
    test?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return able;
}

export function Scene(props: SceneProps) {
  // When the drawing breaks down, start with a new one. After a few times, use the older way.
  const [tries, setTries] = useState(() => (canDraw() ? 0 : 9));
  return tries > 2 ? <Standing {...props} /> : <Drawn key={tries} {...props} onTrouble={() => setTries((old) => old + 1)} />;
}

function Drawn({ live, view, width, height, route, trails, play, signs, labels, pins, crowded, me, onPin, onPlace, hit, onTrouble }: SceneProps & { onTrouble: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const board = useRef<Board>(undefined);
  const ask = useRef(() => {});
  const { cx, cy, s } = live;
  const [round, setRound] = useState(0); // one more each time the drawing starts afresh
  const trouble = useRef(onTrouble);

  const drive = useMemo(() => {
    if (!play) return;
    const { points, part } = play;
    const along = [0];
    for (let i = 1; i < points.length; i++) along.push(along[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
    const long = along[along.length - 1] || 1;
    const now = () => part.get() * long;
    const at = (): Point => {
      const far = now();
      let [low, high] = [0, along.length - 1];
      while (high - low > 1) {
        const middle = (low + high) >> 1;
        if (along[middle] <= far) low = middle;
        else high = middle;
      }
      const share = Math.max(0, Math.min(1, (far - along[low]) / (along[high] - along[low] || 1)));
      const [a, b] = [points[low], points[high]];
      return { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share };
    };
    return { points, now, at, part };
  }, [play]);

  useLayoutEffect(() => {
    const element = canvas.current!;
    let frame = 0;
    let closed = false;
    const draw = () => {
      frame = 0;
      if (board.current?.draw({ cx: cx.get(), cy: cy.get(), s: s.get() })) request();
    };
    const request = () => {
      if (!closed) frame ||= requestAnimationFrame(draw);
    };
    ask.current = request;
    board.current = openBoard(element, Math.min(window.devicePixelRatio || 1, 3), request);
    if (!board.current) {
      // A phone may say yes first and no later. Then the older way takes over.
      const timer = setTimeout(() => trouble.current(), 0);
      return () => clearTimeout(timer);
    }
    if (!lettersHere)
      letters().then(() => {
        if (!closed) setRound((old) => old + 0.001);
      });
    // Phones take the graphics chip away from pages in the background. Give it all again afterwards.
    const lost = (event: Event) => event.preventDefault();
    const back = () => setRound((old) => Math.floor(old) + 1);
    element.addEventListener('webglcontextlost', lost);
    element.addEventListener('webglcontextrestored', back);
    // Back in the app, and still not given back? Then don't wait for it.
    let check: ReturnType<typeof setTimeout>;
    const awake = () => {
      clearTimeout(check);
      if (document.hidden) return;
      request();
      check = setTimeout(() => board.current?.lost() && trouble.current(), 900);
    };
    document.addEventListener('visibilitychange', awake);
    const id = Math.random();
    for (const one of [cx, cy, s]) one.addListener(id, request);
    return () => {
      closed = true;
      clearTimeout(check);
      document.removeEventListener('visibilitychange', awake);
      cancelAnimationFrame(frame);
      for (const one of [cx, cy, s]) one.removeListener(id);
      element.removeEventListener('webglcontextlost', lost);
      element.removeEventListener('webglcontextrestored', back);
      const old = board.current;
      board.current = undefined;
      // Only when it is really gone from the page.
      setTimeout(() => element.isConnected || old?.close(), 0);
    };
  }, [cx, cy, s, Math.floor(round)]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    board.current?.size(width, height);
    board.current?.draw({ cx: cx.get(), cy: cy.get(), s: s.get() });
    ask.current();
  }, [width, height, cx, cy, s, round]);

  useEffect(() => {
    if (!lettersHere) return ask.current();
    const lines: Line[] = [];
    for (const points of trails ?? []) lines.push({ points, color: TRAIL, thick: 4 });
    if (route) lines.push({ points: route, color: DARK, thick: 9.5 }, { points: route, color: SIGN, thick: 5.5 });
    if (drive) lines.push({ points: drive.points, color: DARK, thick: 9.5 }, { points: drive.points, color: PALE, thick: 5 }, { points: drive.points, color: SIGN, thick: 5.5, upTo: drive.now });
    board.current?.show(gather(signs, labels, pins, crowded, me, drive?.at()), lines);
    ask.current();
  }, [signs, labels, pins, crowded, me, route, trails, drive, round]);

  useEffect(() => {
    if (!drive) return;
    const id = Math.random();
    drive.part.addListener(id, () => {
      board.current?.place('car', drive.at());
      ask.current();
    });
    return () => drive.part.removeListener(id);
  }, [drive]);

  // What is under your finger: animals first, the newest on top, then places.
  useImperativeHandle(
    hit,
    () => (x: number, y: number) => {
      const within = (at: Point, [left, top, w, h]: number[], slop: number) => {
        const [px, py] = [x - width / 2 - (at.x - cx.get()) * s.get(), y - height / 2 - (at.y - cy.get()) * s.get()];
        return px > left - slop && px < left + w + slop && py > top - slop && py < top + h + slop;
      };
      for (const dot of [false, true]) {
        const pin = pins.findLast((one) => crowded.has(one.id) === dot && within(one, pinBox(one, dot), 0));
        if (pin) return () => onPin?.(pin.id);
        if (dot) break;
        const label = labels.find((one) => within(one.place, placeBox(one), 0)) ?? labels.find((one) => within(one.place, placeBox(one), 9));
        if (label) return () => onPlace?.(label.place);
      }
    },
    [pins, labels, crowded, cx, cy, s, width, height, onPin, onPlace],
  );

  const resting = useMemo(() => ({ view, labels, pins, crowded }), [view, labels, pins, crowded]);
  const unseen = useDeferredValue(resting, undefined);
  return (
    <>
      <canvas ref={canvas} style={{ ...StyleSheet.flatten(StyleSheet.absoluteFill), width, height, display: 'block' }} />
      {unseen ? <Buttons {...unseen} width={width} height={height} onPin={onPin} onPlace={onPlace} /> : null}
    </>
  );
}

type ButtonsProps = Pick<SceneProps, 'labels' | 'pins' | 'crowded' | 'width' | 'height' | 'onPin' | 'onPlace'> & { view: View3 };
const Buttons = memo(function Buttons({ view, labels, pins, crowded, width, height, onPin, onPlace }: ButtonsProps) {
  const put = (at: Point, [left, top, w, h]: number[]): CSSProperties | undefined => {
    const [x, y] = [width / 2 + (at.x - view.cx) * view.s + left, height / 2 + (at.y - view.cy) * view.s + top];
    return x + w < 0 || y + h < 0 || x > width || y > height ? undefined : { ...UNSEEN, left: x, top: y, width: w, height: h };
  };
  return (
    <div style={LAYER}>
      {labels.map((one) => {
        const style = put(one.place, placeBox(one));
        return style && <button key={one.place.kind + one.place.name} type="button" aria-label={one.place.name} style={style} onClick={() => onPlace?.(one.place)} />;
      })}
      {pins.map((pin) => {
        const style = put(pin, pinBox(pin, crowded.has(pin.id)));
        return style && <button key={pin.id} type="button" aria-label={pin.label} style={style} onClick={() => onPin?.(pin.id)} />;
      })}
    </div>
  );
});
const LAYER: CSSProperties = { position: 'absolute', inset: 0, overflow: 'hidden' };
const UNSEEN: CSSProperties = { position: 'absolute', padding: 0, margin: 0, border: 0, background: 'none', cursor: 'pointer', touchAction: 'none', WebkitTapHighlightColor: 'transparent' };
