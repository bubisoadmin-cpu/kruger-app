// Stays: a notice board where owners of bush timeshare sell their own weeks to other people.
// The app is only the space. It never sells, books, values or advises, never holds money, and never
// says a listing is safe: it shows what the owner filled in, and exactly which papers were looked at.
import { useMemo } from 'react';

import { RULES } from '@/constants/rules';
import { useMe } from '@/lib/accounts';
import { examplesOn, hasExamples } from '@/lib/examples';
import { isMadeUp, useBlocked } from '@/lib/social';
import { reports } from '@/lib/social-store';
import { createStore, newId, whoIsHere } from '@/lib/store';
import { SAMPLE_STAYS } from '@/lib/sample-stays';

export type Kind = 'sell' | 'rent' | 'swap';
export const KINDS: { kind: Kind; label: string; on: boolean }[] = [
  { kind: 'sell', label: 'For sale', on: RULES.stays.selling },
  { kind: 'rent', label: 'To rent', on: RULES.stays.renting },
  { kind: 'swap', label: 'To swap', on: RULES.stays.swapping },
];

export const AREAS = ['Near Kruger', 'Pilanesberg', 'Blyde and Hoedspruit', 'Waterberg', 'Somewhere else'] as const;
export const SEASONS = ['Peak', 'High', 'Middle', 'Low'] as const;
export const UNSURE = 'I’m not sure';
export const HOLDS = ['Ownership (sectional title share)', 'Shares in the company that owns it', 'A right to use the week', UNSURE] as const;
export const PAYS = ['The buyer', 'The seller', 'Half each'] as const;

export type Stay = {
  id: string;
  by: string;
  kind: Kind;
  at: number;
  state: 'draft' | 'live' | 'paused' | 'sold';
  resort: string;
  address: string;
  area: (typeof AREAS)[number] | '';
  unit: string; // "2 bedrooms, chalet 14"
  sleeps: number;
  week: number;
  dates: string; // "Friday 3 to Friday 10 July"
  month: number; // of arrival, 1 to 12
  season: (typeof SEASONS)[number] | '';
  holds: string;
  left: string; // years left, or "No end date"
  levy: number; // rand a year
  paid: 'yes' | 'no' | '';
  special: string; // any special levy, or "None"
  price: number;
  transfer: string; // what transfer costs, as the owner was told by the resort
  pays: string;
  words: string;
  photos: string[]; // may be none
  phone?: string; // only when the owner wants everyone to see it
  likes?: number;
  checks?: { what: string; at: number }[]; // only what somebody really looked at
};

export const stays = createStore<Stay[]>('stays', [], true);
export const saved = createStore<string[]>('saved-stays', []);

// A listing is a short post. Only these four are needed; a buyer is told what else to ask about.
export type Field = keyof Stay;
export const NEEDED: { field: Field; label: string }[] = [
  { field: 'resort', label: 'the resort' },
  { field: 'dates', label: 'the dates' },
  { field: 'sleeps', label: 'how many it sleeps' },
  { field: 'price', label: 'your price' },
];
const empty = (value: Stay[Field]) => !value || !String(value).trim() || value === UNSURE;
export const missing = (stay: Stay) => NEEDED.filter(({ field }) => empty(stay[field]));
export const askAbout = (stay: Stay) =>
  (
    [
      ['levy', 'the yearly levy'],
      ['paid', 'if the levy is paid up'],
      ['special', 'special levies'],
      ['holds', 'what they own'],
      ['left', 'how many years are left'],
      ['transfer', 'what the transfer costs'],
    ] as [Field, string][]
  )
    .filter(([field]) => empty(stay[field]))
    .map(([, words]) => words);

export const titleOf = (stay: Stay) => `${stay.resort}${stay.week ? `, week ${stay.week}` : ''}`;
// The listing as its owner would type it: one short fact on each line.
export const linesOf = (stay: Stay) => [titleOf(stay), stay.dates, [stay.sleeps ? `Sleeps ${stay.sleeps}` : '', stay.unit].filter(Boolean).join(', '), ...stay.words.split('\n'), stay.price ? rand(stay.price) : ''].map((line) => line.trim()).filter(Boolean);
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export const monthIn = (dates: string) => {
  const found = dates.toLowerCase().match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/);
  return found ? MONTHS.indexOf(found[1]) + 1 : 0;
};

export const emptyStay = (): Stay => ({ id: '', by: whoIsHere(), kind: 'sell', at: 0, state: 'draft', resort: '', address: '', area: '', unit: '', sleeps: 0, week: 0, dates: '', month: 0, season: '', holds: '', left: '', levy: 0, paid: '', special: '', price: 0, transfer: '', pays: '', words: '', photos: [] });

// After a change, papers that were looked at before no longer count.
export function saveStay(stay: Stay) {
  const id = stay.id || newId();
  const next: Stay = { ...stay, month: monthIn(stay.dates) || stay.month, checks: undefined, id, by: stay.by || whoIsHere(), at: stay.at || Date.now() };
  stays.set((old) => (old.some((one) => one.id === id) ? old.map((one) => (one.id === id ? next : one)) : [next, ...old]));
  return id;
}
export const changeStay = (id: string, part: Partial<Stay>) => stays.set((old) => old.map((one) => (one.id === id ? { ...one, ...part } : one)));
export const dropStay = (id: string) => {
  const gone = stays.get().find((one) => one.id === id);
  stays.set((old) => old.filter((one) => one.id !== id));
  return () => gone && stays.set((old) => [gone, ...old]);
};

