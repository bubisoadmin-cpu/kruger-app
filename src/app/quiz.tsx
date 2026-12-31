// The daily quiz: three quick questions about a footprint, a photo and a clue. The same on every phone.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SideBySide, SignButton } from '@/components/buttons';
import { Page, Words } from '@/components/page';
import { Track } from '@/components/track';
import { RULES } from '@/constants/rules';
import { getSpecies, SPECIES } from '@/constants/species';
import { Colors, Fonts } from '@/constants/theme';
import { trackOf } from '@/constants/tracks';
import { parkDay } from '@/lib/bingo';
import { buzz } from '@/lib/buzz';
import { quizzes } from '@/lib/rewards';

type Question = { kind: 'track' | 'photo' | 'clue'; ask: string; id: string; options: string[] };
const KNOWN = 'lion leopard cheetah wild-dog spotted-hyena elephant buffalo hippo giraffe zebra warthog chacma-baboon impala honey-badger klipspringer dwarf-mongoose'.split(' ');

function dice(word: string) {
  let seed = [...word].reduce((sum, letter) => Math.imul(sum ^ letter.charCodeAt(0), 16777619) >>> 0, 2166136261);
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function questionsFor(day: string): Question[] {
  const roll = dice(`quiz ${day}`);
  const pick = <T,>(list: T[]) => list[Math.floor(roll() * list.length)];
  const mix = (right: string, from: string[]) => {
    const all = new Set([right]);
    for (let i = 0; i < 200 && all.size < 4; i++) all.add(pick(from));
    return [...all].map((id) => ({ id, at: roll() })).sort((a, b) => a.at - b.at).map((one) => one.id);
  };
  const track = pick(KNOWN);
  // Never two animals with the same footprint next to each other.
  const other = KNOWN.filter((id) => trackOf(id).kind !== trackOf(track).kind);
  const kinds = [...new Map(other.map((id) => [trackOf(id).kind, id])).values()];
  const photo = pick(SPECIES);
  const clue = pick(SPECIES.filter((one) => one.id !== photo.id && !one.name.toLowerCase().split(/[\s-]/).some((word) => word.length > 3 && one.clue.toLowerCase().includes(word))));
  const near = (one: (typeof SPECIES)[number]) => {
    const same = SPECIES.filter((other) => other.kind === one.kind && other.group === one.group).map((other) => other.id);
    return same.length > 4 ? same : SPECIES.filter((other) => other.kind === one.kind).map((other) => other.id);
  };
  return [
    { kind: 'track', ask: 'Who walked here?', id: track, options: mix(track, kinds) },
    { kind: 'photo', ask: 'Who is this?', id: photo.id, options: mix(photo.id, near(photo)) },
    { kind: 'clue', ask: 'Who fits this clue?', id: clue.id, options: mix(clue.id, near(clue)) },
  ];
}

export default function QuizScreen() {
  const [day] = useState(() => parkDay());
  const questions = useMemo(() => questionsFor(day), [day]);
  const before = quizzes.use().find((one) => one.day === day);
  const [at, setAt] = useState(0);
  const [right, setRight] = useState(0);
  const [said, setSaid] = useState<string>();
  const [again, setAgain] = useState(false);
  const question = questions[at];
  const answer = getSpecies(question?.id);

  if ((before && !again && !said && at === 0) || !question || !answer) {
    const score = before ?? { right, of: questions.length };
    return (
      <Page title="Daily quiz">
        <Text style={styles.score}>
          {score.right} of {score.of} right
        </Text>
        <Words>{score.right ? `You earned ${score.right * RULES.points.quiz} points. ` : ''}Three new questions tomorrow.</Words>
        <View style={styles.next}>
          <SideBySide>
            <SignButton quiet label="Look at them again" onPress={() => (setAgain(true), setAt(0), setSaid(undefined), setRight(0))} />
            <SignButton label="Field Guide" onPress={() => router.navigate('/field-guide')} />
          </SideBySide>
        </View>
      </Page>
    );
  }

  function choose(id: string) {
    if (said) return;
    const good = id === question.id;
    buzz(good ? 'done' : undefined);
    setSaid(id);
    const total = right + (good ? 1 : 0);
    if (good) setRight(total);
    if (at === questions.length - 1 && !before) quizzes.set((old) => [{ day, right: total, of: questions.length }, ...old]);
  }

  return (
    <Page title={question.ask} intro={`Question ${at + 1} of ${questions.length}`}>
      <View style={styles.picture}>
        {question.kind === 'track' ? <Track kind={trackOf(question.id).kind} size={190} /> : question.kind === 'photo' ? <Image source={answer.photo} style={StyleSheet.absoluteFill} contentFit="cover" /> : <Text style={styles.clue}>{answer.clue}</Text>}
      </View>
      <View style={styles.options}>
        {question.options.map((id) => {
          const good = said && id === question.id;
          const bad = said === id && id !== question.id;
          return (
            <Pressable key={id} accessibilityRole="button" onPress={() => choose(id)} style={({ pressed }) => [styles.option, good && styles.good, bad && styles.bad, pressed && !said && { opacity: 0.7 }]}>
              <Text style={[styles.optionText, good && { color: Colors.ink }]}>{getSpecies(id)?.name}</Text>
              {good ? <Ionicons name="checkmark" size={22} color={Colors.ink} /> : bad ? <Ionicons name="close" size={22} color={Colors.text} /> : null}
            </Pressable>
          );
        })}
      </View>
      {said ? (
        <View style={styles.next}>
          <Words>{question.kind === 'clue' ? `That’s the ${answer.name.toLowerCase()}.` : answer.clue}</Words>
          <View style={{ height: 14 }} />
          <SideBySide>
            <SignButton quiet label="Read more" onPress={() => router.push({ pathname: '/species', params: { id: question.id } })} />
            <SignButton label={at < questions.length - 1 ? 'Next' : 'Done'} onPress={() => (setAt(at + 1), setSaid(undefined), at === questions.length - 1 && setAgain(false))} />
          </SideBySide>
        </View>
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  picture: { height: 230, marginTop: 18, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.panel },
  clue: { paddingHorizontal: 24, textAlign: 'center', fontFamily: Fonts.bold, fontSize: 21, lineHeight: 30, color: Colors.text },
  options: { gap: 10, marginTop: 16 },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 54, borderRadius: 16, paddingHorizontal: 18, backgroundColor: Colors.panel },
  good: { backgroundColor: Colors.leaf },
  bad: { backgroundColor: '#7A3A36' },
  optionText: { flex: 1, fontFamily: Fonts.medium, fontSize: 17, lineHeight: 23, paddingTop: 2, color: Colors.text },
  next: { marginTop: 18 },
  score: { marginTop: 14, fontFamily: Fonts.bold, fontSize: 24, lineHeight: 32, color: Colors.sign },
});
