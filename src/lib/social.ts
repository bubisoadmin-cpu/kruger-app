// The community: profiles, following, photos, likes and comments. Only samples and the accounts on
// this phone for now; nothing is sent anywhere.
//
// The rules that keep people and animals safe live here, so no screen can forget them:
//  - rhinos and pangolins can never be shared, whatever anyone calls them (see mayShare);
//  - a shared photo never says where or when it was taken: only the words, the animal and the day
//    it was shared are kept, and the photo is a fresh copy without the phone's hidden notes;
//  - private profiles, and the profiles of children, only show their photos to people they said yes to;
//  - whoever you block can't see you, and you don't see them.
import { useMemo } from 'react';

import { getSpecies, isProtected } from '@/constants/species';
import { people, useMe, type Person } from '@/lib/accounts';
import { examplesOn, hasExamples } from '@/lib/examples';
import { canIdentify, identify, identifyOffline, isIdentifierReady } from '@/lib/identify';
import { SAMPLE_ASKS, SAMPLE_COMMENTS, SAMPLE_FANS, SAMPLE_FOLLOWS, SAMPLE_PEOPLE, SAMPLE_POSTS, type Shown } from '@/lib/sample-people';
import { blocks, comments, follows, likes, posts, reports, type Follow, type Post, type Report } from '@/lib/social-store';
import { newId, whoIsHere } from '@/lib/store';

export type { Shown } from '@/lib/sample-people';
export type ShownPost = Post & { likes?: number };
export const isPrivate = (person: Person | undefined) => Boolean(person?.hidden || person?.child);
export const isMadeUp = (id: string | undefined) => Boolean(id?.startsWith('sample'));

const NOBODY: Shown[] = [];
const useSamples = () => examplesOn.use() && hasExamples();

export function usePeople(): Shown[] {
  const own = people.use();
  const samples = useSamples();
  return useMemo(() => [...own, ...(samples ? SAMPLE_PEOPLE : NOBODY)].map((one) => ({ ...one, name: one.username ?? one.name, real: one.name })), [own, samples]);
}
export const usePerson = (id: string | undefined) => usePeople().find((one) => one.id === id);

// ---- Following ----

// Sample people who are private say yes by themselves after a few seconds.
const said = (one: Follow, now: number) => !one.asked || (isMadeUp(one.to) && now - one.at > 6000);

export function useFollows() {
  const own = follows.use();
  const mine = useMe();
  const me = mine?.child ? undefined : mine?.id; // strangers can't follow a child
  const samples = useSamples();
  return useMemo(() => [...own, ...(samples ? [...SAMPLE_FOLLOWS, ...(me ? SAMPLE_FANS.map((from) => ({ from, to: me, at: 0 }) as Follow) : [])] : [])], [own, me, samples]);
}
export const followersOf = (all: Follow[], id: string, now = Date.now()) => [...new Set(all.filter((one) => one.to === id && said(one, now)).map((one) => one.from))];
export const followedBy = (all: Follow[], id: string, now = Date.now()) => [...new Set(all.filter((one) => one.from === id && said(one, now)).map((one) => one.to))];
export const stateOf = (all: Follow[], me: string | undefined, id: string, now = Date.now()) => {
  const mine = me ? all.find((one) => one.from === me && one.to === id) : undefined;
  return !mine ? 'no' : said(mine, now) ? 'yes' : 'asked';
};
// People waiting for a yes from you.
export function useAsking(): Shown[] {
  const me = useMe();
  const own = follows.use();
  const everyone = usePeople();
  const samples = useSamples();
  return useMemo(() => {
    if (!me) return NOBODY;
    const from = own.filter((one) => one.to === me.id && one.asked).map((one) => one.from);
    if (samples && isPrivate(me) && !me.child && !own.some((one) => one.from === SAMPLE_ASKS && one.to.endsWith(me.id))) from.push(SAMPLE_ASKS);
    return everyone.filter((one) => from.includes(one.id));
  }, [me, own, everyone, samples]);
}
export function follow(to: Person) {
  const me = whoIsHere();
  if (!me || me === to.id) return;
  follows.set((old) => [...old.filter((one) => one.from !== me || one.to !== to.id), { from: me, to: to.id, at: Date.now(), ...(isPrivate(to) ? { asked: true } : null) }]);
}
export const unfollow = (to: string) => follows.set((old) => old.filter((one) => one.from !== whoIsHere() || one.to !== to));
export function answer(from: string, yes: boolean) {
  const me = whoIsHere();
  follows.set((old) => [...old.filter((one) => one.from !== from || one.to !== me), ...(yes ? [{ from, to: me, at: Date.now() }] : isMadeUp(from) ? [{ from, to: `not ${me}`, at: Date.now() }] : [])]);
}

// ---- Photos ----

function maySee(post: Post, by: Person | undefined, me: string | undefined, following: Set<string>) {
  if (post.by === me) return true;
  if (post.hidden || post.audience === 'me' || !by) return false;
  return (post.audience === 'everyone' && !isPrivate(by)) || following.has(post.by);
}

