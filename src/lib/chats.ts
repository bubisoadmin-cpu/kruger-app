// Photos and words you send to one friend. They stay on this phone for now, so they only reach the
// other accounts on it. The rules:
//  - you can only write to somebody who follows you, or who wrote to you first;
//  - children neither send nor get anything;
//  - a rhino or a pangolin can't be sent, in a photo or in words (the screens ask whenSafe first);
//  - whoever you block is gone from here, both ways.
import { useMemo } from 'react';

import { isProtected } from '@/constants/species';
import { useMe } from '@/lib/accounts';
import { examplesOn, hasExamples } from '@/lib/examples';
import { dropPhoto } from '@/lib/photo-files';
import { followedBy, followersOf, isMadeUp, useBlocked, useFollows, usePeople, usePosts, type Shown, type ShownPost } from '@/lib/social';
import { chatRead, notes, reports, type Note } from '@/lib/social-store';
import { newId, whoIsHere } from '@/lib/store';

export type Picture = { photo: string; width: number; height: number; species?: string };
const opened = Date.now();
const FIRST = (me: string): Note[] => [
  { id: 'sample-note', from: 'sample-thandi', to: me, at: opened - 2 * 3600000, words: 'Look who was lying across the road this morning!', photo: 'species:lion', width: 800, height: 600, species: 'lion' },
];

// Who you can send something to. Friends, who you follow back, come first.
export function useFriends(): { person: Shown; friend: boolean }[] {
  const me = useMe();
  const people = usePeople();
  const follows = useFollows();
  const away = useBlocked();
  return useMemo(() => {
    if (!me || me.child) return [];
    const fans = new Set(followersOf(follows, me.id));
    const mine = new Set(followedBy(follows, me.id));
    return people
      .filter((one) => fans.has(one.id) && one.id !== me.id && !one.child && !away.has(one.id))
      .map((person) => ({ person, friend: mine.has(person.id) }))
      .sort((a, b) => Number(b.friend) - Number(a.friend));
  }, [me, people, follows, away]);
}

export type Chat = { person: Shown; notes: Note[]; last: Note; fresh: boolean };
export function useChats(): Chat[] {
  const me = useMe();
  const people = usePeople();
  const own = notes.use();
  const read = chatRead.use();
  const told = reports.use();
  const away = useBlocked();
  const samples = examplesOn.use() && hasExamples();
  return useMemo(() => {
    if (!me || me.child) return [];
    const hidden = new Set(told.filter((one) => one.by === me.id).map((one) => one.what));
    const all = [...(samples ? FIRST(me.id) : []), ...own.filter((one) => one.from === me.id || one.to === me.id)].filter((one) => !hidden.has(one.id) && !isProtected(`${one.species ?? ''} ${one.words}`)).sort((a, b) => a.at - b.at);
    return people
      .flatMap((person): Chat[] => {
        const here = all.filter((one) => one.from === person.id || one.to === person.id);
        const last = here.at(-1);
        if (!last || person.id === me.id || person.child || away.has(person.id)) return [];
        const since = read[`${me.id} ${person.id}`] ?? 0;
        return [{ person, notes: here, last, fresh: here.some((one) => one.from === person.id && one.at > since) }];
      })
      .sort((a, b) => b.last.at - a.last.at);
  }, [me, people, own, read, told, away, samples]);
}
export const markChat = (other: string) => chatRead.set((old) => ({ ...old, [`${whoIsHere()} ${other}`]: Date.now() }));

// To one or more friends at once. `post` is a photo from the feed: it stays the one of who shared it,
// and disappears here too when they take it down.
export function sendNote(to: string[], words: string, what: { picture?: Picture; post?: string } = {}) {
  const from = whoIsHere();
  const at = Date.now();
  notes.set((old) => [...old, ...to.map((one): Note => ({ id: newId(), from, to: one, at, words, ...what.picture, ...(what.post ? { post: what.post } : null) }))]);
  // Made-up people answer once, to show how it works.
  for (const one of to)
    if (isMadeUp(one) && !notes.get().some((note) => note.from === one && note.to === from))
      setTimeout(() => notes.set((old) => [...old, { id: newId(), from: one, to: from, at: Date.now(), words: 'Wow, lucky you! (I’m made up, so this is a sample answer.)' }]), 1800);
}
// The photo itself goes too, unless another friend still has it.
export function takeBack(note: Note) {
  notes.set((old) => old.filter((one) => one.id !== note.id));
  if (note.photo && !notes.get().some((one) => one.photo === note.photo)) dropPhoto(note.photo);
}

// A photo of somebody else can only be sent on when everybody may see it.
export const maySend = (post: ShownPost, by: Shown | undefined, me: string | undefined) => post.by === me || (post.audience === 'everyone' && !by?.hidden && !by?.child);
export function useSentPost(id: string | undefined) {
  const all = usePosts();
  return id ? all.find((one) => one.id === id) : undefined;
}
