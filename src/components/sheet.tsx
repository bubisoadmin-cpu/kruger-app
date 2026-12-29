// A panel that comes up from the bottom of the screen, for a small choice or a short form.
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RoundButton } from '@/components/buttons';
import { Colors, Fonts, Spacing } from '@/constants/theme';

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
        <Pressable accessibilityLabel="Close" style={styles.behind} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.bar}>
            <Text accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
            <RoundButton icon="close" label="Close" onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: Spacing.lg, paddingTop: 4, paddingBottom: insets.bottom + Spacing.lg }}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: 'rgba(8,6,7,0.62)' },
  behind: { ...StyleSheet.absoluteFill },
  sheet: { width: '100%', maxWidth: 560, maxHeight: '90%', borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: Colors.sheet },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: Spacing.lg, paddingBottom: 12 },
  title: { flex: 1, fontFamily: Fonts.display, fontSize: 26, lineHeight: 32, letterSpacing: -0.7, color: Colors.text },
});
