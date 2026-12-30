// A short message or question in the middle of the screen. The phone's own pop-ups don't
// exist on the web, so this one works everywhere.
import { useSyncExternalStore } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { SideBySide, SignButton } from '@/components/buttons';
import { Colors, Fonts, Spacing } from '@/constants/theme';

type Message = { title: string; text?: string; yes?: string; onYes?: () => void };

let current: Message | undefined;
const listeners = new Set<() => void>();
const show = (message?: Message) => {
  current = message;
  listeners.forEach((listener) => listener());
};

export const tell = (title: string, text?: string) => show({ title, text });
export const ask = (title: string, text: string, yes: string, onYes: () => void) =>
  show({ title, text, yes, onYes });

export function MessageBox() {
  const message = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => undefined,
  );
  if (!message) return null;
  return (
    <Modal transparent animationType="fade" onRequestClose={() => show()}>
      <Pressable accessibilityLabel="Close" style={styles.behind} onPress={() => show()}>
        <Pressable style={styles.box}>
          <Text accessibilityRole="header" style={styles.title}>
            {message.title}
          </Text>
          {message.text ? <Text style={styles.text}>{message.text}</Text> : null}
          <View style={styles.buttons}><SideBySide>
            {message.yes ? <SignButton quiet label="Cancel" onPress={() => show()} /> : null}
            <SignButton
              label={message.yes ?? 'OK'}
              onPress={() => {
                show();
                message.onYes?.();
              }}
            />
          </SideBySide></View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  behind: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg, backgroundColor: 'rgba(8,6,7,0.7)' },
  box: { width: '100%', maxWidth: 420, borderRadius: 24, padding: Spacing.lg, backgroundColor: Colors.sheet },
  title: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 27, color: Colors.text },
  text: { marginTop: Spacing.sm, fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: Spacing.lg },
});
