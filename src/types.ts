export type Role = 'admin' | 'president' | 'secretary' | 'treasurer' | 'committee' | 'member';

export interface Member {
  id: string;
  name: string;
  phone: string;
  school: string;
  district: string;
  role: Role;
  joined: string; // YYYY-MM, first month a subscription is due
}

export interface LedgerEntry {
  id: string;
  at: string; // ISO
  type: 'opening' | 'subscription' | 'disbursement';
  amount: number; // + credit, - debit
  memberId?: string;
  month?: string; // subscription month YYYY-MM
  caseId?: string;
  ref?: string;
  note: string;
  by?: string;
}

export type Vote = 'yes' | 'no' | 'na';

export interface Poll {
  round: number;
  openedAt: string;
  endsAt: string;
  votes: Record<string, Vote>; // memberId -> vote; only tallies are shown in the UI
  result?: { yes: number; no: number; na: number; passed: boolean; closedAt: string };
}

export interface Doc {
  id: string;
  name: string;
  kind: 'request' | 'evidence' | 'handover';
  img?: string; // compressed data URL for images
  at: string;
  by: string;
}

export type CaseStatus =
  | 'submitted' // Case Master: waiting for President / Secretary to send to poll
  | 'polling'
  | 'review' // poll failed: management will look into it
  | 'evidence' // management asked applicant for supporting evidence
  | 'sanction' // poll passed: President + Secretary approve disbursement
  | 'disbursement' // Treasurer to release funds
  | 'handover' // Team hands over money and captures moments
  | 'closed';

export type Category = 'medical' | 'accident' | 'death' | 'education' | 'marriage' | 'calamity' | 'other';

export interface Case {
  id: string;
  no: number;
  memberId: string;
  title: string;
  category: Category;
  beneficiary: string;
  relation: string;
  amount: number;
  description: string;
  createdAt: string;
  status: CaseStatus;
  closedAs?: 'completed' | 'rejected' | 'no_evidence';
  polls: Poll[];
  sanction: { president?: string; secretary?: string };
  payout?: { mode: string; ref: string; at: string; by: string };
  handover?: { note: string; at: string; by: string };
  docs: Doc[];
  history: { at: string; by: string; text: string }[];
}

export interface FundSettings {
  fee: number;         // ₹ per month
  activeAfter: number; // continuous paid months before a member becomes active
  caseMin: number;     // ₹ minimum case amount
  caseCap: number;     // ₹ maximum case amount
  pollDays: number;    // days a poll stays open
}

export type NotificationCategory = 'dues' | 'polls' | 'cases';

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  kind: 'action' | 'update';
  tone: 'accent' | 'warning' | 'success' | 'error' | 'neutral';
  title: string;
  description: string;
  href: string;
  at: string; // ISO
}

export type ThemeMode = 'light' | 'dark' | 'system';

export type TextScale = 'standard' | 'large' | 'xlarge';

export interface NotificationPrefs {
  polls: boolean;
  dues: boolean;
  cases: boolean;
  toasts: boolean;
}

export interface DB {
  version: 1;
  seq: number;
  settings: FundSettings;
  members: Member[];
  ledger: LedgerEntry[];
  cases: Case[];
}
