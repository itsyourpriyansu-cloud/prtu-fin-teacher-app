import {createAvatar} from '@dicebear/core';
import {personas} from '@dicebear/collection';

const FEMALE_FIRST_NAMES = new Set([
  'lakshmi', 'anitha', 'sunitha', 'madhavi', 'padma', 'swapna', 'kavitha', 'rajini',
  'jyothi', 'vani', 'sridevi', 'hemalatha', 'bhavani', 'uma', 'sravani', 'rekha',
  'lalitha', 'sandhya', 'sujatha', 'sravya', 'kamala', 'priya', 'ananya', 'divya',
  'swathi', 'deepika', 'sita', 'geetha', 'radha', 'sarada', 'vasantha', 'kalyani',
]);

const SKIN_TONES = ['e5a07e', 'd78774', 'b16a5b', '92594b', 'eeb4a4'];
const HAIR_TONES = ['1b1b24', '2c1f1a', '3b2820', '4a352a'];
const CLOTHING_TONES = ['4f46e5', '059669', 'd97706', 'e11d48', '0284c7', '7c3aed', '0d9488', 'db2777'];
const BACKDROP_TONES = ['c7d2fe', 'a7f3d0', 'fde68a', 'fbcfe8', 'bae6fd', 'ddd6fe', 'fed7aa', '99f6e4'];

const FEMALE_HAIR = ['long', 'extraLong', 'straightBun', 'curlyBun', 'bobCut', 'bobBangs', 'curly'] as const;
const MALE_HAIR = ['shortCombover', 'shortComboverChops', 'fade', 'buzzcut', 'curly', 'balding'] as const;
const MALE_FACIAL_HAIR = ['beardMustache', 'walrus', 'goatee', 'shadow'] as const;

const cache = new Map<string, string>();

/**
 * Generates a unique, deterministic, offline-ready open-source illustrated portrait
 * (DiceBear Personas, CC BY 4.0) for each individual member.
 */
export function memberAvatarUri(name: string, id?: string): string {
  const seed = `${id ?? ''}:${name.trim().toLowerCase()}`;
  const hit = cache.get(seed);
  if (hit) return hit;

  const firstName = name.trim().split(/\s+/)[0]?.toLowerCase() ?? '';
  const isFemale = FEMALE_FIRST_NAMES.has(firstName);

  const uri = createAvatar(personas, {
    seed,
    size: 128,
    scale: 95,
    backgroundColor: BACKDROP_TONES,
    backgroundType: ['gradientLinear'],
    skinColor: SKIN_TONES,
    hairColor: HAIR_TONES,
    clothingColor: CLOTHING_TONES,
    eyes: ['open', 'glasses', 'happy', 'wink'],
    mouth: ['smile', 'bigSmile', 'smirk'],
    nose: ['mediumRound', 'smallRound'],
    body: ['rounded', 'squared', 'checkered'],
    hair: isFemale ? [...FEMALE_HAIR] : [...MALE_HAIR],
    facialHair: isFemale ? [] : [...MALE_FACIAL_HAIR],
    facialHairProbability: isFemale ? 0 : 45,
  }).toDataUri();

  cache.set(seed, uri);
  return uri;
}
