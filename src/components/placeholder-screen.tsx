// A simple "coming soon" screen, shared by every tab until its real feature is built.
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

type Props = {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  description: string;
  plannedFeatures: string[];
};

export function PlaceholderScreen({ icon, title, description, plannedFeatures }: Props) {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={40} color={Colors.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Planned for this screen</Text>
        {plannedFeatures.map((feature) => (
          <Text key={feature} style={styles.item}>
            • {feature}
          </Text>
        ))}
      </View>

      <Text style={styles.badge}>Coming soon</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  container: {
    padding: Spacing.lg,
    gap: Spacing.md,
    alignItems: 'center',
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  iconCircle: {
    marginTop: Spacing.lg,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 26, fontWeight: '700', color: Colors.primary, textAlign: 'center' },
  description: { fontSize: 16, lineHeight: 23, color: Colors.text, textAlign: 'center' },
  card: {
    alignSelf: 'stretch',
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: Colors.text },
  item: { fontSize: 15, lineHeight: 22, color: Colors.textMuted },
  badge: {
    color: Colors.accent,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
