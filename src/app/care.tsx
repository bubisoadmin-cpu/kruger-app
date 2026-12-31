// Points for looking after the park. You say so yourself, and we take your word for it.
import { StyleSheet, View } from 'react-native';

import { Line, Page, Words } from '@/components/page';
import { toast } from '@/components/toast';
import { RULES } from '@/constants/rules';
import { DEEDS, deeds, didToday } from '@/lib/rewards';

export default function CareScreen() {
  const list = deeds.use();
  return (
    <Page title="Good for the park" intro={`These count for ${RULES.points.care} points each, more than any lion. Tap what you did today. We take your word for it.`}>
      <View style={styles.list}>
        {DEEDS.map((deed) => {
          const done = didToday(list, deed.id);
          return (
            <Line
              key={deed.id}
              icon={deed.icon}
              title={deed.title}
              text={deed.text}
              done={done}
              open
              onPress={() => {
                if (done) return;
                const one = { id: deed.id, at: Date.now() };
                deeds.set((old) => [one, ...old]);
                toast(`Thank you. You earned ${RULES.points.care} points`, { undo: () => deeds.set((old) => old.filter((other) => other !== one)) });
              }}
            />
          );
        })}
      </View>
      <Words>You’ve done {list.length} good {list.length === 1 ? 'thing' : 'things'} for the park so far. Never get out of your car outside a camp or picnic site to do one.</Words>
    </Page>
  );
}

const styles = StyleSheet.create({ list: { marginTop: 12, marginBottom: 18 } });
