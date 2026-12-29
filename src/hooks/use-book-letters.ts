// The two funky fonts of the trip book. Only loaded when a book is on the screen.
import { GochiHand_400Regular } from '@expo-google-fonts/gochi-hand/400Regular';
import { Shrikhand_400Regular } from '@expo-google-fonts/shrikhand/400Regular';
import { useFonts } from 'expo-font';

export function useBookLetters() {
  const [loaded, error] = useFonts({ GochiHand_400Regular, Shrikhand_400Regular });
  return loaded || Boolean(error);
}