export function usePosts(): ShownPost[] {
  const own = posts.use();
  const me = useMe()?.id;
  const everyone = usePeople();
  const all = useFollows();
  const blocked = blocks.use();
  const told = reports.use();
  const samples = useSamples();
  return useMemo(() => {
    const following = new Set(me ? followedBy(all, me) : []);
    const away = awayFor(blocked, me);
    const mine = new Set(told.filter((one) => one.by === (me ?? '') && one.kind === 'photo').map((one) => one.what));
    const byId = new Map(everyone.map((one) => [one.id, one]));
    return [...own, ...(samples ? SAMPLE_POSTS : [])]
      .filter((post) => !away.has(post.by) && !mine.has(post.id) && !isProtected(`${post.species} ${post.words}`) && maySee(post, byId.get(post.by), me, following))
      .sort((a, b) => b.at - a.at);
  }, [own, me, everyone, all, blocked, told, samples]);
}
// Both ways: whoever you blocked, and whoever blocked you.
const awayFor = (list: { by: string; who: string }[], me = '') => new Set(list.flatMap((one) => (one.by === me ? [one.who] : one.who === me && me ? [one.by] : [])));
export function useBlocked() {
  const list = blocks.use();
  const me = useMe()?.id;
  return useMemo(() => awayFor(list, me), [list, me]);
}

export function addPost(part: Omit<Post, 'id' | 'by' | 'at'>) {
  const id = newId();
  posts.set((old) => [{ ...part, id, by: whoIsHere(), at: Date.now() }, ...old]);
  return id;
}
export const changePost = (id: string, part: Partial<Post>) => posts.set((old) => old.map((one) => (one.id === id ? { ...one, ...part } : one)));
export const dropPost = (id: string) => {
  const gone = posts.get().find((one) => one.id === id);
  posts.set((old) => old.filter((one) => one.id !== id));
  return () => gone && posts.set((old) => [gone, ...old].sort((a, b) => b.at - a.at));
};

// For photos, and for listings too: anything with an id.
export function useLikes(post: { id: string; likes?: number }) {
  const all = likes.use();
  const me = useMe()?.id;
  const here = all.filter((one) => one.post === post.id);
  return { count: here.length + (post.likes ?? 0), mine: here.some((one) => one.by === me) };
}
export function switchLike(post: string) {
  const by = whoIsHere();
  likes.set((old) => (old.some((one) => one.by === by && one.post === post) ? old.filter((one) => one.by !== by || one.post !== post) : [...old, { by, post, at: Date.now() }]));
}

export function useComments(post: string) {
  const own = comments.use();
  const samples = useSamples();
  const away = useBlocked();
  const told = reports.use();
  const me = useMe()?.id ?? '';
  return useMemo(
    () =>
      [...own, ...(samples ? SAMPLE_COMMENTS : [])]
        .filter((one) => one.post === post && !away.has(one.by) && !told.some((report) => report.by === me && report.what === one.id))
        .sort((a, b) => a.at - b.at),
    [own, samples, away, told, me, post],
  );
}
export const addComment = (post: string, words: string) => comments.set((old) => [...old, { id: newId(), by: whoIsHere(), post, words, at: Date.now() }]);
export const dropComment = (id: string) => comments.set((old) => old.filter((one) => one.id !== id));

// ---- Staying safe ----

export function block(who: string) {
  const by = whoIsHere();
  blocks.set((old) => [...old.filter((one) => one.by !== by || one.who !== who), { by, who }]);
  follows.set((old) => old.filter((one) => !(one.from === by && one.to === who) && !(one.from === who && one.to === by)));
}
export const unblock = (who: string) => blocks.set((old) => old.filter((one) => one.by !== whoIsHere() || one.who !== who));

export const REASONS = ['It shows a rhino or a pangolin', 'It gives away where an animal is', 'It’s unkind or unsafe', 'It’s not their photo', 'Something else'];
// You stop seeing it at once. Other people's own posts also go away for everyone until checked.
export function report(kind: Report['kind'], what: string, why: string) {
  reports.set((old) => [{ id: newId(), by: whoIsHere(), kind, what, why, at: Date.now() }, ...old]);
  if (kind === 'photo') changePost(what, { hidden: true });
}

export const PROTECT = {
  title: 'This one stays with you',
  text: 'Poachers look through shared photos for rhinos and pangolins, and one photo can be enough to find them. So nobody can share them here. You can keep it in your own trip, where only you see it.',
};

export type Check = 'fine' | 'protected' | 'unsure';
// Looks at the name, the words, and then at the photo itself.
export async function mayShare(uri: string, words: string, species?: string): Promise<Check> {
  if (isProtected(`${words} ${species ?? ''} ${getSpecies(species)?.name ?? ''}`)) return 'protected';
  if (!canIdentify()) return 'unsure';
  const look = (promise: Promise<Awaited<ReturnType<typeof identify>>>) =>
    promise.then((found): Check => (found.guesses.some((guess) => guess.chance >= 0.1 && (guess.never || isProtected(guess.name))) ? 'protected' : 'fine'));
  try {
    return await look(identify(uri, undefined, {}));
  } catch {
    if (!isIdentifierReady()) return 'unsure';
    return look(identifyOffline(uri)).catch(() => 'unsure' as const);
  }
}
