import type { FundSettings, Role } from './types';

export const DEMO_OTP = '123456';

export const DEFAULT_SETTINGS: FundSettings = {
  monthlyFee: 100,
  activeMonthsRequired: 12,
  minCaseAmount: 1000,
  maxCaseAmount: 100000,
  pollDays: 3,
};

export const SETTINGS_BOUNDS = {
  monthlyFee: [10, 10000],
  activeMonthsRequired: [1, 36],
  minCaseAmount: [100, 1000000],
  maxCaseAmount: [100, 5000000], // lower bound is minCaseAmount at runtime
  pollDays: [1, 30],
} as const;

export interface DemoAccount {
  mobile: string;
  name: string;
  role: Role;
  district: string;
  label: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { mobile: '9848000001', name: 'Ravi Kumar', role: 'Admin', district: 'Hyderabad', label: 'Admin' },
  { mobile: '9848000002', name: 'Srinivas Rao', role: 'President', district: 'Hanamkonda', label: 'President' },
  { mobile: '9848000003', name: 'Lakshmi Devi', role: 'Secretary', district: 'Karimnagar', label: 'Secretary' },
  { mobile: '9848000004', name: 'Venkatesh Goud', role: 'Treasurer', district: 'Nalgonda', label: 'Treasurer' },
  { mobile: '9848000005', name: 'Anitha Reddy', role: 'Committee', district: 'Khammam', label: 'Committee' },
  { mobile: '9848000006', name: 'Prakash Naidu', role: 'Committee', district: 'Warangal', label: 'Committee' },
  { mobile: '9848000007', name: 'Sunitha Sharma', role: 'Member', district: 'Siddipet', label: 'Active Member' },
  { mobile: '9848000008', name: 'Arjun Varma', role: 'Member', district: 'Suryapet', label: 'Inactive Member · 5 mo' },
];

export const TELANGANA_DISTRICTS = [
  'Adilabad', 'Bhadradri Kothagudem', 'Hanamkonda', 'Hyderabad', 'Jagtial', 'Jangaon', 'Jayashankar Bhupalpally',
  'Jogulamba Gadwal', 'Kamareddy', 'Karimnagar', 'Khammam', 'Kumuram Bheem Asifabad', 'Mahabubabad', 'Mahabubnagar',
  'Mancherial', 'Medak', 'Medchal–Malkajgiri', 'Mulugu', 'Nagarkurnool', 'Nalgonda', 'Narayanpet', 'Nirmal',
  'Nizamabad', 'Peddapalli', 'Rajanna Sircilla', 'Rangareddy', 'Sangareddy', 'Siddipet', 'Suryapet', 'Vikarabad',
  'Wanaparthy', 'Warangal', 'Yadadri Bhuvanagiri',
];

/** Accepts +91 98480 00007, 098480-00007, 9848000007 … returns 10 digits or null. */
export function normalizeMobile(input: string): string | null {
  let d = input.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

export const formatMobile = (m: string) => `+91 ${m.slice(0, 5)} ${m.slice(5)}`;

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
export const rupees = (n: number) => `${n < 0 ? '-' : ''}₹${inr.format(Math.abs(Math.round(n)))}`;
export const signedRupees = (n: number) => `${n >= 0 ? '+' : '-'}₹${inr.format(Math.abs(Math.round(n)))}`;
