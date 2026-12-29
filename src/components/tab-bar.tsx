// The floating glass navigation: at the bottom on phones, along the top on computers.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, usePathname, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MeButton } from '@/components/avatar';
import { Glass } from '@/components/glass';
import { Colors, Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { buzz } from '@/lib/buzz';

type IconName = ComponentProps<typeof Ionicons>['name'];
type Tab = { href: Href; label: string; short: string; icon: IconName; on: IconName; also?: string };

const HOME: Tab = { href: '/', label: 'Home', short: 'Home', icon: 'home-outline', on: 'home' };

const TABS: Tab[] = [
  { href: '/map', label: 'Map', short: 'Map', icon: 'map-outline', on: 'map' },
  // Safari bingo opens from Sightings and from the home screen, so Sightings stays lit there.
  { href: '/sightings', label: 'Sightings', short: 'Sightings', icon: 'eye-outline', on: 'eye', also: '/bingo' },
  { href: '/plan', label: 'Plan a drive', short: 'Plan', icon: 'navigate-outline', on: 'navigate' },
  // Trips opens from Create, so Create stays lit while you are there.
  { href: '/create', label: 'Create', short: 'Create', icon: 'images-outline', on: 'images', also: '/memories' },
  { href: '/birds', label: 'Birds', short: 'Birds', icon: 'leaf-outline', on: 'leaf' },
];

export function TabBar() {
  const { wide, width, insets } = useLayout();
  const tight = width < 350;
  const pathname = usePathname();

  function open(href: Href) {
    buzz();
    if (href === '/') router.dismissTo('/');
    else router.navigate(href);
  }

  return (
    <View
      style={[
        styles.place,
        wide ? styles.top : { bottom: Math.max(insets.bottom, Spacing.md), paddingHorizontal: 14 },
      ]}>
      <Glass strong radius={wide ? 24 : 30} style={[styles.bar, wide && styles.barWide]}>
        {wide ? (
          <Pressable accessibilityRole="link" onPress={() => router.dismissTo('/')} style={styles.brand}>
            <Text style={styles.brandText}>Kruger Sightings</Text>
          </Pressable>
        ) : null}
        <View accessibilityRole="tablist" style={[styles.tabs, wide && styles.tabsWide]}>
          {(wide ? TABS : [HOME, ...TABS]).map((tab) => {
            const active = pathname === tab.href || pathname === tab.also;
            return (
              <Pressable
                key={tab.label}
                accessibilityRole="tab"
                accessibilityLabel={tab.label}
                accessibilityState={{ selected: active }}
                aria-selected={active}
                onPress={() => open(tab.href)}
                style={[styles.tab, tab.short.length > 7 && styles.long, wide && styles.tabWide, active && styles.active]}>
                {wide ? null : (
                  <Ionicons
                    name={active ? tab.on : tab.icon}
                    size={22}
                    color={active ? Colors.ink : Colors.text}
                  />
                )}
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                  style={[styles.label, wide && styles.labelWide, tight && styles.labelTight, active && styles.labelActive]}>
                  {wide ? tab.label : tab.short}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {wide ? <MeButton small /> : null}
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, alignItems: 'center', pointerEvents: 'box-none' },
  top: { top: Spacing.lg, paddingHorizontal: 48 },
  bar: { width: '100%', maxWidth: 480, padding: 6 },
  barWide: { maxWidth: MaxContentWidth, flexDirection: 'row', alignItems: 'center', padding: 8 },
  brand: { paddingHorizontal: Spacing.md },
  brandText: { fontFamily: Fonts.display, fontSize: 21, letterSpacing: -0.6, color: Colors.text },
  tabs: { flexDirection: 'row' },
  tabsWide: { marginLeft: 'auto', gap: Spacing.xs },
  tab: { flex: 1, alignItems: 'center', gap: 3, borderRadius: 24, paddingTop: 8, paddingBottom: 5 },
  long: { flex: 1.3 },
  tabWide: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', borderRadius: 16, paddingHorizontal: 16, paddingTop: 13, paddingBottom: 9 },
  active: { backgroundColor: Colors.sign },
  label: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.text },
  labelTight: { fontSize: 10.5 },
  labelWide: { fontSize: 16 },
  labelActive: { color: Colors.ink, fontFamily: Fonts.bold },
});
