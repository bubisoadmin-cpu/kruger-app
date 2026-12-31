// "What animal is it?": give it a photo and it says what it sees. Zooming in on the animal and asking
// again helps when it is far away. A photo taken just now can be logged; one from the library can't.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AlikeList } from '@/components/alike-list';
import { RoundButton, SideBySide, SignButton } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { alikeOf } from '@/constants/alike';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { identify, identifyOffline, isIdentifierReady, onPhone, startIdentifier, type Answer, type Guess, type Loading, type Trouble } from '@/lib/identify';
import { logPhoto, marksItself, onBoard, squareFor, SURE_ENOUGH } from '@/lib/log-photo';
import { deleteSighting, sightings } from '@/lib/sightings';
import { choosePhoto, takePhoto } from '@/lib/take-photo';

// `live`: the photo was taken just now with the camera, so it may be logged as a sighting.
type Props = { photo?: string; live?: boolean; onClose: () => void };
type State =
  | { step: 'fit' }
  | { step: 'looking'; closer?: boolean }
  | { step: 'loading'; loading?: Loading }
  | { step: 'answer'; answer: Answer }
  | { step: 'problem'; text: string; offline?: boolean; again?: boolean };

const CLOSEST = 14;
const TROUBLE: Record<Trouble, { text: string; offline?: boolean; again?: boolean }> = {
  offline: { text: 'There’s no connection right now, so Claude can’t look at your photo.', offline: true, again: true },
  unavailable: { text: 'Claude can’t look at photos here right now.', offline: true, again: true },
  refused: { text: 'You chose not to let the app ask Claude, so your photo wasn’t sent.', offline: true },
  busy: { text: 'Claude is busy, or you’ve used what you had for now. Try again a little later.', offline: true, again: true },
  failed: { text: 'That didn’t work. Try again.', offline: true, again: true },
};

