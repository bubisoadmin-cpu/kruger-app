// Badges: gold when you have one, quiet with a bar when you're on your way.
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { Bar, type IconName } from '@/components/page';
import { Colors, Fonts } from '@/constants/theme';
import type { Badge } from '@/lib/rewards';

export function Badges({ list, most }: { list: Badge[]; most?: number }) {
  const sorted = [...list].sort((a, b) => b.have / b.of - a.have / a.of).slice(0, most);
  return (
    <View style={styles.grid}>
      {sorted.map((badge) => {
        const got = badge.have >= badge.of;
        return (
          <View key={badge.id} accessible accessibilityLabel={`${badge.name}. ${badge.text}. ${got ? 'You have it' : `${badge.have} of ${badge.of}`}`} style={styles.badge}>
            <View style={[styles.coin, got && styles.got]}>
              <Ionicons name={badge.icon as IconName} size={26} color={got ? Colors.ink : Colors.textSoft} />
            </View>
            <View style={styles.words}>
              <Text style={styles.name}>{badge.name}</Text>
              <Text style={styles.text}>{badge.text}</Text>
              {got ? null : (
                <View style={styles.bar}>
                  <View style={{ flex: 1 }}>
                    <Bar part={badge.have / badge.of} />
                  </View>
                  <Text style={styles.count}>
                    {badge.have} of {badge.of}
                  </Text>
                </View>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 4 },
  badge: { flexDirection: 'row', gap: 14, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  coin: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.panel },
  got: { backgroundColor: Colors.sign },
  words: { flex: 1 },
  name: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, color: Colors.text },
  text: { fontFamily: Fonts.body, fontSize: 15, lineHeight: 20, color: Colors.textSoft },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 7 },
  count: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 18, color: Colors.textSoft },
});
