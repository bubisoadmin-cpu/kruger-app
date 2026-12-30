// Every button in the app. They share a few sizes, all big enough for a thumb in a moving car:
// a tall yellow one for the main action, a round one with an icon, small choices, and a row of tools.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Children, createContext, use, type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Glass } from '@/components/glass';
import { Colors, Fonts } from '@/constants/theme';

// True inside SideBySide, where a button fills its whole column.
const Filled = createContext(false);

type SignProps = {
  label: string;
  onPress: () => void;
  icon?: ComponentProps<typeof Ionicons>['name'];
  quiet?: boolean; // a see-through version, for the second choice on a screen
  disabled?: boolean;
  wide?: boolean;
};

export function SignButton({ label, onPress, icon, quiet, disabled, wide }: SignProps) {
  const filled = use(Filled);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.sign,
        quiet && styles.quiet,
        wide && styles.signWide,
        filled && styles.filled,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}>
      {icon ? <Ionicons name={icon} size={21} color={quiet ? Colors.text : Colors.ink} style={styles.signIcon} /> : null}
      <Text maxFontSizeMultiplier={1.3} style={[styles.signText, quiet && styles.quietText]}>{label}</Text>
    </Pressable>
  );
}

// A small choice that can be on or off.
export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  const filled = use(Filled);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.chip, filled && styles.filledChip, on && styles.chipOn, pressed && styles.pressed]}>
      <Text maxFontSizeMultiplier={1.3} style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

// A small button for things you do less often, like changing or deleting. Still easy to hit.
type SmallProps = { label: string; icon?: ComponentProps<typeof Ionicons>['name']; spoken?: string; onDark?: boolean; onPress: () => void };
export function SmallButton({ label, icon, spoken, onDark = true, onPress }: SmallProps) {
  const filled = use(Filled);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={spoken ?? label} hitSlop={4} onPress={onPress} style={({ pressed }) => [styles.little, filled && styles.filledChip, !onDark && styles.littleLight, pressed && styles.pressed]}>
      {icon ? <Ionicons name={icon} size={18} color={onDark ? Colors.sign : Colors.ink} /> : null}
      {label ? (
        <Text maxFontSizeMultiplier={1.3} style={[styles.littleText, !onDark && { color: Colors.ink }]}>
          {label}
        </Text>
      ) : null}
    </Pressable>
  );
}

type RoundProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
};

export function RoundButton({ icon, label, onPress }: RoundProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}>
      <Glass radius={24} style={styles.round}>
        <Ionicons name={icon} size={22} color={Colors.text} />
      </Glass>
    </Pressable>
  );
}

// A row of tools under a picture: an icon with its name, all the same width.
export function Tools({ children }: { children: ReactNode }) {
  return <View style={styles.tools}>{children}</View>;
}

type ToolProps = { icon: ComponentProps<typeof Ionicons>['name']; label: string; on?: boolean; disabled?: boolean; onPress: () => void };
export function Tool({ icon, label, on, disabled, onPress }: ToolProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.tool, on && styles.toolOn, disabled && styles.disabled, pressed && styles.pressed]}>
      <Ionicons name={icon} size={22} color={on ? Colors.ink : Colors.text} />
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.15} style={[styles.toolText, on && styles.chipTextOn]}>
        {label}
      </Text>
    </Pressable>
  );
}

// Buttons or choices next to each other, all exactly the same size. More than `across` go on
// the next line, still in the same columns.
export function SideBySide({ children, across, gap = 10 }: { children: ReactNode; across?: number; gap?: number }) {
  const all = Children.toArray(children);
  const columns = across ?? all.length;
  const rows = Array.from({ length: Math.ceil(all.length / columns) }, (_, i) => all.slice(i * columns, (i + 1) * columns));
  return (
    <View style={[styles.rows, { gap }]}>
      {rows.map((row, i) => (
        <View key={i} style={[styles.side, { gap }]}>
          {row.map((child, k) => (
            <View key={k} style={styles.cell}>
              <Filled value>{child}</Filled>
            </View>
          ))}
          {Array.from({ length: columns - row.length }, (_, k) => (
            <View key={`empty ${k}`} style={styles.cell} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { width: '100%', maxWidth: 560 },
  side: { flexDirection: 'row', alignItems: 'stretch' },
  cell: { flex: 1, minWidth: 0 },
  filled: { flexGrow: 1, alignSelf: 'stretch', paddingHorizontal: 10 },
  filledChip: { flexGrow: 1, alignSelf: 'stretch', paddingHorizontal: 4 },
  sign: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.sign,
    minHeight: 54,
    borderRadius: 18,
    paddingHorizontal: 22,
    paddingVertical: 10,
    boxShadow: '0 10px 30px rgba(24,8,12,0.35)',
  },
  signText: { flexShrink: 1, textAlign: 'center', fontFamily: Fonts.bold, fontSize: 18, lineHeight: 23, paddingTop: 3, color: Colors.ink },
  signIcon: { marginLeft: -4 },
  signWide: { alignSelf: 'stretch' },
  quiet: { backgroundColor: 'rgba(92,64,68,0.88)', boxShadow: 'none' },
  quietText: { color: Colors.text },
  disabled: { opacity: 0.4 },
  chip: {
    minHeight: 46,
    justifyContent: 'center',
    borderRadius: 23,
    paddingHorizontal: 18,
    backgroundColor: 'rgba(44,26,31,0.6)',
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  chipOn: { backgroundColor: Colors.sign, borderColor: Colors.sign },
  chipText: { textAlign: 'center', fontFamily: Fonts.medium, fontSize: 16, lineHeight: 21, paddingTop: 3, color: Colors.text },
  chipTextOn: { color: Colors.ink },
  little: { minHeight: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 14, paddingHorizontal: 14, backgroundColor: 'rgba(255,255,255,0.1)' },
  littleLight: { backgroundColor: 'rgba(28,18,22,0.08)' },
  littleText: { flexShrink: 1, textAlign: 'center', fontFamily: Fonts.medium, fontSize: 16, lineHeight: 21, paddingTop: 2, color: Colors.sign },
  pressed: { transform: [{ scale: 0.97 }] },
  round: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  tools: { flexDirection: 'row', gap: 7, width: '100%', maxWidth: 560, alignSelf: 'center' },
  tool: { flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 18, paddingHorizontal: 2, backgroundColor: 'rgba(84,58,62,0.9)' },
  toolOn: { backgroundColor: Colors.sign },
  toolText: { fontFamily: Fonts.medium, fontSize: 13.5, lineHeight: 18, color: Colors.text },
});
