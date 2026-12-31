// This week's goal: three small things. With all three done you choose what you'd like for it.
import { router, type Href } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { SideBySide, SignButton } from '@/components/buttons';
import { ExampleTag } from '@/components/example-tag';
import { Line, Words, type IconName } from '@/components/page';
import { toast } from '@/components/toast';
import { RULES } from '@/constants/rules';
import { Colors, Fonts } from '@/constants/theme';
import { useMe } from '@/lib/accounts';
import { choices, useRewards } from '@/lib/rewards';

export function Weekly() {
  const me = useMe();
  const { goals, choice, week } = useRewards(me?.id);
  const done = goals.filter((goal) => goal.have >= goal.of).length;
  const pick = (what: 'treat' | 'draw') => {
    choices.set((old) => [{ week, what }, ...old.filter((one) => one.week !== week)]);
    toast(`You earned ${RULES.points.weekly} points`);
  };
  return (
    <View>
      {goals.map((goal) => (
        <Line key={goal.id} icon={goal.icon as IconName} title={goal.title} text={goal.have >= goal.of ? 'Done' : `${goal.have} of ${goal.of}`} done={goal.have >= goal.of} onPress={() => router.push(goal.to as Href)} />
      ))}
      {done === 3 ? (
        <View style={styles.choice}>
          <ExampleTag label="Sample" />
          {choice ? (
            <Text style={styles.title}>{choice.what === 'treat' ? 'You earned a free coffee at a camp shop' : 'You’re in this month’s draw for a night at a lodge'}</Text>
          ) : (
            <>
              <Text style={styles.title}>All three done. What would you like?</Text>
              <SideBySide>
                <SignButton label="A small treat now" onPress={() => pick('treat')} />
                <SignButton quiet label="A chance at more" onPress={() => pick('draw')} />
              </SideBySide>
            </>
          )}
          <Words>This shows how it will work. There’s no real treat or prize yet, so nothing to collect.</Words>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  choice: { gap: 10, marginTop: 16, borderRadius: 18, padding: 18, backgroundColor: Colors.panel },
  title: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 26, color: Colors.text },
});
