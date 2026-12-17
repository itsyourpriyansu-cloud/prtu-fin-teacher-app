import {seed} from './seed';

const FEMALE_FIRST_NAMES = new Set([
  'lakshmi', 'anitha', 'sunitha', 'madhavi', 'padma', 'swapna', 'kavitha', 'rajini',
  'jyothi', 'vani', 'sridevi', 'hemalatha', 'bhavani', 'uma', 'sravani', 'rekha',
  'lalitha', 'sandhya', 'sujatha', 'sravya', 'kamala', 'priya', 'ananya', 'divya',
  'swathi', 'deepika', 'sita', 'geetha', 'radha', 'sarada', 'vasantha', 'kalyani',
]);

// Portraits in public/images/avatars (Untitled UI avatar library, see CREDITS.md there).
const POOL = {m: 34, f: 32} as const;
type Pool = keyof typeof POOL;

const poolOf = (name: string): Pool =>
  FEMALE_FIRST_NAMES.has(name.trim().split(/\s+/)[0]?.toLowerCase() ?? '') ? 'f' : 'm';
const file = (g: Pool, i: number) => `/images/avatars/${g}${String((i % POOL[g]) + 1).padStart(2, '0')}.webp`;
const keyOf = (name: string, id?: string) => `${id ?? ''}:${name.trim().toLowerCase()}`;

// Seeded members get distinct portraits in seed order (seed names are deterministic).
const SEEDED = new Map<string, string>();
{
  const next = {m: 0, f: 0};
  for (const m of seed().members) {
    const g = poolOf(m.name);
    SEEDED.set(keyOf(m.name, m.id), file(g, next[g]++));
  }
}

/** Photo portrait URL for a member: unique for seeded members, a stable pick for anyone added later. */
export function memberAvatarUri(name: string, id?: string): string {
  const key = keyOf(name, id);
  const hit = SEEDED.get(key);
  if (hit) return hit;
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return file(poolOf(name), h);
}
