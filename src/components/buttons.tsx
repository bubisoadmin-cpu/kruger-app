// The two buttons in the app: a yellow one for the main action on a screen,
// and a small round glass one for going home or back.
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Glass } from '@/components/glass';
import { Colors, Fonts, Spacing } from '@/constants/theme';

type SignProps = {
  label: string;
  onPress: () => void;
  icon?: ComponentProps<typeof Ionicons>['name'];
  quiet?: boolean; // a see-through version, for the second choice on a screen
  disabled?: boolean;
  wide?: boolean;
};

export function SignButton({ label, onPress, icon, quiet, disabled, wide }: SignProps) {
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
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}>
      {icon ? <Ionicons name={icon} size={20} color={quiet ? Colors.text : Colors.ink} style={styles.signIcon} /> : null}
      <Text style={[styles.signText, quiet && styles.quietText]}>{label}</Text>
    </Pressable>
  );
}

// A small choice that can be on or off.
export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && styles.pressed]}>
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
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
      <Glass radius={22} style={styles.round}>
        <Ionicons name={icon} size={20} color={Colors.text} />
      </Glass>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sign: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.sign,
    borderRadius: 14,
    paddingHorizontal: Spacing.lg,
    paddingTop: 16,
    paddingBottom: 13,
    boxShadow: '0 10px 30px rgba(10,4,16,0.35)',
  },
  signText: { fontFamily: Fonts.bold, fontSize: 18, color: Colors.ink },
  signIcon: { marginTop: -4 },
  signWide: { alignSelf: 'stretch' },
  quiet: { backgroundColor: 'rgba(40,33,38,0.82)',255,255,0.14)', boxShadow: 'none' },
  quietText: { color: Colors.text },
  disabled: { opacity: 0.4 },
  chip: {
    height: 38,
    justifyContent: 'center',
    borderRadius: 12,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(20,16,18,0.6)',
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  chipOn: { backgroundColor: Colors.sign, borderColor: Colors.sign },
  chipText: { fontFamily: Fonts.medium, fontSize: 15, lineHeight: 20, paddingTop: 2, color: Colors.text },
  chipTextOn: { color: Colors.ink },
  pressed: { transform: [{ scale: 0.97 }] },
  round: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
