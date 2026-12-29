// The two buttons in the app: a yellow one for the main action on a screen,
// and a small round glass one for going home or back.
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Glass } from '@/components/glass';
import { Colors, Fonts, Spacing } from '@/constants/theme';

export function SignButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.sign, pressed && styles.pressed]}>
      <Text style={styles.signText}>{label}</Text>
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
    backgroundColor: Colors.sign,
    borderRadius: 14,
    paddingHorizontal: Spacing.lg,
    paddingTop: 16,
    paddingBottom: 13,
    boxShadow: '0 10px 30px rgba(10,4,16,0.35)',
  },
  signText: { fontFamily: Fonts.bold, fontSize: 18, color: Colors.ink },
  pressed: { transform: [{ scale: 0.97 }] },
  round: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
