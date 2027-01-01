// The back button, and what stands next to it. It stays at the top however far you scroll: put it
// before the scrolling part, and start that part with `useTop()` of empty room.
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { RoundButton } from '@/components/buttons';
import { Colors, Fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';

const AIR = 14; // above the button
const HIGH = 46; // the button
const FADE = 16; // where the page melts away under it

// `bar` is the room for the bar of a computer, on the main screens.
export const useTop = (bar = 0) => useLayout().insets.top + bar + AIR + HIGH + FADE;

type Props = {
  title?: string;
  label?: string;
  home?: Href; // where Back goes when there is nothing to go back to
  onBack?: () => void;
  right?: ReactNode;
  most?: number; // how wide the page below is
  shade?: string; // the colour of the page at the top, as #rrggbb
  scroll?: SharedValue<number>; // given: the shade only comes once you scroll, as over a photo
  from?: number; // how far down the shade starts to come
  bar?: number;
};
export function TopBar({ title, label = 'Back', home = '/', onBack, right, most = 640, shade = Colors.ground, scroll, from = 6, bar = 0 }: Props) {
  const { gutter } = useLayout();
  const high = useTop(bar);
  const shown = useAnimatedStyle(() => ({ opacity: scroll ? interpolate(scroll.get(), [from, from + 50], [0, 1], Extrapolation.CLAMP) : 1 }));
  return (
    <View style={[styles.top, { height: high, paddingHorizontal: gutter, paddingBottom: FADE }]}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.under, shown]}>
        <LinearGradient colors={[shade, `${shade}f2`, `${shade}00`]} locations={[0, 0.68, 1]} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <View style={[styles.row, { maxWidth: most }]}>
        <RoundButton icon="chevron-back" label={label} onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace(home)))} />
        {title ? (
          <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={styles.title}>
            {title}
          </Text>
        ) : null}
        {right}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2, justifyContent: 'flex-end', pointerEvents: 'box-none' },
  under: { pointerEvents: 'none' },
  row: { width: '100%', height: HIGH, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14, pointerEvents: 'box-none' },
  title: { flex: 1, paddingTop: 3, fontFamily: Fonts.display, fontSize: 27, lineHeight: 34, letterSpacing: -0.8, color: Colors.text },
});
