import { SETTINGS_BOUNDS, TELANGANA_DISTRICTS, normalizeMobile, rupees } from './demoConfig';
import type {
  Action, Category, CaseDocument, DB, LedgerEntry, Member, Month, NewDoc, Notification, Poll, Role, Stage, Task,
  VoteChoice, WelfareCase,
} from './types';

export class DomainError extends Error {}
const fail = (msg: string): never => {
  throw new DomainError(msg);
};
export const MOVED_ON = 'This case has moved on';

/* ───────────── Constants ───────────── */

export const ROLES: Role[] = ['Admin', 'President', 'Secretary', 'Treasurer', 'Committee', 'Member'];
export const CATEGORIES: Category[] = ['Medical', 'Accident', 'Death / Funeral', 'Education', 'Marriage', 'Natural calamity', 'Other'];
export const SELF_PAY_MODES = ['UPI (GPay / PhonePe)', 'NetBanking / IMPS', 'Bank Transfer'];
export const OFFICIAL_PAY_MODES = ['UPI', 'Bank Transfer', 'Cash · Receipt', 'Cheque'];
export const PAYOUT_MODES = ['Bank Transfer', 'UPI', 'Cheque', 'Cash'];
export const STAGE_ORDER: Stage[] = ['awaiting_approval', 'voting', 'review', 'evidence', 'sanction', 'disbursement', 'handover', 'closed'];
const DAY = 86_400_000;

export const isOfficial = (r: Role) => r !== 'Member';
export const isOfficeBearer = (r: Role) => r === 'President' || r === 'Secretary';
export const isManagement = (r: Role) => isOfficeBearer(r) || r === 'Committee';
export const canRecordDues = (r: Role) => r === 'Admin' || r === 'Treasurer';
/** Officials-only phone visibility. */
export const canSeePhones = isOfficial;
/** Poll tallies are private to the Admin. */
export const canSeeTally = (r: Role) => r === 'Admin';

/* ───────────── Months & time ───────────── */