export function Identifier({ photo: first, live: firstLive = false, onClose }: Props) {
  const { insets, gutter } = useLayout();
  const { width, height } = useWindowDimensions();
  const [photo, setPhoto] = useState(first);
  const [live, setLive] = useState(firstLive);
  const [shape, setShape] = useState<{ w: number; h: number }>();
  const [state, setState] = useState<State>(first ? { step: 'looking' } : { step: 'fit' });
  const [moved, setMoved] = useState(false); // since the last answer
  const [offline, setOffline] = useState(false); // who looked last
  const mine = sightings.use();
  const [logged, setLogged] = useState<{ id: string; square: boolean; photo: string }>();
  const [marking, setMarking] = useState(false); // saving the square it marks by itself
  const asked = useRef<AbortController>(undefined);
  const side = Math.round(Math.min(width - gutter * 2, 520, height * 0.44));

  // The photo starts so that its short side just fills the square.
  const w = shape ? side * Math.max(1, shape.w / shape.h) : side;
  const h = shape ? side * Math.max(1, shape.h / shape.w) : side;
  const zoom = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const before = useSharedValue(1);

  async function log(species: string) {
    if (!photo || kept?.photo === photo) return;
    const square = onBoard(species);
    const id = await logPhoto(species, photo);
    if (id) setLogged({ id, square, photo });
  }

  async function look(uri = photo, may = live, offline = false) {
    if (!uri) return;
    setOffline(offline);
    asked.current?.abort();
    const mine = (asked.current = new AbortController());
    const current = () => asked.current === mine && !mine.signal.aborted;
    const wide = side / (w * zoom.get());
    const square = { x: 0.5 - x.get() / (w * zoom.get()), y: 0.5 - y.get() / (h * zoom.get()), wide };
    setMoved(false);
    try {
      let answer: Answer;
      if (offline) {
        if (!isIdentifierReady()) {
          setState({ step: 'loading' });
          await startIdentifier((loading) => current() && setState({ step: 'loading', loading }));
          if (!current()) return;
        }
        setState({ step: 'looking' });
        answer = await identifyOffline(uri, zoom.get() > 1.15 ? square : undefined);
      } else {
        setState({ step: 'looking' });
        answer = await identify(uri, zoom.get() > 1.15 ? square : undefined, {
          signal: mine.signal,
          onCloser: () => current() && setState({ step: 'looking', closer: true }),
        });
      }
      if (!current()) return;
      // Sure enough, and on today's board: log it straight away, with this photo on the square.
      const sure = may && logged?.photo !== uri ? marksItself(answer) : undefined;
      setState({ step: 'answer', answer });
      if (sure) {
        setMarking(true);
        const id = await logPhoto(sure, uri);
        setMarking(false);
        if (id) setLogged({ id, square: true, photo: uri });
      }
    } catch (problem) {
      if (!current()) return;
      const code = (problem as { code?: Trouble }).code;
      // No connection, but the offline identifier is there already: use it straight away.
      if (!offline && code === 'offline' && isIdentifierReady()) return look(uri, may, true);
      if (offline) setState({ step: 'problem', text: 'The offline identifier couldn’t start. Check your connection, then try again.', offline: true });
      else setState({ step: 'problem', ...TROUBLE[code ?? 'failed'], ...(onPhone && { offline: false }) });
    }
  }

  // A photo that came along is looked at straight away.
  const start = useEffectEvent(() => {
    if (first) look(first, firstLive);
    else if (onPhone) startIdentifier(() => {}).catch(() => {}); // so the first photo doesn't wait
  });
  useEffect(() => {
    const soon = setTimeout(start, 0);
    return () => {
      clearTimeout(soon);
      asked.current?.abort();
    };
  }, []);

  function openPhoto(next: string | undefined, isLive: boolean) {
    if (!next) return;
    zoom.set(1);
    x.set(0);
    y.set(0);
    setShape(undefined);
    setPhoto(next);
    setLive(isLive);
    setLogged(undefined);
    look(next, isLive);
  }

  const limit = (value: number, size: number, scale: number) => {
    'worklet';
    const room = (size * scale - side) / 2;
    return Math.max(-room, Math.min(room, value));
  };
  const zoomBy = (by: number) => {
    const next = Math.max(1, Math.min(CLOSEST, zoom.get() * by));
    const grow = next / zoom.get();
    zoom.set(next);
    x.set(limit(x.get() * grow, w, next));
    y.set(limit(y.get() * grow, h, next));
    setMoved(true);
  };
  const pan = usePanGesture({
    minDistance: 2,
    averageTouches: true,
    onUpdate: (event) => {
      x.set(limit(x.get() + event.changeX, w, zoom.get()));
      y.set(limit(y.get() + event.changeY, h, zoom.get()));
    },
    onDeactivate: () => {
      scheduleOnRN(setMoved, true);
    },
  });
  const pinch = usePinchGesture({
    onActivate: () => {
      before.set(zoom.get());
    },
    onUpdate: (event) => {
      const next = Math.max(1, Math.min(CLOSEST, before.get() * event.scale));
      const grow = next / zoom.get();
      const [fx, fy] = [event.focalX - side / 2, event.focalY - side / 2];
      zoom.set(next);
      x.set(limit(fx - (fx - x.get()) * grow, w, next));
      y.set(limit(fy - (fy - y.get()) * grow, h, next));
    },
    onDeactivate: () => {
      scheduleOnRN(setMoved, true);
    },
  });
  const gesture = useSimultaneousGestures(pan, pinch);
  const placed = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: zoom.get() }] }));

  const choose = async () => openPhoto(await choosePhoto(), false);
  const take = async () => openPhoto(await takePhoto(), true);
  const loading = state.step === 'loading' ? state.loading : undefined;
  const kept = logged && mine.some((item) => item.id === logged.id) ? logged : undefined;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + Spacing.md }]}>
      <Dusk />
      <View style={[styles.bar, { paddingHorizontal: gutter }]}>
        <RoundButton icon="chevron-back" label="Back" onPress={onClose} />
        <Text accessibilityRole="header" style={styles.title}>
          Which animal is it?
        </Text>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: insets.bottom + 40 }}>
        <View style={{ width: side, alignSelf: 'center' }}>
          {photo ? (
            <View>
              <GestureDetector gesture={gesture} touchAction="none">
                <View collapsable={false} accessibilityLabel="Your photo. Move and pinch it" style={[styles.square, { width: side, height: side }]}>
                  <Animated.View style={[{ position: 'absolute', width: w, height: h, left: (side - w) / 2, top: (side - h) / 2 }, placed]}>
                    <Image
                      source={photo}
                      style={StyleSheet.absoluteFill}
                      contentFit="cover"
                      onLoad={({ source }) => setShape({ w: source.width, h: source.height })}
                      onError={() => setState({ step: 'problem', text: 'This photo wouldn’t open. Try another one.' })}
                    />
                  </Animated.View>
                  {state.step === 'looking' ? <Sweep side={side} /> : null}
                </View>
              </GestureDetector>
              <View style={styles.zoom}>
                <RoundButton icon="add" label="Closer" onPress={() => zoomBy(1.4)} />
                <RoundButton icon="remove" label="Further away" onPress={() => zoomBy(1 / 1.4)} />
              </View>
            </View>
          ) : (
            <View style={[styles.square, styles.empty, { width: side, height: side * 0.72 }]}>
              <Ionicons name="paw-outline" size={56} color={Colors.sign} />
              <Text style={styles.emptyText}>Take a photo of any animal or bird, and find out what it is.</Text>
            </View>
          )}

          {!photo ? (
            <View style={styles.buttons}>
              <SideBySide>
                <SignButton icon="camera" label="Take a photo" onPress={take} />
                <SignButton quiet icon="image-outline" label="Older photo" onPress={choose} />
              </SideBySide>
              <Text style={styles.small}>An older photo gets an answer too, but only one taken now can be logged as a sighting.</Text>
            </View>
          ) : null}

          {photo && moved && state.step !== 'looking' && state.step !== 'loading' ? (
            <View style={styles.buttons}>
              <SignButton wide icon="search" label="Look again, closer" onPress={() => look(photo, live, offline)} />
            </View>
          ) : null}

          {state.step === 'loading' ? (
            <View accessibilityLiveRegion="polite">
              <Text style={styles.head}>{loading && loading.got >= loading.all ? 'Almost ready' : 'Getting the offline identifier'}</Text>
              <View style={styles.track}>
                <View style={[styles.done, { width: `${loading ? Math.min(100, (100 * loading.got) / loading.all) : 1}%` }]} />
              </View>
              <Text style={styles.small}>
                {loading && loading.all > 1 ? `${Math.round(loading.got / 1e6)} of ${Math.round(loading.all / 1e6)} MB. ` : ''}Keep this open.
              </Text>
            </View>
          ) : null}
          {state.step === 'looking' ? (
            <View accessibilityLiveRegion="polite">
              <Text style={styles.head}>{state.closer ? 'Taking a closer look…' : 'Looking at your photo…'}</Text>
              <Text style={styles.small}>{state.closer ? 'This one is tricky. It can take up to a minute.' : 'This usually takes a few seconds.'}</Text>
            </View>
          ) : null}
          {state.step === 'problem' ? (
            <>
              <Text style={styles.text}>{state.text}</Text>
              <View style={styles.buttons}>
                {photo && state.again ? <SignButton wide label="Try again" onPress={() => look()} /> : null}
                {photo && state.offline ? (
                  <>
                    <SignButton wide quiet icon="download-outline" label="Use the offline identifier" onPress={() => look(photo, live, true)} />
                    <Text style={styles.small}>
                      {isIdentifierReady() ? 'It works without a connection' : 'It downloads 54 MB first'}. It’s good with most animals, but Claude is better with rare birds and unclear photos.
                    </Text>
                  </>
                ) : null}
              </View>
            </>
          ) : null}
          {photo && state.step === 'answer' ? <Result answer={state.answer} live={live} logged={kept} marking={marking} onLog={log} /> : null}

          {photo && state.step !== 'looking' && state.step !== 'loading' ? (
            <View style={styles.buttons}>
              <SideBySide>
                <SignButton quiet icon="camera-outline" label="New photo" onPress={take} />
                <SignButton quiet icon="image-outline" label="Older photo" onPress={choose} />
              </SideBySide>
            </View>
          ) : null}
          <Text style={[styles.small, styles.private]}>
            {onPhone || offline
              ? 'Your phone looks at the photo itself. It isn’t sent anywhere, and it works without a connection.'
              : 'Claude looks at your photo, so it is sent to Claude and counts towards your own Claude use.'}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

