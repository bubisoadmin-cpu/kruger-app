// Phones already glide from screen to screen. Browsers don't, so there each new screen fades and
// rises in softly.
import type { ReactElement } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

const soft = {
  flex: 1,
  animationKeyframes: { from: { opacity: 0, transform: 'translate3d(0, 14px, 0)' }, to: { opacity: 1, transform: 'translate3d(0, 0, 0)' } },
  animationDuration: '260ms',
  animationTimingFunction: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
};
const styles = StyleSheet.create({ soft });

export const enter = ({ children }: { children: ReactElement }) => (Platform.OS === 'web' ? <View style={styles.soft}>{children}</View> : children);
