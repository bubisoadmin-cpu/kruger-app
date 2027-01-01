// The daily crossword. Without a day it lists them; with a day you fill it in.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { RoundButton, SignButton, Tool, Tools } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { Gone } from '@/components/gone';
import { ask } from '@/components/message';
import { Sheet } from '@/components/sheet';
import { TopBar, useTop } from '@/components/top-bar';
import { getSpecies } from '@/constants/species';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { buzz } from '@/lib/buzz';
import { crosswordDays, crosswordLevel, crosswords, isEvening, isThe, LEVELS, lockedOf, saveCrossword, solution, squaresOf, startCrossword, type Crossword, type Entry, type Level } from '@/lib/crossword';
import { gateTimes } from '@/lib/gates';
import { sightings } from '@/lib/sightings';
import { dayKey, weekdayText } from '@/lib/trips';

export default function CrosswordScreen() {
  const { day, level } = useLocalSearchParams<{ day?: string; level?: Level }>();
  return day ? <Puzzle day={day} level={level === 'walk' ? 'walk' : 'night'} /> : <Days />;
}

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/activities'));
const kindsText = (count: number) => `${count} ${count === 1 ? 'kind of animal' : 'kinds of animals'}`;

function Days() {
  const { insets, gutter } = useLayout();
  const top = useTop();
  const days = crosswordDays(sightings.use());
  const made = crosswords.use();
  const [now] = useState(() => Date.now());
  const today = dayKey(now);
  const gate = gateTimes('camp', now);
  const early = !isEvening(now);
  const current = days.find((one) => one.day === today);
  const old = days.filter((one) => one.day !== today);
  const level = crosswordLevel.use();
  const filled = (day: string) => {
    const one = made.find((other) => isThe(other, day, level));
    if (!one) return undefined;
    return one.done ? 'Finished' : `${Math.round((Object.keys(one.letters).length / Object.keys(solution(one)).length) * 100)}% filled in`;
  };
  const open = (day: string, kinds: string[]) => {
    if (!made.some((one) => isThe(one, day, level))) startCrossword(day, kinds, level);
    router.push({ pathname: '/crossword', params: { day, level } });
  };
  const mine = made.find((one) => isThe(one, today, level));
  const newer = current && mine ? current.kinds.filter((id) => !mine.from.includes(id)).length : 0;

  return (
    <View style={styles.screen}>
      <Dusk />
      <TopBar title="Daily crossword" most={680} shade="#33242A" home="/activities" />
      <ScrollView contentContainerStyle={[styles.list, { paddingTop: top, paddingBottom: insets.bottom + 40, paddingHorizontal: gutter }]}>
        <Text style={styles.text}>Every evening you get a new crossword, made from the animals you saw that day.</Text>
        <View style={styles.levels}>
          {LEVELS.map((one) => {
            const on = one.level === level;
            return (
              <Pressable key={one.level} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => crosswordLevel.set(one.level)} style={({ pressed }) => [styles.level, on && styles.levelOn, pressed && { opacity: 0.8 }]}>
                <Ionicons name={one.level === 'walk' ? 'walk-outline' : 'moon-outline'} size={26} color={on ? Colors.ink : Colors.sign} />
                <Text style={[styles.name, on && styles.dark]}>{one.name}</Text>
                <Text style={[styles.text, styles.middle, on && styles.dark]}>{one.text}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.today}>
          <Text style={styles.heading}>Today</Text>
          {current ? (
            <>
              <Faces kinds={current.kinds} />
              <Text style={styles.text}>
                {mine
                  ? filled(today)
                  : early
                    ? `You’ve seen ${kindsText(current.kinds.length)} so far. The crossword is ready at ${gate.close}, when the gates close.`
                    : `Made from the ${kindsText(current.kinds.length)} you saw today.`}
              </Text>
              <SignButton wide icon="grid-outline" label={mine ? (mine.done ? 'Look at it again' : 'Carry on') : early ? 'Make it now' : 'Start today’s crossword'} onPress={() => open(today, current.kinds)} />
              {newer ? (
                <SignButton
                  wide
                  quiet
                  label={`Make a new one with ${newer} more`}
                  onPress={() =>
                    ask('Make a new crossword for today?', 'You’ll lose the letters you filled in.', 'Make a new one', () => {
                      startCrossword(today, current.kinds, level);
                      router.push({ pathname: '/crossword', params: { day: today, level } });
                    })
                  }
                />
              ) : null}
            </>
          ) : (
            <>
              <Text style={styles.text}>Nothing seen yet today. Add one sighting, and there’s a crossword for you this evening.</Text>
              <SignButton wide icon="eye-outline" label="Go to sightings" onPress={() => router.navigate('/sightings')} />
            </>
          )}
        </View>

        <Pressable accessibilityRole="link" onPress={() => router.push('/crossword-book')} style={({ pressed }) => [styles.day, { marginTop: Spacing.lg }, pressed && { opacity: 0.7 }]}>
          <Ionicons name="book-outline" size={28} color={Colors.sign} />
          <View style={styles.words}>
            <Text style={styles.name}>A book of ten crosswords</Text>
            <Text style={styles.text}>To print, or have printed</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={Colors.sign} />
        </Pressable>

        {old.length ? (
          <Text accessibilityRole="header" style={[styles.heading, { marginTop: Spacing.xl }]}>
            Earlier days
          </Text>
        ) : null}
        {old.slice(0, 30).map(({ day, kinds }) => (
          <Pressable key={day} accessibilityRole="button" accessibilityLabel={`Crossword of ${weekdayText(day)}`} onPress={() => open(day, kinds)} style={({ pressed }) => [styles.day, pressed && { opacity: 0.7 }]}>
            <Image source={getSpecies(kinds[0])?.photo} style={styles.face} contentFit="cover" />
            <View style={styles.words}>
              <Text style={styles.name}>{weekdayText(day)}</Text>
              <Text style={styles.text}>{filled(day) ?? kindsText(kinds.length)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color={Colors.sign} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function Faces({ kinds }: { kinds: string[] }) {
  return (
    <View style={styles.faces}>
      {kinds.slice(0, kinds.length > 5 ? 4 : 5).map((id) => (
        <Image key={id} source={getSpecies(id)?.photo} style={styles.face} contentFit="cover" />
      ))}
      {kinds.length > 5 ? <Text style={styles.text}>+{kinds.length - 4}</Text> : null}
    </View>
  );
}

// Is the answer the animal’s own name? Then naming the animal would give it away.
const namesIt = (entry: Entry) => getSpecies(entry.about ?? '')?.name.toUpperCase().replace(/[^A-Z]/g, '').includes(entry.answer);

// The clue, and which animal it is about. When that animal is a word in the puzzle itself, it says
// where to find it, so nothing is given away.
function clueOf(word: Crossword, entry: Entry) {
  if (word.level !== 'night' || !entry.about || namesIt(entry)) return entry.clue;
  const animal = word.entries.find((one) => one.about === entry.about && namesIt(one));
  return `${entry.clue} (${animal ? `see ${animal.number} ${animal.down ? 'down' : 'across'}` : getSpecies(entry.about)?.name.toLowerCase()})`;
}

const KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

function Puzzle({ day, level }: { day: string; level: Level }) {
  const word = crosswords.use().find((one) => isThe(one, day, level));
  if (!word) return <Gone text="This crossword isn’t on this device." label="See your crosswords" to="/crossword" />;
  return <Grid word={word} key={word.from.length} />;
}

function Grid({ word }: { word: Crossword }) {
  const save = (part: Partial<Crossword>) => saveCrossword(word.day, word.level ?? 'night', part);
  const locked = useMemo(() => lockedOf(word), [word]);
  const { width, height, insets, gutter } = useLayout();
  const answers = useMemo(() => solution(word), [word]);
  const total = Object.keys(answers).length;
  const [at, setAt] = useState({ entry: 0, step: 0 });
  const [wrong, setWrong] = useState<number[]>([]);
  const [message, setMessage] = useState<string>();
  const [clues, setClues] = useState(false);
  const entry = word.entries[at.entry];
  const squares = useMemo(() => squaresOf(word, entry), [word, entry]);
  const square = squares[at.step];
  const beside = width > height * 1.1 && width > 700;

  // Room for the clue, the tools and the keys under the grid.
  const room = height - insets.top - insets.bottom - (beside ? 90 : 68 + 78 + 118 + 176);
  const size = Math.floor(Math.min(beside ? 52 : 46, ((beside ? width * 0.5 : width) - gutter * 2) / word.width, room / word.height));

  const pick = (next: number) => {
    const here = word.entries.flatMap((one, index) => {
      const step = squaresOf(word, one).indexOf(next);
      return step < 0 ? [] : [{ entry: index, step }];
    });
    if (!here.length) return;
    // Tapping the same square again turns from across to down.
    const same = here.findIndex((one) => one.entry === at.entry);
    setAt(next === square && here.length > 1 ? here[(same + 1) % here.length] : same >= 0 ? here[same] : here[0]);
    setMessage(undefined);
  };
  const turn = (by: number) => {
    const next = (at.entry + by + word.entries.length) % word.entries.length;
    const open = squaresOf(word, word.entries[next]).findIndex((one) => !word.letters[one]);
    setAt({ entry: next, step: Math.max(0, open) });
    setMessage(undefined);
  };

  const put = (letters: Record<number, string>, helped = word.helped) => {
    const full = Object.keys(letters).length === total;
    const right = full && Object.keys(answers).every((one) => letters[Number(one)] === answers[Number(one)]);
    save({ letters, helped, done: right });
    if (right) {
      buzz('done');
      setWrong([]);
    } else if (full) setMessage('All filled in, but not all right yet. Press Check.');
    return right;
  };
  const type = (letter: string) => {
    if (word.done) return;
    setMessage(undefined);
    if (letter !== 'back' && locked.has(square)) {
      // This letter is right already: on to the next open square.
      const next = squares.findIndex((one, i) => i > at.step && !locked.has(one));
      if (next < 0) return;
      return typeAt(next, letter);
    }
    setWrong(wrong.filter((one) => one !== square));
    if (letter === 'back') {
      const letters = { ...word.letters };
      if (letters[square] && !locked.has(square)) delete letters[square];
      else {
        let step = at.step - 1;
        while (step >= 0 && locked.has(squares[step])) step--;
        if (step < 0) return;
        delete letters[squares[step]];
        setAt({ ...at, step });
      }
      save({ letters });
      return;
    }
    typeAt(at.step, letter);
  };
  const typeAt = (step: number, letter: string) => {
    const letters = { ...word.letters, [squares[step]]: letter };
    if (put(letters)) return;
    if (squares.every((one) => letters[one] === answers[one])) return found(letters);
    // On to the next empty square of this word.
    const next = squares.findIndex((one, i) => i > step && !letters[one]);
    setAt({ ...at, step: next >= 0 ? next : Math.min(step + 1, squares.length - 1) });
  };
  // A word is right: it turns green, and you go on to the next one that isn’t.
  const found = (letters: Record<number, string>) => {
    buzz();
    const count = word.entries.length;
    for (let i = 1; i < count; i++) {
      const next = (at.entry + i) % count;
      const step = squaresOf(word, word.entries[next]).findIndex((one) => letters[one] !== answers[one]);
      if (step >= 0) return setAt({ entry: next, step });
    }
  };
  const check = () => {
    const bad = Object.keys(word.letters).map(Number).filter((one) => word.letters[one] !== answers[one]);
    setWrong(bad);
    setMessage(bad.length ? `${bad.length} ${bad.length === 1 ? 'letter isn’t' : 'letters aren’t'} right. ${bad.length === 1 ? 'It is' : 'They are'} red now.` : Object.keys(word.letters).length ? 'All good so far.' : 'Fill in a few letters first.');
  };
  const help = () => {
    const open = word.letters[square] === answers[square] ? squares.find((one) => word.letters[one] !== answers[one]) : square;
    if (open === undefined) return setMessage('This word is already right.');
    setWrong(wrong.filter((one) => one !== open));
    setAt({ ...at, step: squares.indexOf(open) });
    const letters = { ...word.letters, [open]: answers[open] };
    if (!put(letters, [...word.helped, open]) && squares.every((one) => letters[one] === answers[one])) found(letters);
  };
  // Every press tells a little more: another clue, then the animal it belongs to, then a letter.
  const asked = word.hints?.[at.entry] ?? 0;
  const told = [entry.more, entry.about && !namesIt(entry) ? `It has to do with the ${getSpecies(entry.about)?.name.toLowerCase()}.` : undefined].filter((one) => one !== undefined);
  const hint = () => {
    setMessage(undefined);
    if (asked >= told.length) return help();
    save({ hints: { ...word.hints, [at.entry]: asked + 1 } });
  };

  // On a computer you can simply type.
  const typing = useRef(type);
  const turning = useRef(turn);
  useEffect(() => {
    typing.current = type;
    turning.current = turn;
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^[a-z]$/i.test(event.key)) typing.current(event.key.toUpperCase());
      else if (event.key === 'Backspace') typing.current('back');
      else if (event.key === 'Tab') {
        event.preventDefault();
        turning.current(event.shiftKey ? -1 : 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const starts = useMemo(() => new Map(word.entries.map((one) => [squaresOf(word, one)[0], one.number])), [word]);
  const direction = entry.down ? 'down' : 'across';
  const animals = word.from.filter((id) => word.entries.some((one) => one.about === id));

  const grid = (
    <View style={[styles.grid, { width: size * word.width + 6 }]}>
      {Array.from({ length: word.height }, (_, y) => (
        <View key={y} style={styles.row}>
          {Array.from({ length: word.width }, (_, x) => {
            const one = y * word.width + x;
            if (!answers[one]) return <View key={x} style={{ width: size, height: size }} />;
            return (
              <Square
                key={x}
                size={size}
                index={one}
                letter={word.letters[one]}
                number={starts.get(one)}
                state={word.done ? 'done' : one === square ? 'here' : squares.includes(one) ? 'word' : 'plain'}
                wrong={wrong.includes(one)}
                locked={locked.has(one)}
                helped={word.helped.includes(one)}
                onPick={pick}
              />
            );
          })}
        </View>
      ))}
    </View>
  );

  const under = word.done ? (
    <View style={styles.finished}>
      <Text style={styles.done}>You solved it!</Text>
      <Text style={[styles.text, styles.middle]}>{word.helped.length ? `With ${word.helped.length} ${word.helped.length === 1 ? 'letter' : 'letters'} of help.` : 'Without any help.'} A new one is ready tomorrow evening.</Text>
      <View style={styles.meet}>
        {animals.slice(0, 4).map((id) => (
          <Pressable key={id} accessibilityRole="link" accessibilityLabel={`About the ${getSpecies(id)?.name.toLowerCase()}`} onPress={() => router.push({ pathname: '/species', params: { id } })}>
            <Image source={getSpecies(id)?.photo} style={styles.meetPhoto} contentFit="cover" />
          </Pressable>
        ))}
      </View>
      <SignButton label="See all crosswords" onPress={goBack} />
    </View>
  ) : (
    <View style={styles.controls}>
      <View style={styles.clue}>
        <RoundButton icon="chevron-back" label="Previous clue" onPress={() => turn(-1)} />
        <View style={styles.words}>
          <Text style={styles.small}>
            {entry.number} {direction}, {entry.answer.length} letters
          </Text>
          <Text style={styles.clueText}>{message ?? clueOf(word, entry)}</Text>
          {!message && asked ? <Text style={styles.more}>{told.slice(0, asked).join(' ')}</Text> : null}
        </View>
        <RoundButton icon="chevron-forward" label="Next clue" onPress={() => turn(1)} />
      </View>
      <Tools>
        <Tool icon="list-outline" label="All clues" onPress={() => setClues(true)} />
        <Tool icon="bulb-outline" label={asked ? 'Next hint' : 'Hint'} onPress={hint} />
        <Tool icon="sparkles-outline" label="A letter" onPress={help} />
        <Tool icon="checkmark-done-outline" label="Check" onPress={check} />
      </Tools>
      <View style={styles.keys}>
        {KEYS.map((line, index) => (
          <View key={line} style={styles.keyRow}>
            {[...line].map((letter) => (
              <Key key={letter} text={letter} label={letter} onPress={() => type(letter)} />
            ))}
            {index === 2 ? <Key icon="backspace-outline" label="Rub out" onPress={() => type('back')} /> : null}
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 10 }]}>
      <Dusk />
      <View style={[styles.top, { paddingHorizontal: gutter, marginBottom: 10 }]}>
        <RoundButton icon="chevron-back" label="Back" onPress={goBack} />
        <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={[styles.date, width < 360 && { fontSize: 18, letterSpacing: -0.4 }]}>
          {weekdayText(word.day)}
        </Text>
      </View>
      <View style={[styles.play, beside && styles.playWide, { paddingBottom: insets.bottom + 6 }]}>
        <View style={[styles.paper, beside && { flexGrow: 0 }]}>{grid}</View>
        <View style={[{ paddingHorizontal: beside ? 0 : gutter - 6 }, beside && { width: Math.min(480, width * 0.4) }]}>{under}</View>
      </View>
      {clues ? (
        <Sheet title="All clues" onClose={() => setClues(false)}>
          {[false, true].map((down) => (
            <View key={String(down)}>
              <Text style={[styles.heading, { marginTop: down ? Spacing.lg : 0 }]}>{down ? 'Down' : 'Across'}</Text>
              {word.entries.map((one, index) => (one.down === down ? <Clue key={index} entry={one} text={clueOf(word, one)} full={squaresOf(word, one).every((each) => locked.has(each))} onPress={() => (setAt({ entry: index, step: 0 }), setMessage(undefined), setClues(false))} /> : null))}
            </View>
          ))}
        </Sheet>
      ) : null}
    </View>
  );
}

function Clue({ entry, text, full, onPress }: { entry: Entry; text: string; full: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.clueRow, pressed && { opacity: 0.7 }]}>
      <Text style={styles.clueNumber}>{entry.number}</Text>
      <Text style={[styles.clueWords, full && { opacity: 0.6 }]}>
        {text} ({entry.answer.length})
      </Text>
      {full ? <Ionicons name="checkmark" size={20} color={Colors.leaf} /> : null}
    </Pressable>
  );
}

type SquareProps = { size: number; index: number; letter?: string; number?: number; state: 'here' | 'word' | 'plain' | 'done'; wrong: boolean; locked: boolean; helped: boolean; onPick: (index: number) => void };
const Square = memo(function Square({ size, index, letter, number, state, wrong, locked, helped, onPick }: SquareProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Square ${index + 1}${letter ? `, ${letter}` : ', empty'}`}
      onPress={() => onPick(index)}
      style={[styles.square, { width: size, height: size }, locked && styles.solved, state === 'word' && (locked ? styles.solvedInWord : styles.inWord), state === 'here' && styles.here, state === 'done' && styles.solved]}>
      {number ? <Text style={[styles.number, { fontSize: Math.max(8, size * 0.26), lineHeight: Math.max(10, size * 0.32) }]}>{number}</Text> : null}
      <Text style={[styles.letter, { fontSize: size * 0.58, lineHeight: size * 0.7 }, wrong && styles.wrong, helped && !wrong && styles.helped, locked && styles.right]}>{letter ?? ''}</Text>
    </Pressable>
  );
});

function Key({ text, icon, label, onPress }: { text?: string; icon?: 'backspace-outline'; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.key, icon && styles.wideKey, pressed && styles.keyDown]}>
      {icon ? <Ionicons name={icon} size={24} color={Colors.text} /> : <Text style={styles.keyText}>{text}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ground },
  list: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: Spacing.md },
  title: { flex: 1, fontFamily: Fonts.display, fontSize: 30, lineHeight: 36, letterSpacing: -0.9, color: Colors.text },
  date: { flex: 1, fontFamily: Fonts.display, fontSize: 22, lineHeight: 28, paddingTop: 4, letterSpacing: -0.5, color: Colors.text },
  heading: { fontFamily: Fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
  middle: { textAlign: 'center' },
  today: { marginTop: Spacing.lg, gap: 14, padding: 20, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.09)' },
  faces: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  face: { width: 52, height: 52, borderRadius: 16 },
  day: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 10, padding: 12, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.07)' },
  words: { flex: 1 },
  name: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, color: Colors.text },
  play: { flex: 1, justifyContent: 'space-between' },
  playWide: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 48 },
  paper: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  grid: { padding: 3 },
  row: { flexDirection: 'row' },
  square: { borderWidth: 0.75, borderColor: '#A5968A', backgroundColor: Colors.paper, alignItems: 'center', justifyContent: 'center' },
  inWord: { backgroundColor: '#FFE6A8' },
  here: { backgroundColor: Colors.sign },
  solved: { backgroundColor: '#E3F0D2' },
  number: { position: 'absolute', left: 2, top: 1, fontFamily: Fonts.medium, color: '#6A5F58' },
  letter: { marginTop: '14%', fontFamily: Fonts.bold, color: Colors.ink },
  wrong: { color: '#C4261D' },
  helped: { color: '#7A6A5E' },
  right: { color: '#1F7A34' },
  solvedInWord: { backgroundColor: '#C6E5AE' },
  levels: { flexDirection: 'row', gap: 12, marginTop: Spacing.md },
  level: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 14, paddingHorizontal: 8, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.09)' },
  levelOn: { backgroundColor: Colors.sign },
  dark: { color: Colors.ink },
  more: { marginTop: 4, textAlign: 'center', fontFamily: Fonts.medium, fontSize: 15, lineHeight: 19, color: Colors.sign },
  controls: { gap: 12 },
  clue: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 118 },
  small: { textAlign: 'center', fontFamily: Fonts.medium, fontSize: 14, lineHeight: 18, color: Colors.sign },
  clueText: { textAlign: 'center', fontFamily: Fonts.bold, fontSize: 17, lineHeight: 21, color: Colors.text },
  keys: { gap: 7 },
  keyRow: { flexDirection: 'row', justifyContent: 'center', gap: 5 },
  key: { flex: 1, maxWidth: 46, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.17)' },
  wideKey: { flex: 1.6, maxWidth: 74 },
  keyDown: { backgroundColor: Colors.sign },
  keyText: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 26, paddingTop: 3, color: Colors.text },
  clueRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  clueNumber: { width: 26, fontFamily: Fonts.bold, fontSize: 17, lineHeight: 22, color: Colors.sign },
  clueWords: { flex: 1, fontFamily: Fonts.body, fontSize: 17, lineHeight: 22, color: Colors.text },
  finished: { alignItems: 'center', gap: Spacing.md, paddingBottom: Spacing.lg },
  done: { fontFamily: Fonts.display, fontSize: 32, lineHeight: 38, letterSpacing: -1, color: Colors.sign },
  meet: { flexDirection: 'row', gap: 10 },
  meetPhoto: { width: 70, height: 70, borderRadius: 18 },
});