export const monthOf = (ts: number): Month => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
export const addMonths = (m: Month, n: number): Month => {
  const [y, mo] = m.split('-').map(Number);
  const t = y * 12 + (mo - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
};
export const monthRange = (from: Month, to: Month): Month[] => {
  const out: Month[] = [];
  for (let m = from; m <= to; m = addMonths(m, 1)) out.push(m);
  return out;
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthShort = (m: Month) => MONTHS[Number(m.slice(5)) - 1];
export const monthLabel = (m: Month) => `${monthShort(m)} ${m.slice(0, 4)}`;
export const monthStart = (m: Month) => new Date(Number(m.slice(0, 4)), Number(m.slice(5)) - 1, 1).getTime();

export function timeLeft(ms: number): string {
  if (ms <= 0) return 'closing';
  const d = Math.floor(ms / DAY);
  const h = Math.floor((ms % DAY) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${Math.max(m, 1)}m`;
}

export function relTime(ts: number, now: number): string {
  const diff = now - ts;
  if (diff < 60_000) return 'Just now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < DAY) return `${Math.floor(diff / 3_600_000)}h ago`;
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)}d ago`;
  return dateLabel(ts);
}

export const dateLabel = (ts: number) => `${new Date(ts).getDate()} ${MONTHS[new Date(ts).getMonth()]}`;

/** "Today, 10:14 AM" · "Yesterday" · "16 Dec" */
export function dayLabel(ts: number, now: number): string {
  const d = new Date(ts);
  const startToday = new Date(now).setHours(0, 0, 0, 0);
  if (ts >= startToday) return `Today, ${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()}`;
  if (ts >= startToday - DAY) return 'Yesterday';
  return d.getFullYear() === new Date(now).getFullYear() ? dateLabel(ts) : `${dateLabel(ts)} ${d.getFullYear()}`;
}

export const dateTimeLabel = (ts: number) =>
  new Date(ts).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });

/* ───────────── Money & members ───────────── */

export const fundBalance = (db: DB) => db.ledger.reduce((s, e) => s + e.amount, 0);

export function monthFlows(db: DB, m: Month) {
  let inflow = 0;
  let outflow = 0;
  for (const e of db.ledger) {
    if (e.type === 'opening' || monthOf(e.timestamp) !== m) continue;
    if (e.amount > 0) inflow += e.amount;
    else outflow -= e.amount;
  }
  return { inflow, outflow };
}

export const memberById = (db: DB, id: string) => db.members.find((m) => m.id === id);
export const caseById = (db: DB, id: string) => db.cases.find((c) => c.id === id);

export function paidMonths(db: DB, memberId: string): Set<Month> {
  const s = new Set<Month>();
  for (const e of db.ledger) if (e.type === 'subscription' && e.memberId === memberId && e.monthPaid) s.add(e.monthPaid);
  return s;
}

export interface MemberStatus {
  streak: number;
  active: boolean;
  unpaid: Month[]; // joining → current, oldest first
  missed: Month[]; // unpaid before current month (gaps)
  currentDue: boolean; // grace month unpaid
  totalPaid: number;
  due: number;
  monthsToActive: number;
}

export function memberStatus(db: DB, memberId: string, now: number): MemberStatus {
  const m = memberById(db, memberId);
  const cur = monthOf(now);
  const paid = paidMonths(db, memberId);
  if (!m) return { streak: 0, active: false, unpaid: [], missed: [], currentDue: false, totalPaid: 0, due: 0, monthsToActive: 0 };
  // Grace month: current month unpaid does not break the streak.
  let streak = 0;
  for (let k = paid.has(cur) ? cur : addMonths(cur, -1); k >= m.joiningMonth && paid.has(k); k = addMonths(k, -1)) streak++;
  const unpaid = m.joiningMonth <= cur ? monthRange(m.joiningMonth, cur).filter((x) => !paid.has(x)) : [];
  const totalPaid = db.ledger.reduce((s, e) => (e.type === 'subscription' && e.memberId === memberId ? s + e.amount : s), 0);
  const req = db.settings.activeMonthsRequired;
  return {
    streak,
    active: streak >= req,
    unpaid,
    missed: unpaid.filter((x) => x < cur),
    currentDue: unpaid.includes(cur),
    totalPaid,
    due: unpaid.length * db.settings.monthlyFee,
    monthsToActive: Math.max(0, req - streak),
  };
}

export const isActive = (db: DB, id: string, now: number) => memberStatus(db, id, now).active;

export const isOpen = (c: WelfareCase) => c.status !== 'closed';
export const openCaseOf = (db: DB, memberId: string) => db.cases.find((c) => c.applicantId === memberId && isOpen(c));

/* ───────────── Polls ───────────── */

export const currentPoll = (c: WelfareCase): Poll | undefined => c.polls[c.polls.length - 1];

export function tally(poll: Poll) {
  let yes = 0;
  let no = 0;
  let na = 0;
  for (const v of Object.values(poll.votes)) v === 'yes' ? yes++ : v === 'no' ? no++ : na++;
  return { yes, no, na, total: yes + no + na, passed: pollPasses(yes, no) };
}

/** Pass: Yes > 0 and Yes / (Yes + No) > 50%. N/A is excluded from the denominator. */
export const pollPasses = (yes: number, no: number) => yes > 0 && yes / (yes + no) > 0.5;

/* ───────────── Labels ───────────── */

export const stageNumber = (s: Stage) => STAGE_ORDER.indexOf(s) + 1;

export function statusLabel(c: WelfareCase, now: number, short = false): string {
  switch (c.status) {
    case 'awaiting_approval':
      return 'Awaiting approval';
    case 'voting': {
      const p = currentPoll(c);
      return `Voting · ${p ? timeLeft(p.closesAt - now) : ''}`;
    }
    case 'review':
      return short ? 'In review' : 'Management review';
    case 'evidence':
      return 'Evidence needed';
    case 'sanction':
      return short ? 'Co-sanction' : 'Awaiting sanction';
    case 'disbursement':
      return short ? 'Disbursing' : 'Awaiting disbursement';
    case 'handover':
      return short ? 'Handover' : 'With team for handover';
    case 'closed':
      return c.closingOutcome === 'completed' ? 'Completed' : c.closingOutcome === 'rejected' ? 'Rejected' : 'Closed · No evidence';
  }
}

export type Tone = 'orange' | 'green' | 'red' | 'ink' | 'gray';
export function statusTone(c: WelfareCase): Tone {
  if (c.status === 'closed') return c.closingOutcome === 'completed' ? 'green' : c.closingOutcome === 'rejected' ? 'red' : 'gray';
  if (c.status === 'awaiting_approval' || c.status === 'voting' || c.status === 'evidence') return 'orange';
  if (c.status === 'disbursement' || c.status === 'handover') return 'green';
  return 'ink';
}

export const shortName = (name: string) => {
  const parts = name.split(' ');
  return parts.length > 1 && parts[0].length > 2 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : name;
};

/* ───────────── Reducer ───────────── */

const trimmed = (s: string | undefined) => (s ?? '').trim();

function actorOf(db: DB, actorId: string): Member {
  return memberById(db, actorId) ?? fail('Please sign in again.');
}

function loadCase(db: DB, caseId: string, expected: Stage): WelfareCase {
  const c = caseById(db, caseId) ?? fail('Case not found.');
  if (c.status !== expected) fail(MOVED_ON);
  return c;
}

function notOwn(c: WelfareCase, actor: Member) {
  if (c.applicantId === actor.id) fail('You cannot act on your own case.');
}

const withCase = (db: DB, c: WelfareCase): DB => ({ ...db, cases: db.cases.map((x) => (x.id === c.id ? c : x)) });

const line = (c: WelfareCase, by: string, at: number, text: string): WelfareCase => ({ ...c, history: [...c.history, { at, by, text }] });

function toDocs(db: DB, docs: NewDoc[], by: string, at: number): { docs: CaseDocument[]; seq: number } {
  let seq = db.seq;
  return {
    docs: docs.map((d) => ({ id: `DOC-${++seq}`, name: d.name, dataUrl: d.dataUrl, addedAt: at, addedBy: by })),
    seq,
  };
}

function openPoll(c: WelfareCase, db: DB, now: number): WelfareCase {
  const round = c.polls.length + 1;
  return { ...c, status: 'voting', polls: [...c.polls, { round, openedAt: now, closesAt: now + db.settings.pollDays * DAY, votes: {} }] };
}

function finalizePoll(c: WelfareCase, at: number, by: string): WelfareCase {
  const p = currentPoll(c)!;
  const passed = tally(p).passed;
  const polls = c.polls.map((x) => (x === p ? { ...p, closedAt: at, passed } : x));
  return line({ ...c, polls, status: passed ? 'sanction' : 'review' }, by, at, passed ? `Poll round ${p.round} passed` : `Poll round ${p.round} did not pass`);
}

function inRange(v: number, lo: number, hi: number, label: string) {
  if (!Number.isInteger(v) || v < lo || v > hi) fail(`${label} must be between ${lo.toLocaleString('en-IN')} and ${hi.toLocaleString('en-IN')}.`);
}

/** Pure, deterministic state machine. Throws DomainError with plain-language messages. */
export function reduce(db: DB, actorId: string, action: Action, now: number = Date.now()): DB {
  if (action.type === 'expirePolls') {
    let next = db;
    for (const c of db.cases) {
      const p = currentPoll(c);
      if (c.status === 'voting' && p && !p.closedAt && p.closesAt <= now) next = withCase(next, finalizePoll(c, p.closesAt, 'system'));
    }
    return next;
  }

  const actor = actorOf(db, actorId);
  const cur = monthOf(now);

  switch (action.type) {
    case 'pay': {
      const target = memberById(db, action.memberId) ?? fail('Member not found.');
      if (target.id !== actor.id && !canRecordDues(actor.role)) fail('Only the Treasurer or Admin can record dues for others.');
      if (!action.months.length) fail('Choose at least one month.');
      if (!trimmed(action.mode)) fail('Choose a payment mode.');
      const paid = paidMonths(db, target.id);
      const seen = new Set<Month>();
      for (const m of action.months) {
        if (m < target.joiningMonth) fail(`${monthLabel(m)} is before the joining month.`);
        if (m > cur) fail(`${monthLabel(m)} is a future month.`);
        if (paid.has(m) || seen.has(m)) fail(`${monthLabel(m)} is already paid.`);
        seen.add(m);
      }
      let seq = db.seq;
      const entries: LedgerEntry[] = [...action.months].sort().map((m) => ({
        id: `LED-${++seq}`,
        timestamp: now,
        type: 'subscription',
        amount: db.settings.monthlyFee,
        memberId: target.id,
        monthPaid: m,
        mode: action.mode,
        reference: trimmed(action.reference) || undefined,
        recordedBy: actor.id,
      }));
      return { ...db, seq, ledger: [...db.ledger, ...entries] };
    }

    case 'addMember': {
      if (actor.role !== 'Admin') fail('Only the Admin can add members.');
      const name = trimmed(action.name);
      if (name.length < 3) fail('Enter the full name.');
      const mobile = normalizeMobile(action.mobile) ?? fail('Enter a valid 10-digit mobile number.');
      if (db.members.some((m) => m.mobile === mobile)) fail('This mobile number is already registered.');
      if (!trimmed(action.school)) fail('Enter the school name.');
      if (!TELANGANA_DISTRICTS.includes(action.district)) fail('Choose a Telangana district.');
      if (!ROLES.includes(action.role)) fail('Choose a role.');
      const n = Math.max(0, ...db.members.map((m) => Number(m.id.slice(1)) || 0)) + 1;
      const member: Member = { id: `M${String(n).padStart(3, '0')}`, name, mobile, school: trimmed(action.school), district: action.district, role: action.role, joiningMonth: cur };
      return { ...db, members: [...db.members, member] };
    }

    case 'setRole': {
      if (actor.role !== 'Admin') fail('Only the Admin can change roles.');
      if (action.memberId === actor.id) fail('You cannot change your own role.');
      if (!ROLES.includes(action.role)) fail('Choose a role.');
      if (!memberById(db, action.memberId)) fail('Member not found.');
      return { ...db, members: db.members.map((m) => (m.id === action.memberId ? { ...m, role: action.role } : m)) };
    }

    case 'createCase': {
      const st = memberStatus(db, actor.id, now);
      if (!st.active) fail(`Active membership (${db.settings.activeMonthsRequired} continuous months) is needed to raise a case.`);
      const open = openCaseOf(db, actor.id);
      if (open) fail(`You already have Case #${open.caseNumber} open.`);
      if (!CATEGORIES.includes(action.category)) fail('Choose a category.');
      if (trimmed(action.title).length < 5) fail('Give the case a title of at least 5 letters.');
      if (!trimmed(action.beneficiary) || !trimmed(action.relation)) fail('Add who the help is for and their relation.');
      const { minCaseAmount: min, maxCaseAmount: max } = db.settings;
      const cap = Math.min(max, fundBalance(db));
      if (!Number.isInteger(action.amount) || action.amount < min) fail(`Amount must be at least ${rupees(min)}.`);
      if (action.amount > cap) fail(`Amount can be at most ${rupees(cap)}.`);
      if (trimmed(action.description).length < 20) fail('Describe what happened in a little more detail.');
      const caseNumber = Math.max(1000, ...db.cases.map((c) => c.caseNumber)) + 1;
      const { docs, seq } = toDocs(db, action.documents, actor.id, now);
      const c: WelfareCase = {
        id: `C${caseNumber}`,
        caseNumber,
        applicantId: actor.id,
        title: trimmed(action.title),
        category: action.category,
        beneficiary: trimmed(action.beneficiary),
        relation: trimmed(action.relation),
        amount: action.amount,
        description: trimmed(action.description),
        createdAt: now,
        status: 'awaiting_approval',
        polls: [],
        sanction: {},
        documents: docs,
        history: [{ at: now, by: actor.id, text: 'Case raised' }],
      };
      return { ...db, seq, cases: [...db.cases, c] };
    }

    case 'approve':
    case 'reject': {
      if (!isOfficeBearer(actor.role)) fail('Only the President or Secretary can review new cases.');
      let c = loadCase(db, action.caseId, action.expectedStatus);
      if (c.status !== 'awaiting_approval') fail(MOVED_ON);
      notOwn(c, actor);
      if (action.type === 'reject') {
        const reason = trimmed(action.reason) || fail('Add a reason for rejecting.');
        c = line({ ...c, status: 'closed', closingOutcome: 'rejected', closingReason: reason }, actor.id, now, `Rejected · ${reason}`);
      } else {
        c = openPoll(line(c, actor.id, now, `Approved for voting${trimmed(action.note) ? ` · ${trimmed(action.note)}` : ''}`), db, now);
      }
      return withCase(db, c);
    }

    case 'vote': {
      const c = loadCase(db, action.caseId, action.expectedStatus);
      if (c.status !== 'voting') fail(MOVED_ON);
      notOwn(c, actor);
      if (!isActive(db, actor.id, now)) fail('Active membership is needed to vote.');
      if (!(['yes', 'no', 'na'] as VoteChoice[]).includes(action.choice)) fail('Choose Yes, No or N/A.');
      const p = currentPoll(c)!;
      if (p.closesAt <= now) fail('This poll has closed.');
      const polls = c.polls.map((x) => (x === p ? { ...p, votes: { ...p.votes, [actor.id]: action.choice } } : x));
      return withCase(db, { ...c, polls });
    }

    case 'closePoll': {
      if (!isOfficeBearer(actor.role)) fail('Only the President or Secretary can close a poll early.');
      const c = loadCase(db, action.caseId, action.expectedStatus);
      if (c.status !== 'voting') fail(MOVED_ON);
      notOwn(c, actor);
      return withCase(db, finalizePoll(c, now, actor.id));
    }

    case 'requestEvidence':
    case 'closeNoEvidence': {
      if (!isManagement(actor.role)) fail('Only the President, Secretary or Committee can review this case.');
      const c = loadCase(db, action.caseId, action.expectedStatus);
      if (c.status !== 'review') fail(MOVED_ON);
      notOwn(c, actor);
      if (action.type === 'requestEvidence') {
        const msg = trimmed(action.message) || fail('Write a message to the applicant.');
        return withCase(db, line({ ...c, status: 'evidence', evidenceRequest: msg }, actor.id, now, `Evidence requested · ${msg}`));
      }
      const reason = trimmed(action.reason) || fail('Add a reason for closing.');
      return withCase(db, line({ ...c, status: 'closed', closingOutcome: 'no_evidence', closingReason: reason }, actor.id, now, `Closed without evidence · ${reason}`));
    }

    case 'submitEvidence': {
      const c = loadCase(db, action.caseId, action.expectedStatus);
      if (c.status !== 'evidence') fail(MOVED_ON);
      if (c.applicantId !== actor.id) fail('Only the applicant can add evidence.');
      if (!action.documents.length) fail('Add at least one document.');
      const note = trimmed(action.note) || fail('Add a short note for members.');
      const { docs, seq } = toDocs(db, action.documents, actor.id, now);
      const next = openPoll(line({ ...c, documents: [...c.documents, ...docs], evidenceRequest: undefined }, actor.id, now, `Evidence added · ${note}`), db, now);
      return withCase({ ...db, seq }, next);
    }

    case 'sanction': {
      if (!isOfficeBearer(actor.role)) fail('Only the President and Secretary can sanction payouts.');
      let c = loadCase(db, action.caseId, action.expectedStatus);
      if (c.status !== 'sanction') fail(MOVED_ON);
      notOwn(c, actor);
      const slot = actor.role === 'President' ? 'president' : 'secretary';
      if (c.sanction[slot]) fail('You have already sanctioned this payout.');
      const sanction = { ...c.sanction, [slot]: { by: actor.id, at: now } };
      c = line({ ...c, sanction }, actor.id, now, `Sanctioned by ${actor.role}`);
      if (sanction.president && sanction.secretary) c = { ...c, status: 'disbursement' };
      return withCase(db, c);
    }

    case 'disburse': {
      if (actor.role !== 'Treasurer') fail('Only the Treasurer can release payouts.');
      const c = loadCase(db, action.caseId, action.expectedStatus);
      if (c.status !== 'disbursement') fail(MOVED_ON);
      notOwn(c, actor);
      if (!PAYOUT_MODES.includes(action.mode)) fail('Choose a payout mode.');
      const ref = trimmed(action.reference);
      if (ref.length < 4) fail('Enter the transaction reference (at least 4 characters).');
      if (c.amount > fundBalance(db)) fail('The fund balance is not enough for this payout.');
      const seq = db.seq + 1;
      const entry: LedgerEntry = { id: `LED-${seq}`, timestamp: now, type: 'disbursement', amount: -c.amount, memberId: c.applicantId, caseId: c.id, mode: action.mode, reference: ref, recordedBy: actor.id };
      const next = line({ ...c, status: 'handover', payout: { mode: action.mode, reference: ref, at: now, by: actor.id, ledgerId: entry.id } }, actor.id, now, `Payout released · ${action.mode} · ${ref}`);
      return withCase({ ...db, seq, ledger: [...db.ledger, entry] }, next);
    }

    case 'handover': {
      if (actor.role !== 'Committee') fail('Only Committee members can record a handover.');
      const c = loadCase(db, action.caseId, action.expectedStatus);
      if (c.status !== 'handover') fail(MOVED_ON);
      notOwn(c, actor);
      if (!action.photos.length) fail('Add at least one handover photo.');
      const notes = trimmed(action.notes) || fail('Add handover notes.');
      const { docs, seq } = toDocs(db, action.photos, actor.id, now);
      const next = line({ ...c, status: 'closed', closingOutcome: 'completed', handover: { notes, photos: docs, at: now, by: actor.id } }, actor.id, now, `Handover completed · ${notes}`);
      return withCase({ ...db, seq }, next);
    }

    case 'simulateVotes': {
      if (actor.role !== 'Admin') fail('Only the Admin can simulate votes.');
      const c = loadCase(db, action.caseId, action.expectedStatus);
      if (c.status !== 'voting') fail(MOVED_ON);
      const p = currentPoll(c)!;
      const voters = db.members.filter((m) => m.id !== c.applicantId && !(m.id in p.votes) && isActive(db, m.id, now)).slice(0, action.count ?? 10);
      if (!voters.length) fail('Every eligible member has already voted.');
      const votes = { ...p.votes };
      // Deterministic spread: roughly 7 Yes · 2 No · 1 N/A per ten voters.
      voters.forEach((m, i) => {
        const r = (hash(`${c.id}:${p.round}:${m.id}`) + i) % 10;
        votes[m.id] = r < 7 ? 'yes' : r < 9 ? 'no' : 'na';
      });
      return withCase(db, { ...c, polls: c.polls.map((x) => (x === p ? { ...p, votes } : x)) });
    }

    case 'updateSettings': {
      if (actor.role !== 'Admin') fail('Only the Admin can change fund settings.');
      const s = action.settings;
      const B = SETTINGS_BOUNDS;
      inRange(s.monthlyFee, B.monthlyFee[0], B.monthlyFee[1], 'Monthly subscription');
      inRange(s.activeMonthsRequired, B.activeMonthsRequired[0], B.activeMonthsRequired[1], 'Months to become active');
      inRange(s.minCaseAmount, B.minCaseAmount[0], B.minCaseAmount[1], 'Minimum case amount');
      inRange(s.maxCaseAmount, s.minCaseAmount, B.maxCaseAmount[1], 'Maximum case amount');
      inRange(s.pollDays, B.pollDays[0], B.pollDays[1], 'Poll duration');
      return { ...db, settings: { ...s } };
    }
  }
}

export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/* ───────────── Needs You & Notifications ───────────── */

const PRIORITY: Task['kind'][] = ['evidence', 'vote', 'approve', 'sanction', 'disburse', 'handover', 'review', 'dues'];

/** Every action waiting on this user, most urgent first. */
export function tasksFor(db: DB, userId: string, now: number): Task[] {
  const me = memberById(db, userId);
  if (!me) return [];
  const tasks: Task[] = [];
  const active = isActive(db, me.id, now);
  const lastAt = (c: WelfareCase) => c.history[c.history.length - 1]?.at ?? c.createdAt;

  for (const c of db.cases) {
    const own = c.applicantId === me.id;
    const base = { caseId: c.id, at: lastAt(c) };
    if (own) {
      if (c.status === 'evidence') tasks.push({ ...base, id: `t:ev:${c.id}`, kind: 'evidence', title: `Add evidence · Case #${c.caseNumber}`, subtitle: 'Committee asked for documents', cta: 'Add' });
      continue;
    }
    if (c.status === 'voting' && active) {
      const p = currentPoll(c)!;
      if (!(me.id in p.votes)) tasks.push({ ...base, at: p.openedAt, id: `t:vote:${c.id}:${p.round}`, kind: 'vote', title: `Vote on Case #${c.caseNumber}`, subtitle: `Closes in ${timeLeft(p.closesAt - now)}`, cta: 'Vote' });
    }
    if (c.status === 'awaiting_approval' && isOfficeBearer(me.role)) tasks.push({ ...base, id: `t:ap:${c.id}`, kind: 'approve', title: `Review Case #${c.caseNumber}`, subtitle: `${rupees(c.amount)} · new request`, cta: 'Review' });
    if (c.status === 'sanction' && isOfficeBearer(me.role) && !c.sanction[me.role === 'President' ? 'president' : 'secretary'])
      tasks.push({ ...base, id: `t:sa:${c.id}`, kind: 'sanction', title: `Co-Sanction Case #${c.caseNumber}`, subtitle: `${rupees(c.amount)} payout`, cta: 'Review' });
    if (c.status === 'review' && isManagement(me.role)) tasks.push({ ...base, id: `t:rv:${c.id}`, kind: 'review', title: `Management review · #${c.caseNumber}`, subtitle: `Poll round ${c.polls.length} did not pass`, cta: 'Review' });
    if (c.status === 'disbursement' && me.role === 'Treasurer') tasks.push({ ...base, id: `t:db:${c.id}`, kind: 'disburse', title: `Release payout · #${c.caseNumber}`, subtitle: `${rupees(c.amount)} sanctioned`, cta: 'Pay out' });
    if (c.status === 'handover' && me.role === 'Committee') tasks.push({ ...base, id: `t:ho:${c.id}`, kind: 'handover', title: `Record handover · #${c.caseNumber}`, subtitle: `${rupees(c.amount)} released`, cta: 'Record' });
  }

  const st = memberStatus(db, me.id, now);
  if (st.unpaid.length) {
    const cur = monthOf(now);
    const missed = st.missed.length;
    tasks.push({
      id: `t:dues:${cur}:${st.unpaid.length}`,
      kind: 'dues',
      title: missed ? `${missed} missed month${missed > 1 ? 's' : ''} to pay` : `${monthLabel(cur)} Dues Due`,
      subtitle: missed ? `${rupees(st.due)} · restores your streak` : `${rupees(db.settings.monthlyFee)} grace month`,
      cta: 'Pay',
      at: monthStart(cur),
    });
  }
  return tasks.sort((a, b) => PRIORITY.indexOf(a.kind) - PRIORITY.indexOf(b.kind) || b.at - a.at);
}

export interface FeedUpdate {
  id: string;
  title: string;
  sub: string;
  at: number;
  tone: 'good' | 'bad' | 'neutral';
  topic: 'polls' | 'dues' | 'cases';
  to?: string;
  ledgerId?: string;
}

const shortPayMode = (m?: string) =>
  !m ? '' : m.startsWith('UPI') ? 'UPI' : m.startsWith('NetBanking') ? 'IMPS' : m.startsWith('Bank') ? 'Bank NEFT' : m;

/** Fund-wide case events plus the member's own verified dues, newest first. */
export function feedUpdatesFor(db: DB, me: string, now: number): FeedUpdate[] {
  const out: FeedUpdate[] = [];
  for (const c of db.cases) {
    const who = memberById(db, c.applicantId)?.name ?? '';
    for (const h of c.history) {
      if (now - h.at > 30 * DAY) continue;
      const base = { id: `u:${c.id}:${h.at}`, at: h.at, to: `/cases/${c.id}` };
      const round = /round (\d+)/.exec(h.text)?.[1];
      if (h.text.startsWith('Payout released'))
        out.push({ ...base, title: `Case #${c.caseNumber} Disbursed`, sub: `${rupees(c.amount)} sent via ${shortPayMode(c.payout?.mode)} · UTR ${c.payout?.reference.slice(-8)}`, tone: 'good', topic: 'cases' });
      else if (/did not pass/.test(h.text)) out.push({ ...base, title: `Poll Round ${round} Closed · #${c.caseNumber}`, sub: 'Moved to Management Committee review', tone: 'neutral', topic: 'polls' });
      else if (/passed/.test(h.text)) out.push({ ...base, title: `Poll Round ${round} Passed · #${c.caseNumber}`, sub: 'Moved to dual co-sanction', tone: 'good', topic: 'polls' });
      else if (h.text.startsWith('Handover completed')) out.push({ ...base, title: `Case #${c.caseNumber} Completed`, sub: `${who} · Handover sealed & archived`, tone: 'good', topic: 'cases' });
      else if (h.text.startsWith('Approved')) out.push({ ...base, title: `Poll Opened · #${c.caseNumber}`, sub: `${who} · ${c.title}`, tone: 'neutral', topic: 'polls' });
      else if (h.text.startsWith('Rejected')) out.push({ ...base, title: `Case #${c.caseNumber} Rejected`, sub: c.closingReason ?? 'Closed by office bearers', tone: 'bad', topic: 'cases' });
      else if (h.text.startsWith('Closed without')) out.push({ ...base, title: `Case #${c.caseNumber} Closed`, sub: 'Closed without evidence', tone: 'bad', topic: 'cases' });
      else if (h.text === 'Case raised') out.push({ ...base, title: `Case #${c.caseNumber} Raised`, sub: `${who} · ${c.title} · ${rupees(c.amount)}`, tone: 'neutral', topic: 'cases' });
      else if (h.text.startsWith('Evidence requested') && c.applicantId === me) out.push({ ...base, title: `Evidence requested · #${c.caseNumber}`, sub: 'Committee asked for documents', tone: 'neutral', topic: 'cases' });
    }
  }
  for (const e of db.ledger)
    if (e.type === 'subscription' && e.memberId === me && now - e.timestamp < 60 * DAY)
      out.push({ id: `u:${e.id}`, title: `${monthLabel(e.monthPaid!)} Dues Verified`, sub: `Receipt #${e.id} added to Open Ledger`, at: e.timestamp, tone: 'good', topic: 'dues', ledgerId: e.id });
  return out.sort((a, b) => b.at - a.at).slice(0, 12);
}

export function unreadCountFor(db: DB, me: string, now: number, prefs: { polls: boolean; dues: boolean; cases: boolean }, readIds: string[]): number {
  const topicOf = (t: Task) => (t.kind === 'dues' ? 'dues' : t.kind === 'vote' ? 'polls' : 'cases') as 'polls' | 'dues' | 'cases';
  const taskIds = tasksFor(db, me, now).filter((t) => prefs[topicOf(t)]).map((t) => t.id);
  const updateIds = feedUpdatesFor(db, me, now).filter((u) => prefs[u.topic]).map((u) => u.id);
  return [...taskIds, ...updateIds].filter((id) => !readIds.includes(id)).length;
}

/** Actions pinned first (newest first), then updates on the user's own cases. */
export function notificationsFor(db: DB, userId: string, now: number): Notification[] {
  const actions: Notification[] = tasksFor(db, userId, now)
    .map((t) => ({
      id: t.id,
      group: 'action' as const,
      topic: t.kind === 'dues' ? ('dues' as const) : t.kind === 'vote' ? ('polls' as const) : ('cases' as const),
      title: t.title,
      subtitle: t.subtitle,
      at: t.at,
      cta: t.cta,
      task: t,
      caseId: t.caseId,
    }))
    .sort((a, b) => b.at - a.at);

  const updates: Notification[] = [];
  for (const c of db.cases) {
    if (c.applicantId !== userId) continue;
    for (const h of c.history) {
      if (h.by === userId) continue;
      const bad = /Rejected|did not pass|without evidence/.test(h.text);
      const good = /completed|passed|released|Approved/.test(h.text);
      updates.push({
        id: `u:${c.id}:${h.at}`,
        group: 'update',
        topic: 'cases',
        title: `Case #${c.caseNumber} · ${h.text.split(' · ')[0]}`,
        subtitle: h.by === 'system' ? 'Poll closed automatically' : `By ${memberById(db, h.by)?.role ?? 'Committee'}`,
        at: h.at,
        caseId: c.id,
        tone: bad ? 'bad' : good ? 'good' : 'neutral',
      });
    }
  }
  return [...actions, ...updates.sort((a, b) => b.at - a.at).slice(0, 20)];
}

/* ───────────── Ledger export ───────────── */

export function ledgerCsv(db: DB, entries: LedgerEntry[]): string {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = entries.map((e) => [
    e.id, new Date(e.timestamp).toISOString(), e.type, e.amount, memberById(db, e.memberId ?? '')?.name ?? '', e.monthPaid ?? '',
    e.caseId ? `#${caseById(db, e.caseId)?.caseNumber ?? ''}` : '', e.mode ?? '', e.reference ?? '', e.note ?? '', memberById(db, e.recordedBy ?? '')?.name ?? '',
  ]);
  return [['ID', 'Timestamp', 'Type', 'Amount', 'Member', 'Month', 'Case', 'Mode', 'Reference', 'Note', 'Recorded By'], ...rows].map((r) => r.map(esc).join(',')).join('\n');
}
