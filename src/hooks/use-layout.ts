// Tells a screen how much room it has, so one design can suit phones and computers.
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// How tall the bar at the bottom of a phone is.
export const BAR = 60;

export function useLayout() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width >= 900;
  return {
    width,
    height,
    insets,
    wide,
    gutter: wide ? 48 : 20,
    // Room to leave for the bar at the bottom.
    barSpace: wide ? 0 : BAR + insets.bottom,
  };
}
