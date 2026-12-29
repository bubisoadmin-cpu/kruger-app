// True once the fonts of the trip book are there.
import { isLoaded, loadAsync } from 'expo-font';
import { useEffect, useState } from 'react';

export function useBookLetters() {
  const [ready, setReady] = useState(() => isLoaded('Shrikhand_400Regular') && isLoaded('GochiHand_400Regular'));
  useEffect(() => {
    if (ready) return;
    let current = true;
    // Without the fonts the book still works, in the phone's own letters.
    import('@/lib/book/fonts')
      .then(({ BOOK_FONTS }) => loadAsync(BOOK_FONTS))
      .catch(() => {})
      .then(() => current && setReady(true));
    return () => {
      current = false;
    };
  }, [ready]);
  return ready;
}
