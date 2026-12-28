// A frosted glass tile. Newer iPhones (iOS 26 and up) get Apple's real "liquid glass";
// everything else gets a blur, or a see-through tint on Android.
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

export function Glass({ children, radius = 28, strong, style }: Props) {
  const tint = strong || Platform.OS === 'android' ? Colors.glassStrong : Colors.glass;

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
            <BlurView intensity={strong ? 60 : 42} tint="dark" style={StyleSheet.absoluteFill} />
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
  lift: { boxShadow: '0 18px 40px rgba(10,4,16,0.28)' },
  edge: {
    borderWidth: 1,
    borderColor: Colors.glassEdge,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
});
