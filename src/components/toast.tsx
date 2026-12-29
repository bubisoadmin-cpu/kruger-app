// A short line at the top of the screen that says what just happened, with a way to undo it.
import { useEffect, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Fonts } from '@/constants/theme';

type Toast = { id: number; text: string; undo?: () => void; action?: { label: string; run: () => void }; otherwise?: () => void };

let current: Toast | undefined;
let count = 0;
const listeners = new Set<() => void>();
const set = (next?: Toast) => {
  current = next;
  listeners.forEach((listener) => listener());
};

// `otherwise` runs when the message goes away without Undo being pressed.
export function toast(text: string, more: Pick<Toast, 'undo' | 'action' | 'otherwise'> = {}) {
  current?.otherwise?.();
  set({ id: ++count, text, ...more });
}

export function ToastLine() {
  const insets = useSafeAreaInsets();
  const shown = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => undefined,
  );
  const button = shown?.action ?? (shown?.undo && { label: 'Undo', run: shown.undo });
  const lasts = button ? 6500 : 2600;
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(
      () => {
        if (current !== shown) return;
        shown.otherwise?.();
        set();
      },
      lasts,
    );
    return () => clearTimeout(timer);
  }, [shown, lasts]);
  if (!shown) return null;
  return (
    <View style={[styles.place, { top: insets.top + 66 }]}>
      <Animated.View key={shown.id} entering={FadeInUp.duration(180)} exiting={FadeOutUp.duration(140)} accessibilityLiveRegion="polite" style={styles.line}>
        <Text style={styles.text}>{shown.text}</Text>
        {button ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => {
              // With another button than Undo, what just happened stays.
              if (shown.action) shown.otherwise?.();
              set();
              button.run();
            }}>
            <Text style={styles.undo}>{button.label}</Text>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 16, right: 16, alignItems: 'center', pointerEvents: 'box-none' },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 22,
    maxWidth: 520,
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingTop: 15,
    paddingBottom: 12,
    backgroundColor: Colors.paper,
    boxShadow: '0 12px 34px rgba(0,0,0,0.45)',
  },
  text: { flexShrink: 1, fontFamily: Fonts.medium, fontSize: 16, lineHeight: 21, color: Colors.ink },
  undo: { fontFamily: Fonts.bold, fontSize: 16, lineHeight: 21, color: '#7A4E00' },
});
