// The two halves of the Sightings + Bingo tab, side by side at the top of both.
import { router, usePathname, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';
import { buzz } from '@/lib/buzz';

const HALVES: { href: Href; label: string }[] = [
  { href: '/sightings', label: 'Sightings' },
  { href: '/bingo', label: 'Bingo' },
];

export function SightingsSwitch() {
  const pathname = usePathname();
  return (
    <View accessibilityRole="tablist" style={styles.box}>
      {HALVES.map(({ href, label }) => {
        const on = pathname === href;
        return (
          <Pressable
            key={label}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            aria-selected={on}
            onPress={() => {
              if (on) return;
              buzz();
              router.navigate(href);
            }}
            style={[styles.half, on && styles.on]}>
            <Text style={[styles.label, on && styles.labelOn]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', width: '100%', maxWidth: 420, borderRadius: 18, padding: 4, marginBottom: 18, backgroundColor: Colors.glassStrong, borderWidth: 1, borderColor: Colors.hairline },
  half: { flex: 1, alignItems: 'center', borderRadius: 14, paddingTop: 15, paddingBottom: 12 },
  on: { backgroundColor: Colors.sign },
  label: { fontFamily: Fonts.medium, fontSize: 17, lineHeight: 22, color: Colors.text },
  labelOn: { fontFamily: Fonts.bold, color: Colors.ink },
});
