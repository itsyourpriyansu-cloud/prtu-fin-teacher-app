export type Role = 'Admin' | 'President' | 'Secretary' | 'Treasurer' | 'Committee' | 'Member';

/** Stage 1–8 of the case lifecycle. */
export type Stage =
  | 'awaiting_approval' // 1
  | 'voting' // 2
  | 'review' // 3
  | 'evidence' // 4
  | 'sanction' // 5
  | 'disbursement' // 6
  | 'handover' // 7
  | 'closed'; // 8

export type Outcome = 'rejected' | 'no_evidence' | 'completed';
export type Category = 'Medical' | 'Accident' | 'Death / Funeral' | 'Education' | 'Marriage' | 'Natural calamity' | 'Other';
export type VoteChoice = 'yes' | 'no' | 'na';
export type Month = string; // YYYY-MM

export interface FundSettings {
  monthlyFee: number;
  activeMonthsRequired: number;
  minCaseAmount: number;
  maxCaseAmount: number;
  pollDays: number;
}

export interface Member {
  id: string;
  name: string;
  mobile: string; // 10 digits
  school: string;
  district: string;
  role: Role;
  joiningMonth: Month;
}

export interface LedgerEntry {
  id: string;
  timestamp: number;
  type: 'opening' | 'subscription' | 'disbursement';
  amount: number; // + inflow, - outflow
  memberId?: string;
  monthPaid?: Month;
  caseId?: string;
  mode?: string;
  reference?: string;
  note?: string;
  recordedBy?: string;
}

export interface Poll {
  round: number;
  openedAt: number;
  closesAt: number;
  votes: Record<string, VoteChoice>;
  closedAt?: number;
  passed?: boolean;
}

export interface CaseDocument {
  id: string;
  name: string;
  dataUrl: string;
  addedAt: number;
  addedBy: string;
}

export interface HistoryLine {
  at: number;
  by: string;
  text: string;
}

export interface Signature {
  by: string;
  at: number;
}

export interface WelfareCase {
  id: string;
  caseNumber: number;
  applicantId: string;
  title: string;
  category: Category;
  beneficiary: string;
  relation: string;
  amount: number;
  description: string;
  createdAt: number;
  status: Stage;
  closingOutcome?: Outcome;
  closingReason?: string;
  polls: Poll[];
  sanction: { president?: Signature; secretary?: Signature };
  payout?: { mode: string; reference: string; at: number; by: string; ledgerId: string };
  handover?: { notes: string; photos: CaseDocument[]; at: number; by: string };
  documents: CaseDocument[];
  evidenceRequest?: string;
  history: HistoryLine[];
}

export interface DB {
  settings: FundSettings;
  members: Member[];
  ledger: LedgerEntry[];
  cases: WelfareCase[];
  seq: number;
}

export interface NewDoc {
  name: string;
  dataUrl: string;
}

/** Case actions carry the status the actor saw, for the "case has moved on" check. */
type CaseRef = { caseId: string; expectedStatus: Stage };

export type Action =
  | { type: 'pay'; memberId: string; months: Month[]; mode: string; reference?: string }
  | { type: 'addMember'; name: string; mobile: string; school: string; district: string; role: Role }
  | { type: 'setRole'; memberId: string; role: Role }
  | {
      type: 'createCase';
      category: Category;
      title: string;
      beneficiary: string;
      relation: string;
      amount: number;
      description: string;
      documents: NewDoc[];
    }
  | ({ type: 'approve'; note?: string } & CaseRef)
  | ({ type: 'reject'; reason: string } & CaseRef)
  | ({ type: 'vote'; choice: VoteChoice } & CaseRef)
  | ({ type: 'closePoll' } & CaseRef)
  | ({ type: 'requestEvidence'; message: string } & CaseRef)
  | ({ type: 'closeNoEvidence'; reason: string } & CaseRef)
  | ({ type: 'submitEvidence'; documents: NewDoc[]; note: string } & CaseRef)
  | ({ type: 'sanction' } & CaseRef)
  | ({ type: 'disburse'; mode: string; reference: string } & CaseRef)
  | ({ type: 'handover'; notes: string; photos: NewDoc[] } & CaseRef)
  | ({ type: 'simulateVotes'; count?: number } & CaseRef)
  | { type: 'updateSettings'; settings: FundSettings }
  | { type: 'expirePolls' };

export type ThemeMode = 'light' | 'dark' | 'system';
export type TextScale = 'standard' | 'large' | 'extra-large';
export interface NotifPrefs {
  polls: boolean;
  dues: boolean;
  cases: boolean;
  toasts: boolean;
}

export type TaskKind = 'dues' | 'vote' | 'approve' | 'review' | 'evidence' | 'sanction' | 'disburse' | 'handover';
export interface Task {
  id: string;
  kind: TaskKind;
  caseId?: string;
  title: string;
  subtitle: string;
  cta: string;
  at: number;
}

export interface Notification {
  id: string;
  group: 'action' | 'update';
  topic: 'polls' | 'dues' | 'cases';
  title: string;
  subtitle: string;
  at: number;
  cta?: string;
  task?: Task;
  caseId?: string;
  tone?: 'good' | 'bad' | 'neutral';
}
