// A small buzz when you tap, for people who have it switched on.
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { getSettings } from '@/lib/settings';

export function buzz(kind: 'tap' | 'done' = 'tap') {
  if (Platform.OS === 'web' || !getSettings().buzz) return;
  if (kind === 'done') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  else Haptics.selectionAsync();
}

// For a picture you can press and hold: in a browser that must not open the browser's own menu.
export const NoMenu = Platform.OS === 'web' ? ({ WebkitTouchCallout: 'none', userSelect: 'none', WebkitUserSelect: 'none' } as object) : null;
