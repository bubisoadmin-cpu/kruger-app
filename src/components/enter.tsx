// Phones already glide from screen to screen. Browsers don't, so there each new screen fades and
// rises in softly over the one you were on, which stays in place until you can no longer see it.
import { useEffect, useState, type ReactElement } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/theme';

const TIME = 220;
const soft = {
  animationKeyframes: { from: { opacity: 0, transform: 'translate3d(0, 12px, 0)' }, to: { opacity: 1, transform: 'translate3d(0, 0, 0)' } },
  animationDuration: `${TIME}ms`,
  animationTimingFunction: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
};
const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: Colors.night }, soft: { flex: 1, ...soft } });

// Only the first time: coming back to a screen shows it at once.
function Enter({ children }: { children: ReactElement }) {
  const [fresh, setFresh] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setFresh(false), TIME + 200);
    return () => clearTimeout(timer);
  }, []);
  return <View style={[styles.screen, fresh && styles.soft]}>{children}</View>;
}

export const enter = ({ children }: { children: ReactElement }) => (Platform.OS === 'web' ? <Enter>{children}</Enter> : children);

// Keeps the screen below visible in a browser.
export const OVER = Platform.OS === 'web' ? ({ presentation: 'transparentModal', contentStyle: { backgroundColor: 'transparent' } } as const) : {};
