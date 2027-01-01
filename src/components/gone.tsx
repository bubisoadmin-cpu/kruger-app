// When something you open has been deleted: says so, with a way back and a way on.
import { router, type Href } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { SideBySide, SignButton } from '@/components/buttons';
import { Dusk } from '@/components/dusk';
import { TopBar, useTop } from '@/components/top-bar';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';

export function Gone({ text, label, to }: { text: string; label: string; to: Href }) {
  const { gutter } = useLayout();
  const top = useTop();
  return (
    <View style={[styles.screen, { paddingTop: top, paddingHorizontal: gutter }]}>
      <Dusk />
      <TopBar most={9999} shade="#33242A" />
      <Text style={styles.text}>{text}</Text>
      <SideBySide>
        <SignButton label={label} onPress={() => router.replace(to)} />
      </SideBySide>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'flex-start', gap: Spacing.lg, backgroundColor: Colors.ground },
  text: { fontFamily: Fonts.body, fontSize: 19, lineHeight: 26, color: Colors.text },
});
