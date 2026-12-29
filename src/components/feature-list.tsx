// One pane of glass listing what a screen will do. Two columns on computers.
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Glass } from '@/components/glass';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';

export type Feature = {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  text: string;
};

export function FeatureList({ heading, features }: { heading: string; features: Feature[] }) {
  const { wide } = useLayout();
  return (
    <Glass style={[styles.pane, wide && styles.paneWide]}>
      <Text accessibilityRole="header" style={styles.heading}>
        {heading}
      </Text>
      <View style={wide ? styles.grid : null}>
        {features.map((feature, index) => (
          <View
            key={feature.title}
            style={[styles.row, wide ? styles.cell : index > 0 && styles.line]}>
            <Ionicons name={feature.icon} size={24} color={Colors.sign} style={styles.icon} />
            <View style={styles.words}>
              <Text style={styles.title}>{feature.title}</Text>
              <Text style={styles.text}>{feature.text}</Text>
            </View>
          </View>
        ))}
      </View>
    </Glass>
  );
}

const styles = StyleSheet.create({
  pane: { padding: Spacing.lg, paddingBottom: Spacing.md },
  paneWide: { padding: 40 },
  heading: { fontFamily: Fonts.bold, fontSize: 24, letterSpacing: -0.4, color: Colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 48, marginTop: Spacing.sm },
  cell: { width: '46%', flexGrow: 1 },
  row: { flexDirection: 'row', gap: Spacing.md, paddingVertical: Spacing.md },
  line: { borderTopWidth: 1, borderTopColor: Colors.hairline },
  icon: { marginTop: 1 },
  words: { flex: 1, gap: 2 },
  title: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 25, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: Colors.textSoft },
});
