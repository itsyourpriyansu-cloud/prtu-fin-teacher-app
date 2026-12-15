import type {Role} from './types';

/** Fixed 6-digit OTP accepted by the client demo phone login flow. */
export const DEMO_OTP = '123456';

export interface DemoAccountSpec {
  id: string;
  phone: string;
  name: string;
  role: Role;
  district: string;
  school: string;
  tenure: number;
  hint: string;
}

/**
 * Primary demo accounts with memorable Indian mobile numbers (+91 98480 00001 – 00008)
 * covering every PRTU Welfare governance role plus Active and Non-active teacher states.
 */
export const DEMO_ACCOUNTS: readonly DemoAccountSpec[] = [
  {
    id: 'm1',
    phone: '9848000001',
    name: 'Ravi Kumar',
    role: 'admin',
    district: 'Hyderabad',
    school: 'ZPHS Malakpet',
    tenure: 34,
    hint: 'Fund settings, add members, set roles & simulate votes',
  },
  {
    id: 'm2',
    phone: '9848000002',
    name: 'Srinivas Rao',
    role: 'president',
    district: 'Hanamkonda',
    school: 'Govt HS Kazipet',
    tenure: 36,
    hint: 'Approve polls, sanction & close polls',
  },
  {
    id: 'm3',
    phone: '9848000003',
    name: 'Lakshmi Devi',
    role: 'secretary',
    district: 'Karimnagar',
    school: 'ZPHS Karimnagar',
    tenure: 36,
    hint: 'Approve polls, co-sanction & review cases',
  },
  {
    id: 'm4',
    phone: '9848000004',
    name: 'Venkatesh Goud',
    role: 'treasurer',
    district: 'Nalgonda',
    school: 'MPUPS Miryalaguda',
    tenure: 30,
    hint: 'Disburse funds & record member dues',
  },
  {
    id: 'm5',
    phone: '9848000005',
    name: 'Anitha Reddy',
    role: 'committee',
    district: 'Khammam',
    school: 'ZPHS Wyra',
    tenure: 28,
    hint: 'Review failed polls & capture handover photos',
  },
  {
    id: 'm6',
    phone: '9848000006',
    name: 'Prakash Naidu',
    role: 'committee',
    district: 'Warangal',
    school: 'TSMS Parkal',
    tenure: 26,
    hint: 'Committee review & field handover verification',
  },
  {
    id: 'm7',
    phone: '9848000007',
    name: 'Sunitha Sharma',
    role: 'member',
    district: 'Siddipet',
    school: 'MPPS Gajwel',
    tenure: 20,
    hint: 'Active teacher — vote on polls & raise welfare cases',
  },
  {
    id: 'm8',
    phone: '9848000008',
    name: 'Arjun Varma',
    role: 'member',
    district: 'Suryapet',
    school: 'ZPHS Kodad',
    tenure: 5,
    hint: 'Non-active teacher (5 mo) — preview eligibility guardrails',
  },
] as const;

export const DEMO_PHONE_BY_ID: Record<string, string> = Object.fromEntries(
  DEMO_ACCOUNTS.map((a) => [a.id, a.phone]),
);

/** Strips spaces/dashes and optional +91 prefix to return up to 10 local mobile digits. */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(0, 10);
}

/** Formats a 10-digit Indian mobile number as "+91 98480 00001". */
export function formatPhone(phone: string): string {
  const d = normalizePhone(phone);
  if (d.length !== 10) return phone;
  return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
}
