/**
 * Verified local visual assets in `public/` + Open-Source Avatar Engine (`src/lib/avatar.ts`).
 * Zero external image URLs — works 100% offline in Vite dev & production builds.
 */
import { getTeacherAvatarUrl } from './lib/avatar';

export const BRAND_LOGO = '/prtu-logo.svg';

/**
 * Open-source DiceBear Personas SVG avatars (MIT / CC BY 4.0) pre-generated for featured teachers.
 * For any of the 60+ seeded teachers, call `getTeacherAvatar(idOrName)` below to get a deterministic
 * local open-source avatar data URI via `@dicebear/core` + `@dicebear/collection`.
 */
export const OPEN_SOURCE_AVATARS = {
  M001: '/images/avatars/open-source/ravi-kumar.svg',      // Ravi Kumar — Admin
  M002: '/images/avatars/open-source/srinivas-rao.svg',    // Srinivas Rao — President
  M003: '/images/avatars/open-source/lakshmi-devi.svg',    // Lakshmi Devi — Secretary
  M004: '/images/avatars/open-source/venkatesh-goud.svg',  // Venkatesh Goud — Treasurer
  M005: '/images/avatars/open-source/anitha-reddy.svg',    // Anitha Reddy — Committee
  M006: '/images/avatars/open-source/prakash-naidu.svg',   // Prakash Naidu — Committee
  M007: '/images/avatars/open-source/sunitha-sharma.svg',  // Sunitha Sharma — Active Member
  M008: '/images/avatars/open-source/arjun-varma.svg',     // Arjun Varma — Inactive Member · 5 mo
  padma: '/images/avatars/open-source/padma-k.svg',        // K. Padma — Case #1009 Applicant
  kavitha: '/images/avatars/open-source/kavitha-m.svg',    // M. Kavitha — Case #1007 Applicant
  ramesh: '/images/avatars/open-source/ramesh-babu.svg',   // Ramesh Babu — Case #1005 Applicant
  suresh: '/images/avatars/open-source/suresh-b.svg',      // B. Suresh — Case #1008 Applicant
} as const;

/** Optional photorealistic local portraits in `public/images/avatars/`. */
export const PHOTO_AVATARS: Record<string, string> = {
  M001: '/images/avatars/ravi-kumar.jpg',
  M002: '/images/avatars/srinivas-rao.jpg',
  M003: '/images/avatars/lakshmi-devi.jpg',
  M004: '/images/avatars/venkatesh-goud.jpg',
  M005: '/images/avatars/anitha-reddy.jpg',
  M006: '/images/avatars/prakash-naidu.jpg',
  M007: '/images/avatars/sunitha-sharma.jpg',
  M008: '/images/avatars/arjun-varma.jpg',
  'M. Kavitha': '/images/avatars/kavitha-m.jpg',
  'K. Padma': '/images/avatars/padma-k.jpg',
  'Ramesh Babu': '/images/avatars/ramesh-babu.jpg',
};

const OPEN_SOURCE_BY_NAME: Record<string, string> = {
  'B. Suresh': '/images/avatars/open-source/suresh-b.svg',
  'K. Ramesh': '/images/avatars/open-source/k-ramesh.svg',
};

/** Universal teacher avatar resolver — photorealistic for featured teachers, deterministic DiceBear Personas for all 60+ members. */
export function resolveTeacherAvatar(id: string, name: string, size = 128): string {
  return PHOTO_AVATARS[id] ?? PHOTO_AVATARS[name] ?? OPEN_SOURCE_BY_NAME[name] ?? getTeacherAvatarUrl(name, size);
}

/** Universal open-source teacher avatar resolver — works for ALL 60+ members anywhere in the app. */
export function getTeacherAvatar(nameOrSeed: string, size = 128): string {
  return getTeacherAvatarUrl(nameOrSeed, size);
}

/** Pre-attached local documentary proofs for seeded welfare cases. */
export const CASE_DOCS = {
  handoverProof: '/images/docs/handover-proof.jpg',
  hospitalEstimate: '/images/docs/hospital-estimate.svg',
  educationFeeReceipt: '/images/docs/education-fee-receipt.svg',
  accidentDischarge: '/images/docs/accident-discharge.svg',
} as const;
