// Runs something at a moment when nobody is touching or scrolling the screen and the phone has time
// to spare. Gives back a way to call it off.
import { Platform } from 'react-native';

let touched = 0;
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  const now = () => {
    touched = performance.now();
  };
  for (const name of ['pointerdown', 'touchmove', 'wheel', 'keydown', 'scroll']) window.addEventListener(name, now, { passive: true, capture: true });
}

const CALM = 350; // this long since the last touch

export function whenQuiet(run: () => void, after = 0) {
  let timer: ReturnType<typeof setTimeout>;
  let idle = 0;
  const look = () => {
    if (Platform.OS !== 'web') return run();
    const left = touched ? CALM - (performance.now() - touched) : 0;
    if (left > 0) timer = setTimeout(look, left + 20);
    // Safari has no requestIdleCallback.
    else if (typeof requestIdleCallback === 'function') idle = requestIdleCallback(run, { timeout: 1500 });
    else run();
  };
  timer = setTimeout(look, after);
  return () => {
    clearTimeout(timer);
    if (idle) cancelIdleCallback(idle);
  };
}
