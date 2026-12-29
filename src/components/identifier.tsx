// "What animal is it?": choose a photo, fit the animal in the square, and get up to three guesses.
// Nothing is filled in until the person says which one it is.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AlikeList } from '@/components/alike-list';
import { RoundButton, SignButton } from '@/components/buttons';
import { alikeOf } from '@/constants/alike';
import { getSpecies, type Species } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useTileShot } from '@/hooks/use-tile-shot';
import { boardFor, parkDay, wonOn } from '@/lib/bingo';
import { identify, isIdentifierReady, startIdentifier, type Answer, type Guess, type Loading } from '@/lib/identify';
import { sightings } from '@/lib/sightings';
import { choosePhoto, takePhoto } from '@/lib/take-photo';

// `bingo`: when it is quite sure, the photo also wins today's bingo square of that animal.
type Props = { photo?: string; bingo?: boolean; onPick: (species: Species, photo: string) => void; onClose: () => void };
type State = { step: 'fit' | 'looking' } | { step: 'loading'; loading?: Loading } | { step: 'answer'; answer: Answer } | { step: 'problem'; text: string };

const CLOSEST = 14;

export function Identifier({ photo: first, bingo, onPick, onClose }: Props) {
  const { insets, gutter } = useLayout();
  const { width, height } = useWindowDimensions();
  const [photo, setPhoto] = useState(first);
  const [shape, setShape] = useState<{ w: number; h: number }>();
  const [state, setState] = useState<State>({ step: 'fit' });
  const mine = sightings.use();
  const [won, setWon] = useState<{ species: string; photo: string; id: string }>();
  const tried = useRef(''); // so one photo wins a square only once
  const shot = useTileShot((id, species) => photo && setWon({ species, photo, id }));
  const day = parkDay();
  const open = (species?: string) => Boolean(bingo && species && boardFor(day).includes(species) && !wonOn(mine, day).has(species));
  const round = useRef(0);
  const again = useRef<ReturnType<typeof setTimeout>>(undefined);
  const side = Math.round(Math.min(width - gutter * 2, 520, height * 0.5));

  // The photo starts so that its short side just fills the square.
  const w = shape ? side * Math.max(1, shape.w / shape.h) : side;
  const h = shape ? side * Math.max(1, shape.h / shape.w) : side;
  const zoom = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const before = useSharedValue(1);

  useEffect(
    () => () => {
      round.current = -1;
      clearTimeout(again.current);
    },
    [],
  );

  async function look() {
    if (!photo) return;
    const mine = ++round.current;
    const current = () => round.current === mine;
    try {
      if (!isIdentifierReady()) {
        setState({ step: 'loading' });
        await startIdentifier((loading) => current() && setState({ step: 'loading', loading }));
        if (!current()) return;
      }
      setState((old) => (old.step === 'answer' ? old : { step: 'looking' }));
      const answer = await identify(photo, {
        x: 0.5 - x.get() / (w * zoom.get()),
        y: 0.5 - y.get() / (h * zoom.get()),
        wide: side / (w * zoom.get()),
      });
      if (!current()) return;
      setState({ step: 'answer', answer });
      const sure = answer.kind === 'sure' ? answer.guesses[0].id : undefined;
      if (sure && open(sure) && tried.current !== photo + sure) {
        tried.current = photo + sure;
        shot.fill({ species: sure, photo }, false);
      }
    } catch {
      if (!current()) return;
      setState({
        step: 'problem',
        text: isIdentifierReady() ? 'That didn’t work. Try again, or use a different photo.' : 'It couldn’t start. Check your connection, then try again.',
      });
    }
  }
  // Once there is an answer, moving the photo gives a new one.
  function moved() {
    if (state.step !== 'answer') return;
    clearTimeout(again.current);
    again.current = setTimeout(look, 350);
  }

  function openPhoto(next: string | undefined) {
    if (!next) return;
    round.current++;
    zoom.set(1);
    x.set(0);
    y.set(0);
    if (next !== photo) setShape(undefined);
    setPhoto(next);
    setState({ step: 'fit' });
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
    moved();
  };
  const pan = usePanGesture({
    minDistance: 2,
    averageTouches: true,
    onUpdate: (event) => {
      x.set(limit(x.get() + event.changeX, w, zoom.get()));
      y.set(limit(y.get() + event.changeY, h, zoom.get()));
    },
    onDeactivate: () => {
      scheduleOnRN(moved);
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
      scheduleOnRN(moved);
    },
  });
  const gesture = useSimultaneousGestures(pan, pinch);
  const placed = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: zoom.get() }] }));

  const web = Platform.OS === 'web';
  const choose = async () => openPhoto(await choosePhoto());
  const take = async () => openPhoto(await takePhoto());
  const loading = state.step === 'loading' ? state.loading : undefined;

  return (
    <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, styles.screen, { paddingTop: insets.top + Spacing.md }]}>
      <View style={[styles.bar, { paddingHorizontal: gutter }]}>
        <RoundButton icon="chevron-back" label="Close the identifier" onPress={onClose} />
        <Text accessibilityRole="header" style={styles.title}>
          What animal is it?
        </Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: insets.bottom + 40 }}>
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
              <Text style={styles.emptyText}>Use a photo of any animal or bird, and get a suggestion.</Text>
            </View>
          )}

          {!photo ? (
            <View style={styles.buttons}>
              {web ? null : <SignButton wide icon="camera-outline" label="Take a photo" onPress={take} />}
              <SignButton wide quiet={!web} icon="image-outline" label={web ? 'Take or choose a photo' : 'Choose a photo'} onPress={choose} />
            </View>
          ) : null}

          {photo && state.step === 'fit' ? (
            <>
              <Text style={styles.text}>Move and pinch the photo until the animal fills the square.</Text>
              <View style={styles.buttons}>
                <SignButton wide icon="search" label="What is it?" disabled={!shape} onPress={look} />
              </View>
              {isIdentifierReady() ? null : <Text style={styles.small}>The first time, this gets 87 MB, so use Wi-Fi if you can.</Text>}
            </>
          ) : null}

          {state.step === 'loading' ? (
            <View accessibilityLiveRegion="polite">
              <Text style={styles.head}>{loading && loading.got >= loading.all ? 'Almost ready' : 'Getting the identifier'}</Text>
              <View style={styles.track}>
                <View style={[styles.done, { width: `${loading ? Math.min(100, (100 * loading.got) / loading.all) : 1}%` }]} />
              </View>
              <Text style={styles.small}>
                {loading && loading.all > 1 ? `${Math.round(loading.got / 1e6)} of ${Math.round(loading.all / 1e6)} MB. ` : ''}Keep this open. Next time is quicker.
              </Text>
            </View>
          ) : null}
          {state.step === 'looking' ? <Text style={styles.head}>Looking…</Text> : null}
          {state.step === 'problem' ? (
            <>
              <Text style={styles.text}>{state.text}</Text>
              <View style={styles.buttons}>{photo && shape ? <SignButton wide label="Try again" onPress={look} /> : null}</View>
            </>
          ) : null}
          {photo && state.step === 'answer' ? (
            <Result
              answer={state.answer}
              tile={state.answer.kind === 'sure' && open(state.answer.guesses[0]?.id) ? { busy: shot.busy, onFill: () => shot.fill({ species: state.answer.guesses[0].id!, photo }) } : undefined}
              won={won?.photo === photo && mine.some((item) => item.id === won.id) ? won : undefined}
              onPick={(species) => onPick(species, photo)}
            />
          ) : null}

          {photo ? (
            <View style={styles.buttons}>
              <SignButton wide quiet icon="image-outline" label="Use another photo" onPress={choose} />
            </View>
          ) : null}
          <Text style={[styles.small, styles.private]}>Your photo is looked at on this phone. It isn’t sent anywhere.</Text>
        </View>
      </ScrollView>
      {shot.picker}
    </View>
  );
}

