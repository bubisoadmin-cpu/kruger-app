// The animal identifier: looks at a photo and says what it might be. In the version of the app that
// runs inside Claude, Claude looks at the photo (identify.web.ts). The app itself has no identifier
// yet, so here it is switched off.
export type Guess = { name: string; latin: string; chance: number; key: string; id?: string; never?: boolean }; // `id` is the animal's id in this app
export type Answer = {
  kind: 'sure' | 'likely' | 'unsure' | 'care' | 'none' | 'other';
  head: string;
  text?: string;
  why?: string; // what it saw that tells this animal apart
  care?: string; // a warning, always shown when there is one
  guesses: Guess[];
};
// The square of the photo to look at: its middle and its width, as parts of the photo's width and height.
export type Square = { x: number; y: number; wide: number };
export type Loading = { got: number; all: number };
// Why Claude couldn't look at the photo.
export type Trouble = 'offline' | 'unavailable' | 'refused' | 'busy' | 'failed';

export const canIdentify = () => false;
export async function identify(_uri: string, _square?: Square, _more?: { signal?: AbortSignal; onCloser?: () => void }): Promise<Answer> {
  throw new Error('No identifier here');
}

// The weaker one that works without a connection, once it is downloaded.
export const isIdentifierReady = () => false;
export async function startIdentifier(_onLoading: (loading: Loading) => void): Promise<void> {
  throw new Error('No identifier here');
}
export async function identifyOffline(_uri: string, _square?: Square): Promise<Answer> {
  throw new Error('No identifier here');
}
