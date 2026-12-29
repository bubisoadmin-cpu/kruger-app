// Where things are written down on the phone. disk.web.ts is the version for web pages.
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Disk = Pick<typeof AsyncStorage, 'getItem' | 'setItem' | 'removeItem'>;
export const disk: Disk = AsyncStorage;
export const diskReady: Promise<void> = Promise.resolve();
// Called when an older copy turns up after the app has started (only on the web).
export const onLateCopy = (_listener: () => void) => {};
export const inClaude = () => false; // true for the preview inside Claude
