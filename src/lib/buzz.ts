// A small buzz when you tap, for people who have it switched on.
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { getSettings } from '@/lib/settings';

export function buzz(kind: 'tap' | 'done' = 'tap') {
  if (Platform.OS === 'web' || !getSettings().buzz) return;
  if (kind === 'done') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  else Haptics.selectionAsync();
}
