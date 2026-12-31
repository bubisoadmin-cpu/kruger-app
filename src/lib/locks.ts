// The passwords of the accounts on this phone. The password itself is never kept: only a scrambled
// form that can't be turned back. It keeps other people who hold the phone out of an account; it
// does not hide the files on the phone itself. An online service will check passwords on its own side.
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';

import { createStore } from '@/lib/store';

type Secret = { salt: string; made: string; rounds: number };
type Lock = { password: Secret; code: Secret };
const locks = createStore<Record<string, Lock>>('locks', {}, true);

export const SHORTEST = 8;
export const troubleWithPassword = (password: string, username: string) =>
  password.length < SHORTEST ? `At least ${SHORTEST} letters, numbers or signs` : password.toLowerCase().includes(username) && username ? 'Don’t use your username in it' : /^(.)\1+$|^(12345678|password|qwertyui)/i.test(password) ? 'That one is too easy to guess' : undefined;

const ROUNDS = 3000; // about a third of a second on a slow phone
function randomText(length: number, signs: string) {
  const values = new Uint32Array(length);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(values);
  else values.forEach((_, i) => (values[i] = Math.floor(Math.random() * 2 ** 32)));
  return [...values].map((value) => signs[value % signs.length]).join('');
}
const scramble = async (text: string, salt: string, rounds: number) => bytesToHex(await pbkdf2Async(sha256, text.normalize('NFKC'), salt, { c: rounds, dkLen: 32, asyncTick: 12 }));
async function secretOf(text: string): Promise<Secret> {
  const salt = randomText(16, 'abcdefghijklmnopqrstuvwxyz0123456789');
  return { salt, rounds: ROUNDS, made: await scramble(text, salt, ROUNDS) };
}
const fits = async (secret: Secret, text: string) => (await scramble(text, secret.salt, secret.rounds)) === secret.made;

export const useHasPassword = (id = '') => Boolean(locks.use()[id]);
export async function hasPassword(id: string) {
  await locks.settled();
  return Boolean(locks.get()[id]);
}

// Five wrong tries, then a short wait, a longer one each time.
const tries = new Map<string, { wrong: number; until: number }>();
export function waitFor(id: string, now = Date.now()) {
  return Math.max(0, Math.ceil(((tries.get(id)?.until ?? 0) - now) / 1000));
}
async function checked(id: string, right: Promise<boolean>) {
  const good = await right;
  if (good) tries.delete(id);
  else {
    const wrong = (tries.get(id)?.wrong ?? 0) + 1;
    tries.set(id, { wrong, until: wrong % 5 ? 0 : Date.now() + 30000 * (wrong / 5) });
  }
  return good;
}
export const isPassword = async (id: string, password: string) => {
  await locks.settled();
  const lock = locks.get()[id];
  return lock ? checked(id, fits(lock.password, password)) : false;
};
const plain = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const isCode = async (id: string, code: string) => {
  await locks.settled();
  const lock = locks.get()[id];
  return lock ? checked(id, fits(lock.code, plain(code))) : false;
};

// Sets a password. Gives back a new code to write down, for when the password is forgotten.
export async function setPassword(id: string, password: string) {
  const code = randomText(8, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'); // no signs that look like another
  const lock = { password: await secretOf(password), code: await secretOf(code) };
  locks.set((old) => ({ ...old, [id]: lock }));
  await locks.settled();
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}
export const forgetLock = (id: string) => locks.set(({ [id]: _, ...rest }) => rest);
