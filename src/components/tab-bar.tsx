// The five main places in the app: along the bottom on phones, along the top on computers.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, usePathname, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';

import { MyButtons } from '@/components/avatar';
import { Colors, Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { BAR, useLayout } from '@/hooks/use-layout';
import { buzz } from '@/lib/buzz';

type IconName = ComponentProps<typeof Ionicons>['name'];
type Tab = { href: Href; label: string; icon: IconName; on: IconName; also?: string[] };

const TABS: Tab[] = [
  // Drives, trips and games open from Home, so it stays lit while you are there.
  { href: '/', label: 'Home', icon: 'home-outline', on: 'home', also: ['/activities', '/plan', '/memories'] },
  { href: '/map', label: 'Map', icon: 'map-outline', on: 'map' },
  { href: '/bingo', label: 'Wildlife', icon: 'paw-outline', on: 'paw', also: ['/field-guide', '/sightings'] },
  { href: '/community', label: 'Community', icon: 'people-outline', on: 'people' },
  { href: '/stays', label: 'Stays', icon: 'bed-outline', on: 'bed' },
];

export function TabBar() {
  const { wide, width, insets } = useLayout();
  const pathname = usePathname();

  function open(href: Href, here: boolean) {
    buzz();
    if (href === '/') router.dismissTo('/');
    // From the Field Guide or Sightings, Wildlife goes to Bingo, the first of the three. Anywhere else, back to where you were.
    else if (!here || pathname !== href) router.navigate(href);
  }

  return (
    <View style={wide ? styles.top : [styles.bottom, { height: BAR + insets.bottom, paddingBottom: insets.bottom }]}>
      {Platform.OS === 'android' ? null : <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />}
      <View style={[StyleSheet.absoluteFill, styles.tint, wide ? styles.under : styles.over]} />
      <View style={[styles.inside, wide && styles.insideWide]}>
        {wide ? (
          <Pressable accessibilityRole="link" onPress={() => router.dismissTo('/')} style={styles.brand}>
            <Text style={styles.brandText}>Kruger Sightings</Text>
          </Pressable>
        ) : null}
        <View accessibilityRole="tablist" style={[styles.tabs, wide && styles.tabsWide]}>
          {TABS.map((tab) => {
            const active = pathname === tab.href || Boolean(tab.also?.includes(pathname));
            return (
              <Pressable
                key={tab.label}
                accessibilityRole="tab"
                accessibilityLabel={tab.label}
                accessibilityState={{ selected: active }}
                aria-selected={active}
                onPress={() => open(tab.href, active)}
                style={({ pressed }) => [styles.tab, wide && styles.tabWide, pressed && styles.pressed]}>
                {wide ? null : <Ionicons name={active ? tab.on : tab.icon} size={24} color={active ? Colors.sign : Colors.textSoft} />}
                <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.label, width < 350 && styles.labelTight, wide && styles.labelWide, active && styles.labelActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {wide ? <MyButtons /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  top: { position: 'absolute', left: 0, right: 0, top: 0, height: 72 },
  tint: { backgroundColor: Platform.OS === 'android' ? 'rgba(30,22,25,0.98)' : 'rgba(30,22,25,0.95)', borderColor: Colors.hairline },
  over: { borderTopWidth: 1 },
  under: { borderBottomWidth: 1 },
  inside: { flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' },
  insideWide: { maxWidth: MaxContentWidth + 96, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 48 },
  brand: { minHeight: 44, justifyContent: 'center' },
  brandText: { fontFamily: Fonts.display, fontSize: 21, letterSpacing: -0.6, color: Colors.text },
  tabs: { flex: 1, flexDirection: 'row' },
  tabsWide: { justifyContent: 'center', gap: Spacing.xs },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabWide: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', minHeight: 48, paddingHorizontal: 16 },
  pressed: { opacity: 0.6 },
  label: { fontFamily: Fonts.medium, fontSize: 11.5, lineHeight: 14, color: Colors.textSoft },
  labelTight: { fontSize: 10.5 },
  labelWide: { fontSize: 16, lineHeight: 21 },
  labelActive: { color: Colors.sign, fontFamily: Fonts.bold },
});
