// Sends some words to another app. Where that isn't possible, they are copied instead.
import { Platform, Share } from 'react-native';

import { toast } from '@/components/toast';

export async function shareText(message: string) {
  if (Platform.OS !== 'web') return void Share.share({ message }).catch(() => {});
  try {
    if (navigator.share) return await navigator.share({ text: message });
  } catch (error) {
    if ((error as Error).name === 'AbortError') return; // closed without choosing
  }
  try {
    await navigator.clipboard.writeText(message);
    toast('Copied. Paste it in a message');
  } catch {
    toast('Sharing isn’t possible here');
  }
}
