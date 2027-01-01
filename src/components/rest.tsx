// The tabs you aren't looking at stay ready, but browsers kept drawing them anyway, all ten, invisible.
// This takes them off the screen once the fade to the next one is over.
import { useIsFocused } from 'expo-router';
import { useEffect, useState, type ReactElement } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

function Rest({ children }: { children: ReactElement }) {
  const focused = useIsFocused();
  const [away, setAway] = useState(!focused);
  if (focused && away) setAway(false);
  useEffect(() => {
    if (focused) return;
    const timer = setTimeout(() => setAway(true), 320);
    return () => clearTimeout(timer);
  }, [focused]);
  return <View style={[styles.whole, away && !focused && styles.away]}>{children}</View>;
}

export const rest = ({ children }: { children: ReactElement }) => (Platform.OS === 'web' ? <Rest>{children}</Rest> : children);

const styles = StyleSheet.create({
  whole: { flex: 1 },
  away: { visibility: 'hidden' } as object,
});