// A band of light that goes over the photo while it is being looked at.
function Sweep({ side }: { side: number }) {
  const still = useReducedMotion();
  const at = useSharedValue(0);
  useEffect(() => {
    if (!still) at.set(withRepeat(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [at, still]);
  const placed = useAnimatedStyle(() => ({ transform: [{ translateY: at.get() * (side + 110) - 110 }] }));
  return (
    <Animated.View style={[styles.sweep, placed]}>
      <LinearGradient colors={['rgba(255,210,110,0)', 'rgba(255,210,110,0.42)', 'rgba(255,210,110,0)']} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

type ResultProps = { answer: Answer; live: boolean; logged?: { id: string; square: boolean }; marking: boolean; onLog: (species: string) => void };

function Result({ answer, live, logged, marking, onLog }: ResultProps) {
  const [best, ...rest] = answer.guesses;
  // What it could also be: the other guesses, then the ones people often mix up with it. Never itself.
  const known = best ? alikeOf(best.key).map((one) => ({ ...one, name: getSpecies(one.id)?.name ?? one.name })) : [];
  const others = rest.filter((guess) => guess.key !== best.key && guess.name !== best.name);
  const more = known.filter((one) => one.name !== best.name && !others.some((guess) => guess.name === one.name || (one.id && guess.id === one.id)));
  return (
    <View accessibilityLiveRegion="polite">
      <Text style={styles.head}>{answer.head}</Text>
      {answer.text ? <Text style={styles.text}>{answer.text}</Text> : null}
      {answer.care ? (
        <View style={styles.care}>
          <Ionicons name="warning" size={20} color="#FFB38A" />
          <Text style={styles.careText}>{answer.care}</Text>
        </View>
      ) : null}
      {best ? <Suggestion key={best.key} guess={best} first live={live} done={marking || Boolean(logged)} tell={answer.why} onLog={onLog} /> : null}
      {logged ? (
        <View style={styles.won}>
          <Text style={styles.wonHead}>{logged.square ? 'Sighting loaded. Square won!' : 'Sighting loaded'}</Text>
          <Text style={styles.wonText}>
            It’s in Sightings{logged.square ? ' and on today’s bingo board' : ''}. How many, where and a note can wait until later.
          </Text>
          <View style={styles.pair}><SideBySide>
            <SignButton label="Add details" onPress={() => router.push({ pathname: '/log', params: { id: logged.id } })} />
            {logged.square ? <SignButton quiet label="See the board" onPress={() => router.navigate('/bingo')} /> : null}
            <SignButton quiet label="Remove it" onPress={() => deleteSighting(logged.id)} />
          </SideBySide></View>
        </View>
      ) : null}
      {best?.id && !logged && !marking ? <BingoNote species={best.id} chance={best.chance} live={live} /> : null}
      {answer.guesses.length ? <Text style={styles.guess}>This is a guess. Never use it to decide if an animal is safe.</Text> : null}
      {best ? (
        <>
          <Text accessibilityRole="header" style={styles.also}>
            {answer.kind === 'unsure' ? 'It could also be' : 'Could also be mistaken for'}
          </Text>
          {others.map((guess) => (
            <Suggestion key={guess.key} guess={guess} first={false} live={live} done={marking || Boolean(logged)} tell={getSpecies(guess.id)?.clue ?? known.find((one) => one.name === guess.name)?.tell} onLog={onLog} />
          ))}
          <AlikeList list={more} />
          {others.length || more.length ? null : <Text style={styles.small}>Nothing else in Kruger looks much like it.</Text>}
        </>
      ) : null}
      {answer.kind === 'sure' ? null : <Text style={styles.small}>Pinch the photo until the animal fills the square, then look again. Or try a sharper photo.</Text>}
    </View>
  );
}

// Why this photo didn't mark a bingo square by itself.
function BingoNote({ species, chance, live }: { species: string; chance: number; live: boolean }) {
  const square = squareFor(species);
  const text = {
    missing: 'Bingo: not on today’s card.',
    won: 'Bingo: you already have this one today.',
    closed: 'Bingo: it’s on the card, but bingo is closed now.',
    free: !live
      ? 'Bingo: it’s on today’s card, but only a photo taken now can win the square.'
      : Math.round(chance * 100) > SURE_ENOUGH
        ? 'Bingo: it’s on today’s card. Log it to win the square.'
        : `Bingo: it’s on today’s card. At ${SURE_ENOUGH}% or less you decide: log it if it’s right, and the square is yours.`,
  }[square];
  return (
    <View style={styles.bingo}>
      <Ionicons name={square === 'won' ? 'checkmark-circle' : 'grid-outline'} size={20} color={Colors.sign} />
      <Text style={styles.bingoText}>{text}</Text>
    </View>
  );
}

type SuggestionProps = { guess: Guess; first: boolean; live: boolean; done: boolean; tell?: string; onLog: (species: string) => void };
function Suggestion({ guess, first, live, done, tell, onLog }: SuggestionProps) {
  const species = getSpecies(guess.id);
  return (
    <View style={styles.one}>
      <View style={styles.oneTop}>
        {species ? <Image source={species.photo} style={styles.photo} contentFit="cover" /> : null}
        <View style={styles.words}>
          <Text style={styles.name}>{guess.name}</Text>
          <Text style={styles.latin}>{guess.latin}</Text>
          <View style={styles.chance}>
            <View style={[styles.done, { width: `${Math.max(3, guess.chance * 100)}%` }]} />
          </View>
        </View>
        <Text style={styles.percent}>{Math.round(guess.chance * 100)}%</Text>
      </View>
      {tell ? <Text style={styles.tell}>{tell}</Text> : null}
      {species ? (
        <View style={styles.choices}><SideBySide>
          {live && !done ? <SignButton quiet={!first} icon="checkmark" label="Yes, log it" onPress={() => onLog(species.id)} /> : null}
          <SignButton quiet icon="book-outline" label="Read about it" onPress={() => router.push({ pathname: '/species', params: { id: species.id } })} />
        </SideBySide></View>
      ) : (
        <Text style={styles.small}>{guess.never ? 'The app never saves rhinos or pangolins, to keep them safe.' : 'This one isn’t in the app’s own guide, so it can’t be logged.'}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ground },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: Spacing.md, width: '100%', maxWidth: 940, alignSelf: 'center' },
  title: { flexShrink: 1, fontFamily: Fonts.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.8, color: Colors.text },
  square: { borderRadius: 24, overflow: 'hidden', backgroundColor: Colors.night },
  empty: { alignItems: 'center', justifyContent: 'center', gap: 14, padding: Spacing.lg, backgroundColor: 'rgba(255,255,255,0.07)' },
  emptyText: { textAlign: 'center', maxWidth: 280, fontFamily: Fonts.medium, fontSize: 18, lineHeight: 25, color: Colors.text },
  zoom: { position: 'absolute', right: 10, bottom: 10, gap: 8 },
  buttons: { marginTop: 14, gap: 10 },
  head: { marginTop: 18, fontFamily: Fonts.display, fontSize: 25, lineHeight: 31, letterSpacing: -0.6, color: Colors.sign },
  won: { marginTop: 14, borderRadius: 20, padding: 16, backgroundColor: 'rgba(255,200,61,0.16)' },
  wonHead: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 25, color: Colors.sign },
  wonText: { marginTop: 2, fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.text },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  sweep: { position: 'absolute', left: 0, right: 0, top: 0, height: 110, pointerEvents: 'none' },
  also: { marginTop: 26, fontFamily: Fonts.bold, fontSize: 21, lineHeight: 27, letterSpacing: -0.4, color: Colors.text },
  tell: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.text },
  text: { marginTop: 12, fontFamily: Fonts.body, fontSize: 17, lineHeight: 24, color: Colors.text },
  small: { marginTop: 10, fontFamily: Fonts.body, fontSize: 15, lineHeight: 21, color: Colors.textSoft },
  private: { marginTop: 18, textAlign: 'center' },
  guess: { marginTop: 14, fontFamily: Fonts.bold, fontSize: 16, lineHeight: 22, color: Colors.text },
  track: { height: 8, marginTop: 14, borderRadius: 4, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.18)' },
  done: { height: '100%', borderRadius: 4, backgroundColor: Colors.sign },
  care: { flexDirection: 'row', gap: 10, marginTop: 12, borderRadius: 14, padding: 12, backgroundColor: 'rgba(190,70,30,0.35)' },
  careText: { flex: 1, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: '#FFE3D3' },
  bingo: { flexDirection: 'row', gap: 10, marginTop: 14 },
  bingoText: { flex: 1, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 22, color: Colors.text },
  one: { marginTop: 12, borderRadius: 20, padding: 12, gap: 12, backgroundColor: 'rgba(255,255,255,0.08)' },
  oneTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photo: { width: 76, height: 76, borderRadius: 14 },
  words: { flex: 1 },
  name: { fontFamily: Fonts.bold, fontSize: 20, lineHeight: 25, letterSpacing: -0.3, color: Colors.text },
  latin: { fontFamily: Fonts.italic, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  chance: { height: 6, marginTop: 7, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.18)' },
  percent: { fontFamily: Fonts.bold, fontSize: 18, color: Colors.text },
});
