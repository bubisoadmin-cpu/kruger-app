// The pieces the settings pages are made of: a question with choices, and a switch with its name.
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Chip, SideBySide } from '@/components/buttons';
import { Switch } from '@/components/switch';
import { Colors, Fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';

type Option<T> = { id: T; label: string };
type ChoiceProps<T> = { title: string; text?: string; options: readonly Option<T>[]; on: T; across?: number; slide?: boolean; onChange: (id: T) => void };
// `slide`: one long row to push along, for many choices.
export function Choice<T extends string | number | boolean>({ title, text, options, on, across, slide, onChange }: ChoiceProps<T>) {
  const { gutter } = useLayout();
  const chips = options.map((one) => <Chip key={String(one.id)} label={one.label} on={one.id === on} onPress={() => onChange(one.id)} />);
  return (
    <Question title={title} text={text}>
      {slide ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -gutter, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: gutter, gap: 8 }}>
          {chips}
        </ScrollView>
      ) : (
        <SideBySide across={across} gap={8}>
          {chips}
        </SideBySide>
      )}
    </Question>
  );
}

export const Question = ({ title, text, children }: { title: string; text?: string; children: ReactNode }) => (
  <View style={styles.question}>
    <Text style={styles.title}>{title}</Text>
    {text ? <Text style={styles.text}>{text}</Text> : null}
    <View style={styles.answers}>{children}</View>
  </View>
);

export const Toggle = ({ title, text, on, onChange }: { title: string; text?: string; on: boolean; onChange: (on: boolean) => void }) => (
  <View style={styles.toggle}>
    <View style={{ flex: 1 }}>
      <Text style={styles.title}>{title}</Text>
      {text ? <Text style={styles.text}>{text}</Text> : null}
    </View>
    <Switch label={title} on={on} onChange={onChange} />
  </View>
);

const styles = StyleSheet.create({
  question: { paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  title: { fontFamily: Fonts.medium, fontSize: 17, lineHeight: 23, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  answers: { marginTop: 12 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 66, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
});