const NONE: Stay[] = [];
// Everything you may see: your own, and what is up. A reported listing is gone for everyone until
// somebody has checked it.
export function useStays() {
  const own = stays.use();
  const samples = examplesOn.use() && hasExamples();
  const away = useBlocked();
  const told = reports.use();
  const me = useMe()?.id;
  return useMemo(() => {
    const hidden = new Set(told.filter((one) => one.kind === 'listing').map((one) => one.what));
    return [...own, ...(samples ? SAMPLE_STAYS : NONE)].filter((stay) => (me && stay.by === me) || (stay.state === 'live' && !hidden.has(stay.id) && !away.has(stay.by) && KINDS.some((one) => one.on && one.kind === stay.kind)));
  }, [own, samples, away, told, me]);
}
export const useStay = (id: string | undefined) => useStays().find((stay) => stay.id === id);
export const useChecking = (id: string) => reports.use().some((one) => one.kind === 'listing' && one.what === id);

export type Wish = { words: string; area?: string; sleeps?: number; most?: number; months?: number[]; order: 'new' | 'cheap' | 'big' };
export const NO_WISH: Wish = { words: '', order: 'new' };
export function findStays(all: Stay[], wish: Wish) {
  const words = wish.words.toLowerCase().split(/\s+/).filter(Boolean);
  const order = { new: (a: Stay, b: Stay) => b.at - a.at, cheap: (a: Stay, b: Stay) => a.price - b.price, big: (a: Stay, b: Stay) => b.sleeps - a.sleeps }[wish.order];
  return all
    .filter(
      (stay) =>
        (!wish.area || stay.area === wish.area) &&
        (!wish.sleeps || stay.sleeps >= wish.sleeps) &&
        (!wish.most || stay.price <= wish.most) &&
        (!wish.months?.length || wish.months.includes(stay.month)) &&
        words.every((word) => `${stay.resort} ${stay.address} ${stay.area} ${stay.unit} ${stay.dates} week ${stay.week} ${stay.season} ${stay.words}`.toLowerCase().includes(word)),
    )
    .sort(order);
}

export const rand = (amount: number) => `R${String(Math.round(amount)).replace(/\B(?=(\d{3})+$)/g, ' ')}`;
export const switchSaved = (id: string) => saved.set((old) => (old.includes(id) ? old.filter((one) => one !== id) : [id, ...old]));

// ---- Messages, always about one listing ----

export type Line = { by: string; words: string; at: number };
export type Talk = { id: string; stay: string; title: string; asker: string; owner: string; lines: Line[]; read: Record<string, number> };
export const talks = createStore<Talk[]>('talks', [], true);

// When a profile is deleted, its listings and messages go too. Returns the photos to throw out.
export async function forgetStays(id: string) {
  await Promise.all([stays.settled(), talks.settled()]); // read from the phone first, or they come back
  const gone = stays.get().filter((one) => one.by === id);
  stays.set((old) => old.filter((one) => one.by !== id));
  talks.set((old) => old.filter((one) => one.asker !== id && one.owner !== id));
  return gone.flatMap((one) => one.photos);
}

export function useTalks() {
  const all = talks.use();
  const me = useMe()?.id;
  const away = useBlocked();
  return useMemo(
    () => (me ? all.filter((talk) => (talk.asker === me || talk.owner === me) && !away.has(talk.asker) && !away.has(talk.owner)).sort((a, b) => (b.lines.at(-1)?.at ?? 0) - (a.lines.at(-1)?.at ?? 0)) : []),
    [all, me, away],
  );
}
export const unread = (talk: Talk, me: string) => talk.lines.some((line) => line.by !== me && line.at > (talk.read[me] ?? 0));
export const markRead = (id: string) => talks.set((old) => old.map((one) => (one.id === id ? { ...one, read: { ...one.read, [whoIsHere()]: Date.now() } } : one)));

export function openTalk(stay: Stay) {
  const me = whoIsHere();
  const known = talks.get().find((one) => one.stay === stay.id && one.asker === me);
  if (known) return known.id;
  const id = newId();
  talks.set((old) => [{ id, stay: stay.id, title: titleOf(stay), asker: me, owner: stay.by, lines: [], read: {} }, ...old]);
  return id;
}
export function say(id: string, words: string) {
  const talk = talks.get().find((one) => one.id === id);
  if (!talk) return;
  const add = (line: Line) => talks.set((old) => old.map((one) => (one.id === id ? { ...one, lines: [...one.lines, line] } : one)));
  add({ by: whoIsHere(), words, at: Date.now() });
  // Made-up owners send one made-up answer, to show how it works.
  if (isMadeUp(talk.owner) && !talk.lines.some((line) => line.by === talk.owner))
    setTimeout(() => add({ by: talk.owner, words: 'Hello! I’m a made-up owner, so this is a sample answer. A real one would tell you about the week, and send you to the resort’s own office to check it.', at: Date.now() }), 1800);
}

// Words that often come before trouble.
export const RISKY = /\b(deposit|eft|bank(ing)? details|account (number|no)|pay (me|now|today)|western union|gift card|crypto|bitcoin|urgent(ly)?|whats\s?app|otp|pin code|\d{9,})\b/i;

export const SAFETY = [
  'Never pay anyone before the resort’s own office has told you, in writing, that this person holds this week and that the levies are paid up.',
  'Find the resort’s phone number yourself. Don’t use one from a message.',
  'Money goes through the resort’s transfer office, or a lawyer you chose. Not to a person you met here.',
  'Ask to see the latest levy statement and the paper that shows what they own.',
  'Someone in a hurry, or with a price that’s too good, is a reason to stop.',
  'Never give anyone a PIN, a one-time code or a photo of your bank card.',
];
