// Usernames: everyone has one, and no two people can have the same one or one that only looks the
// same. "Thandi", "thandi_" and "th4ndi" all count as one name. Only this phone can be checked for
// now: once there is an online service, it has to apply exactly the same rule for everybody.
import { isProtected } from '@/constants/species';
import { SAMPLE_PEOPLE } from '@/lib/sample-people';
import { createStore } from '@/lib/store';

export const LONGEST = 20;
type Owner = { id: string; name: string; username?: string };

// Names people had before. Nobody else can take them, so nobody can pretend to be someone who left.
const retired = createStore<{ name: string; by: string }[]>('old-names', [], true);
export const retire = (name: string | undefined, by: string) => {
  if (name) retired.set((old) => [...old.filter((one) => one.name !== name), { name, by }]);
};

const RESERVED = 'admin administrator support help helpdesk official moderator staff team system kruger krugerpark krugernationalpark krugersightings sanparks sanpark bubiso bubisogroup ranger rangers police security payments anonymous everyone someone nobody you'.split(' ');

// What a name looks like at a glance: no dots or lines, and look-alike signs are the same sign.
const LOOKS: Record<string, string> = { '0': 'o', '1': 'i', l: 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b' };
export const looks = (name: string) =>
  name
    .toLowerCase()
    .replace(/[._]/g, '')
    .replace(/rn/g, 'm')
    .replace(/vv/g, 'w')
    .replace(/[01l34578]/g, (sign) => LOOKS[sign]);

// While someone types: small letters, no spaces, nothing that isn't allowed.
export const cleaned = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, LONGEST);

// Why this name can't be used, or nothing when it can. `me` may keep or go back to their own.
export function troubleWith(name: string, everyone: Owner[], me?: string): string | undefined {
  if (name.length < 3) return 'At least 3 letters or numbers';
  if (!/[a-z]/.test(name)) return 'Use at least one letter';
  if (/^[._]|[._]$|[._]{2}/.test(name)) return 'Dots and lines can only stand between letters';
  if (isProtected(name.replace(/[._]/g, ' '))) return 'Please choose another word, to keep rhinos and pangolins safe';
  const look = looks(name);
  if (RESERVED.some((one) => looks(one) === look)) return 'This name is kept for the app itself';
  const taken =
    [...everyone, ...SAMPLE_PEOPLE].some((one) => one.id !== me && looks(one.username ?? one.name) === look) ||
    retired.get().some((one) => one.by !== me && looks(one.name) === look);
  return taken ? 'Someone has this name, or one that looks the same' : undefined;
}

// A few free names that look like what someone wanted.
export function ideasFor(name: string, everyone: Owner[], me?: string) {
  const start = (cleaned(name).replace(/^[._]+|[._]+$/g, '') || 'bush').slice(0, 13);
  return ['_bush', '.safari', '26', '.drives', '.wild', '.afield']
    .map((end) => start + end)
    .filter((one) => !troubleWith(one, everyone, me))
    .slice(0, 3);
}

// Accounts from before there were usernames get a free one made from their name.
export function withUsernames<T extends Owner>(list: T[]): T[] {
  if (list.every((one) => one.username)) return list;
  const done = [...list];
  list.forEach((one, i) => {
    if (one.username) return;
    const base = cleaned(one.name).replace(/^[._]+|[._]+$/g, '').replace(/[._]{2,}/g, '.') || 'visitor';
    let username = base;
    const others = done.filter((other) => other !== done[i]);
    for (let n = 2; troubleWith(username, others.filter((other) => other.username), one.id); n++) username = `${base.slice(0, LONGEST - 4)}${n}`;
    done[i] = { ...one, username };
  });
  return done;
}