type ResultProps = {
  answer: Answer;
  tile?: { busy: boolean; onFill: () => void };
  won?: { species: string; id: string };
  onPick: (species: Species) => void;
};

function Result({ answer, tile, won, onPick }: ResultProps) {
  const named = answer.kind === 'sure' || answer.kind === 'likely';
  const [best, ...rest] = named ? answer.guesses : [];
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
      {won ? (
        <View style={styles.won}>
          <Text style={styles.wonHead}>Bingo square won</Text>
          <Text style={styles.wonText}>Your photo of the {getSpecies(won.species)?.name.toLowerCase()} is on today’s board, in Sightings and on the map.</Text>
          <View style={styles.pair}>
            <SignButton label="See the board" onPress={() => router.navigate('/bingo')} />
          </View>
        </View>
      ) : null}
      {tile && !won ? (
        <View style={styles.won}>
          <Text style={styles.wonHead}>It’s on today’s bingo board</Text>
          <Text style={styles.wonText}>{tile.busy ? 'Finding where you are…' : 'Show where you saw it, and your photo wins the square.'}</Text>
          {tile.busy ? null : (
            <View style={styles.pair}>
              <SignButton icon="grid" label="Win the square" onPress={tile.onFill} />
            </View>
          )}
        </View>
      ) : null}
      {(named ? [best] : answer.guesses).map((guess, index) => (
        <Suggestion key={guess.key} guess={guess} first={!index && !tile} saved={won?.species === guess.id} onPick={onPick} />
      ))}
      <Text style={styles.guess}>This is a guess. Never use it to decide if an animal is safe.</Text>
      {best ? (
        <>
          <Text accessibilityRole="header" style={styles.also}>
            Could also be mistaken for
          </Text>
          {others.map((guess) => (
            <Suggestion key={guess.key} guess={guess} first={false} tell={getSpecies(guess.id)?.clue ?? known.find((one) => one.name === guess.name)?.tell} onPick={onPick} />
          ))}
          <AlikeList list={more} />
          {others.length || more.length ? null : <Text style={styles.small}>Nothing else in Kruger looks much like it.</Text>}
        </>
      ) : null}
      {answer.kind === 'sure' ? null : <Text style={styles.small}>Zoom in until the animal fills the square, or try a sharper photo.</Text>}
    </View>
  );
}

type SuggestionProps = { guess: Guess; first: boolean; saved?: boolean; tell?: string; onPick: (species: Species) => void };
function Suggestion({ guess, first, saved, tell, onPick }: SuggestionProps) {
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
      {saved ? null : species ? (
        <SignButton wide quiet={!first} icon="checkmark" label="Yes, that’s it" onPress={() => onPick(species)} />
      ) : (
        <Text style={styles.small}>{guess.never ? 'The app never saves rhinos, to keep them safe.' : 'This one isn’t in the app’s animal list, so it can’t be saved as a sighting.'}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: '#1B1518', zIndex: 5 },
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
  pair: { flexDirection: 'row', marginTop: 12 },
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
  one: { marginTop: 12, borderRadius: 20, padding: 12, gap: 12, backgroundColor: 'rgba(255,255,255,0.08)' },
  oneTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photo: { width: 76, height: 76, borderRadius: 14 },
  words: { flex: 1 },
  name: { fontFamily: Fonts.bold, fontSize: 20, lineHeight: 25, letterSpacing: -0.3, color: Colors.text },
  latin: { fontFamily: Fonts.italic, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  chance: { height: 6, marginTop: 7, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.18)' },
  percent: { fontFamily: Fonts.bold, fontSize: 18, color: Colors.text },
});
