// Two to four parts of one screen, side by side, with a yellow line under the one you are in.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';
import { buzz } from '@/lib/buzz';

type Props = { options: { id: string; label: string }[]; on: string; onChange: (id: string) => void };
export function Switcher({ options, on, onChange }: Props) {
  return (
    <View accessibilityRole="tablist" style={styles.box}>
      {options.map(({ id, label }) => (
        <Pressable
          key={id}
          accessibilityRole="tab"
          accessibilityState={{ selected: id === on }}
          aria-selected={id === on}
          onPress={() => {
            if (id === on) return;
            buzz();
            onChange(id);
          }}
          style={[styles.one, id === on && styles.on]}>
          <Text numberOfLines={1} style={[styles.label, id === on && styles.labelOn]}>
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', width: '100%', maxWidth: 480, marginBottom: 20, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  one: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 48, marginBottom: -1, borderBottomWidth: 2.5, borderBottomColor: 'transparent' },
  on: { borderBottomColor: Colors.sign },
  label: { fontFamily: Fonts.medium, fontSize: 16.5, lineHeight: 22, paddingTop: 3, color: Colors.textSoft },
  labelOn: { fontFamily: Fonts.bold, color: Colors.text },
});
