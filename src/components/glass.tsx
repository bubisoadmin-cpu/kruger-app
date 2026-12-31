// The two surfaces of the app. Over the map and photos (`strong`) it is frosted glass: newer iPhones
// (iOS 26 and up) get Apple's real "liquid glass", everything else a blur, or a tint on Android.
// Anywhere else it is a plain, flat panel, which looks calmer and scrolls much faster.
import { BlurView } from 'expo-blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors } from '@/constants/theme';

const liquidGlass =
  Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

type Props = {
  children?: ReactNode;
  radius?: number;
  strong?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Glass({ children, radius = 20, strong, style }: Props) {
  if (!strong) return <View style={[styles.panel, { borderRadius: radius }, style]}>{children}</View>;
  const tint = Colors.glassStrong;

  return (
    <View style={[{ borderRadius: radius }, styles.lift, style]}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
        {liquidGlass ? (
          <GlassView
            style={StyleSheet.absoluteFill}
            glassEffectStyle="regular"
            colorScheme="dark"
            tintColor={tint}
          />
        ) : (
          <>
            <BlurView intensity={48} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: tint }]} />
            {/* Light catching the edge of the glass. */}
            <View style={[StyleSheet.absoluteFill, styles.edge, { borderRadius: radius }]} />
          </>
        )}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: Colors.panel },
  lift: { boxShadow: '0 8px 24px rgba(16,8,10,0.28)' },
  edge: { borderWidth: 1, borderColor: Colors.hairline },
});
