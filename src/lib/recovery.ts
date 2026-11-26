import { getRandomBytes } from 'expo-crypto';

// Letters and digits that can't be confused when read aloud or copied by hand (no 0/O, 1/I).
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_RE = /^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){3}$/;

/** A new random recovery code like ABCD-7K2P-9XQM-4RTW (80 bits of randomness). */
export function newRecoveryCode(): string {
  const bytes = getRandomBytes(16);
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
  return [0, 4, 8, 12].map((i) => chars.slice(i, i + 4)).join('-');
}

/** Cleans what the user typed (case, spaces, missing dashes). Returns null if it can't be a code. */
export function normalizeRecoveryCode(input: string): string | null {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (raw.length !== 16) return null;
  const code = [0, 4, 8, 12].map((i) => raw.slice(i, i + 4)).join('-');
  return CODE_RE.test(code) ? code : null;
}

/** The internal login name for a code. Nothing is ever sent to this address. */
export function recoveryLogin(code: string): string {
  return `${code.slice(0, 9).replace('-', '').toLowerCase()}@restore.bilghayb.app`;
}
