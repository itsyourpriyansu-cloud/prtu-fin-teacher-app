import { createAvatar } from '@dicebear/core';
import { personas } from '@dicebear/collection';

/**
 * PRTU Welfare Open-Source Avatar Engine (DiceBear · Draftbit Personas — CC BY 4.0)
 * Generates deterministic, warm, editorial portrait SVGs 100% locally (zero external URLs)
 * for all 60+ Telangana government school teachers.
 */

const WARM_EDITORIAL_BG = [
  'efe3de',
  'ece6df',
  'e3ece8',
  'e7e5f4',
  'f2e4eb',
  'f4ece4',
  'efe8dc',
  'e6ebf0',
];

const SOUTH_ASIAN_SKIN_TONES = ['b16a5b', '92594b', 'd78774', 'c98276', 'a36652'];
const HAIR_COLORS = ['2c1b18', '1c1917', '362c47', '4a312c'];
const CLOTHING_COLORS = ['000505', 'ff7800', '2c5e4f', '5c4738', '3f3570', '7a3e2e', '354b63'];

const FEMALE_NAMES = /\b(sunitha|lakshmi|anitha|kavitha|padma|devi|rani|latha|saritha|sujatha|padmaja|swathi|jyothi|madhavi|vanitha|geetha|swapna|rekha|usha|shobha|radha|meena|sravani|divya|priya|sneha|revathi|kalyani|bhavani|sailaja)\b/i;

const svgCache = new Map<string, string>();
const dataUriCache = new Map<string, string>();

function buildOptions(seed: string, size: number) {
  const isFemale = FEMALE_NAMES.test(seed);
  return {
    seed,
    size,
    radius: 50,
    backgroundColor: WARM_EDITORIAL_BG,
    skinColor: SOUTH_ASIAN_SKIN_TONES,
    hairColor: HAIR_COLORS,
    clothingColor: CLOTHING_COLORS,
    eyes: ['open', 'happy', 'glasses'] as ('open' | 'happy' | 'glasses')[],
    mouth: ['smile', 'bigSmile'] as ('smile' | 'bigSmile')[],
    hair: isFemale
      ? (['long', 'bobCut', 'bobBangs', 'extraLong'] as ('long' | 'bobCut' | 'bobBangs' | 'extraLong')[])
      : (['shortCombover', 'shortComboverChops', 'curly', 'fade'] as ('shortCombover' | 'shortComboverChops' | 'curly' | 'fade')[]),
    facialHairProbability: isFemale ? 0 : 25,
  };
}

/** Returns raw inline SVG markup for a deterministic open-source teacher avatar. */
export function getTeacherAvatarSvg(seed: string, size = 128): string {
  const key = `${seed}:${size}`;
  const cached = svgCache.get(key);
  if (cached) return cached;
  const svg = createAvatar(personas, buildOptions(seed, size)).toString();
  svgCache.set(key, svg);
  return svg;
}

/** Returns a ready-to-use `data:image/svg+xml;utf8,...` URI for `<img src={...} />`. */
export function getTeacherAvatarUrl(seed: string, size = 128): string {
  const key = `${seed}:${size}`;
  const cached = dataUriCache.get(key);
  if (cached) return cached;
  const uri = createAvatar(personas, buildOptions(seed, size)).toDataUri();
  dataUriCache.set(key, uri);
  return uri;
}
