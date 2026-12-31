// Where profiles, posts and follows are kept. For now that is this phone only, so the accounts on
// it can follow each other. Everything goes through the few functions in social.ts: once there is an
// online service, only this file and that one have to change.
import { createStore } from '@/lib/store';

export type Audience = 'everyone' | 'followers' | 'me';
export type Post = {
  id: string;
  by: string;
  photo: string;
  width: number;
  height: number;
  species?: string;
  words: string;
  at: number; // when it was shared, never when or where the photo was taken
  audience: Audience;
  theme?: string; // entered for the photo theme of that week
  hidden?: boolean; // taken down until someone has looked at it
};
export type Follow = { from: string; to: string; at: number; asked?: boolean }; // asked: not answered yet
export type Like = { by: string; post: string; at: number };
export type Comment = { id: string; by: string; post: string; words: string; at: number };
export type Block = { by: string; who: string };
export type Report = { id: string; by: string; kind: 'photo' | 'comment' | 'person' | 'listing' | 'message'; what: string; why: string; at: number };

export const posts = createStore<Post[]>('posts', [], true);
export const follows = createStore<Follow[]>('follows', [], true);
export const likes = createStore<Like[]>('likes', [], true);
export const comments = createStore<Comment[]>('comments', [], true);
export const blocks = createStore<Block[]>('blocks', [], true);
export const reports = createStore<Report[]>('reports', [], true);

// Takes away everything of someone who deletes their account. Returns the photos to throw out.
export function forgetSocial(id: string) {
  const gone = posts.get().filter((post) => post.by === id);
  const names = new Set(gone.map((post) => post.id));
  posts.set((old) => old.filter((post) => post.by !== id));
  follows.set((old) => old.filter((one) => one.from !== id && one.to !== id));
  likes.set((old) => old.filter((one) => one.by !== id && !names.has(one.post)));
  comments.set((old) => old.filter((one) => one.by !== id && !names.has(one.post)));
  blocks.set((old) => old.filter((one) => one.by !== id && one.who !== id));
  return gone.map((post) => post.photo);
}
