import type { Case, CaseStatus, Category, DB, Doc, FundSettings, LedgerEntry, Member, NotificationItem, NotificationPrefs, Poll, Role, Vote } from './types';

export const FEE = 100; // ₹ per month (default)
export const ACTIVE_AFTER = 12; // continuous paid months before a member becomes active (default)
export const CASE_CAP = 100_000;
export const CASE_MIN = 1_000;
export const POLL_DAYS = 3;

export const DEFAULT_SETTINGS: FundSettings = {
  fee: FEE,
  activeAfter: ACTIVE_AFTER,
  caseMin: CASE_MIN,
  caseCap: CASE_CAP,
  pollDays: POLL_DAYS,
};

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  polls: true,
  dues: true,
  cases: true,
  toasts: true,
};

export const getSettings = (db?: Partial<Pick<DB, 'settings'>>): FundSettings => ({
  ...DEFAULT_SETTINGS,
  ...db?.settings,
});

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Admin',
  president: 'President',
  secretary: 'Secretary',
  treasurer: 'Treasurer',
  committee: 'Committee (Team)',
  member: 'Member',
};
export const OFFICE: Role[] = ['president', 'secretary'];
export const MANAGEMENT: Role[] = ['president', 'secretary', 'committee'];

export const CATEGORY_LABEL: Record<Category, string> = {
  medical: 'Medical',
  accident: 'Accident',
  death: 'Death / Funeral',
  education: 'Education',
  marriage: 'Marriage',
  calamity: 'Natural calamity',
  other: 'Other',
};

export const STATUS_LABEL: Record<CaseStatus, string> = {
  submitted: 'Awaiting approval',
  polling: 'Voting open',
  review: 'Management review',
  evidence: 'Evidence needed',
  sanction: 'Awaiting sanction',
  disbursement: 'Awaiting disbursement',
  handover: 'With team for handover',
  closed: 'Closed',
};

export const caseLabel = (c: Case) =>
  c.status !== 'closed' ? STATUS_LABEL[c.status]
  : c.closedAs === 'completed' ? 'Completed'
  : c.closedAs === 'rejected' ? 'Rejected'
  : 'Closed · no evidence';

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const inr = (n: number) => money.format(n);

export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const addMonths = (key: string, n: number) => {
  const [y, m] = key.split('-').map(Number);
  return monthKey(new Date(y, m - 1 + n, 1));
};
export const monthLabel = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleString('en-IN', { month: 'short', year: 'numeric' });
};

export const balance = (ledger: LedgerEntry[]) => ledger.reduce((s, e) => s + e.amount, 0);
export const lastPoll = (c: Case): Poll | undefined => c.polls[c.polls.length - 1];

export interface MemberStatus { streak: number; active: boolean; dues: string[]; paid: Set<string> }

export function memberStatus(m: Member, paid: Set<string>, now = monthKey(), activeAfter = ACTIVE_AFTER): MemberStatus {
  // The current month is a grace month: unpaid, it is due but does not break the streak.
  let k = paid.has(now) ? now : addMonths(now, -1), streak = 0;
  while (paid.has(k)) { streak++; k = addMonths(k, -1); }
  const dues: string[] = [];
  for (let d = m.joined; d <= now; d = addMonths(d, 1)) if (!paid.has(d)) dues.push(d);
  return { streak, active: streak >= activeAfter, dues, paid };
}

export function statusIndex(db: DB, now = monthKey()) {
  const { activeAfter } = getSettings(db);
  const paid = new Map<string, Set<string>>(db.members.map((m) => [m.id, new Set()]));
  for (const e of db.ledger) if (e.type === 'subscription' && e.memberId && e.month) paid.get(e.memberId)?.add(e.month);
  return new Map(db.members.map((m) => [m.id, memberStatus(m, paid.get(m.id)!, now, activeAfter)]));
}

export function tally(p: Poll) {
  const t = { yes: 0, no: 0, na: 0 };
  for (const v of Object.values(p.votes)) t[v]++;
  return t;
}
export const passes = (t: { yes: number; no: number }) => t.yes > t.no; // Yes > 50% of Yes+No; N/A ignored, 0 votes fails

/** Only the Admin can inspect live or final voting tallies and results. */
export const canViewPollResults = (role: Role): boolean => role === 'admin';

/** Redacts vote tallies/results from closed-poll history lines for non-admin viewers. */
export function formatHistoryText(text: string, role: Role): string {
  if (canViewPollResults(role)) return text;
  const m = text.match(/^Poll round (\d+) closed:/i);
  return m ? `Poll round ${m[1]} closed` : text;
}

export const uid = () => Math.random().toString(36).slice(2, 10);

export interface CaseInput {
  title: string; category: Category; beneficiary: string; relation: string; amount: number; description: string; docs: Doc[];
}

export type Action =
  | { type: 'pay'; memberId: string; months: string[]; mode?: string; ref?: string }
  | { type: 'addMember'; member: Omit<Member, 'id' | 'joined'> }
  | { type: 'setRole'; memberId: string; role: Role }
  | { type: 'createCase'; input: CaseInput }
  | { type: 'approve'; caseId: string }
  | { type: 'reject'; caseId: string; note: string }
  | { type: 'vote'; caseId: string; vote: Vote }
  | { type: 'closePoll'; caseId: string }
  | { type: 'requestEvidence'; caseId: string; note: string }
  | { type: 'closeNoEvidence'; caseId: string; note: string }
  | { type: 'submitEvidence'; caseId: string; note: string; docs: Doc[] }
  | { type: 'sanction'; caseId: string }
  | { type: 'disburse'; caseId: string; mode: string; ref: string }
  | { type: 'handover'; caseId: string; note: string; docs: Doc[] }
  | { type: 'simulateVotes'; caseId: string }
  | { type: 'updateSettings'; settings: FundSettings }
  | { type: 'expirePolls' };

/** Every state change goes through here: validates actor, role and case stage, then returns a new DB. Throws a user-facing Error. */
export function reduce(db0: DB, actorId: string, a: Action, now = new Date()): DB {
  const db: DB = structuredClone(db0);
  db.settings = getSettings(db);
  const cfg = db.settings;
  const at = now.toISOString();
  const system = actorId === 'system';
  const actor = db.members.find((m) => m.id === actorId);
  const need = (ok: unknown, msg: string) => { if (!ok) throw new Error(msg); };
  need(system || actor, 'Please sign in again.');
  const me = actor!;
  const role = (...r: Role[]) => need(actor && r.includes(actor.role), `Only ${r.map((x) => ROLE_LABEL[x]).join(' / ')} can do this.`);
  const isActive = () => statusIndex(db, monthKey(now)).get(me.id)!.active;
  const text = (s: string, what: string, min = 3) => { need(s.trim().length >= min, `Please enter ${what}.`); return s.trim(); };
  const kase = 'caseId' in a ? db.cases.find((c) => c.id === a.caseId) : undefined;
  const c = kase!;
  if ('caseId' in a) need(kase, 'Case not found.');
  const stage = (s: CaseStatus) => need(c.status === s, `This case has moved on (now: ${caseLabel(c)}). Refresh and try again.`);
  const notOwn = () => need(c.memberId !== me.id, 'You cannot act on your own case.');
  const log = (t: string) => c.history.push({ at, by: actorId, text: t });
  const openPoll = () => {
    const round = c.polls.length + 1;
    c.polls.push({ round, openedAt: at, endsAt: new Date(+now + cfg.pollDays * 864e5).toISOString(), votes: {} });
    c.status = 'polling';
    log(`Poll round ${round} opened for ${cfg.pollDays} day${cfg.pollDays === 1 ? '' : 's'}`);
  };
  const finalize = (k: Case) => {
    const p = lastPoll(k)!;
    const t = tally(p);
    const passed = passes(t);
    p.result = { ...t, passed, closedAt: at };
    k.status = passed ? 'sanction' : 'review';
    k.history.push({ at, by: actorId, text: `Poll round ${p.round} closed: ${t.yes} yes · ${t.no} no · ${t.na} N/A — ${passed ? 'passed' : 'not passed, sent to management'}` });
  };

  switch (a.type) {
    case 'pay': {
      need(me.id === a.memberId || me.role === 'treasurer' || me.role === 'admin', 'You can only pay your own dues.');
      const m = db.members.find((x) => x.id === a.memberId);
      need(m, 'Member not found.');
      need(a.months.length, 'Select at least one month.');
      const paid = statusIndex(db, monthKey(now)).get(m!.id)!.paid;
      const modeTag = a.mode ? ` · ${a.mode}` : '';
      const receiptRef = a.ref?.trim() || undefined;
      for (const k of a.months) {
        need(k >= m!.joined && k <= monthKey(now), `${monthLabel(k)} is outside the membership period.`);
        need(!paid.has(k), `${monthLabel(k)} is already paid.`);
        paid.add(k);
        db.ledger.push({
          id: uid(),
          at,
          type: 'subscription',
          amount: cfg.fee,
          memberId: m!.id,
          month: k,
          ref: receiptRef,
          note: `Subscription · ${monthLabel(k)}${modeTag}`,
          by: me.id,
        });
      }
      break;
    }
    case 'addMember': {
      role('admin');
      const v = a.member;
      need(v.name.trim().length >= 3, 'Enter the full name.');
      need(/^[6-9]\d{9}$/.test(v.phone), 'Enter a valid 10-digit mobile number.');
      need(!db.members.some((m) => m.phone === v.phone), 'A member with this mobile number already exists.');
      need(v.school.trim() && v.district.trim(), 'Enter school and district.');
      db.members.push({ ...v, name: v.name.trim(), school: v.school.trim(), district: v.district.trim(), id: `m${++db.seq}`, joined: monthKey(now) });
      break;
    }
    case 'setRole': {
      role('admin');
      need(a.memberId !== me.id, 'You cannot change your own role.');
      const m = db.members.find((x) => x.id === a.memberId);
      need(m, 'Member not found.');
      m!.role = a.role;
      break;
    }
    case 'createCase': {
      const v = a.input;
      need(isActive(), `Only active members (${cfg.activeAfter} continuous months paid) can raise a case.`);
      need(!db.cases.some((x) => x.memberId === me.id && x.status !== 'closed'), 'You already have an open case.');
      const amount = Math.round(v.amount);
      need(amount >= cfg.caseMin && amount <= cfg.caseCap, `Amount must be between ${inr(cfg.caseMin)} and ${inr(cfg.caseCap)}.`);
      need(amount <= balance(db.ledger), 'Amount exceeds the available fund balance.');
      const k: Case = {
        id: `c${++db.seq}`, no: 1001 + db.cases.length, memberId: me.id,
        title: text(v.title, 'a short title', 5), category: v.category, beneficiary: text(v.beneficiary, 'the beneficiary name'),
        relation: v.relation, amount, description: text(v.description, 'a description (at least 20 characters)', 20),
        createdAt: at, status: 'submitted', polls: [], sanction: {}, docs: v.docs, history: [{ at, by: me.id, text: 'Case raised' }],
      };
      db.cases.unshift(k);
      break;
    }
    case 'approve':
      role(...OFFICE); stage('submitted'); notOwn();
      log(`Approved for poll by ${ROLE_LABEL[me.role]}`);
      openPoll();
      break;
    case 'reject':
      role(...OFFICE); stage('submitted'); notOwn();
      c.status = 'closed'; c.closedAs = 'rejected';
      log(`Rejected: ${text(a.note, 'a reason')}`);
      break;
    case 'vote': {
      stage('polling');
      const p = lastPoll(c)!;
      need(at < p.endsAt, 'Voting has ended for this poll.');
      notOwn();
      need(isActive(), `Only active members (${cfg.activeAfter} continuous months paid) can vote.`);
      p.votes[me.id] = a.vote;
      break;
    }
    case 'closePoll':
      if (!system) role(...OFFICE);
      stage('polling');
      finalize(c);
      break;
    case 'expirePolls':
      for (const k of db.cases) if (k.status === 'polling' && lastPoll(k)!.endsAt <= at) finalize(k);
      break;
    case 'requestEvidence':
      role(...MANAGEMENT); stage('review'); notOwn();
      c.status = 'evidence';
      log(`Supporting evidence requested: ${text(a.note, 'what evidence is needed')}`);
      break;
    case 'closeNoEvidence':
      role(...MANAGEMENT); stage('review'); notOwn();
      c.status = 'closed'; c.closedAs = 'no_evidence';
      log(`Closed — no evidence: ${text(a.note, 'a reason')}`);
      break;
    case 'submitEvidence':
      stage('evidence');
      need(c.memberId === me.id, 'Only the applicant can add supporting evidence.');
      need(a.docs.length, 'Attach at least one document.');
      c.docs.push(...a.docs);
      log(`Supporting evidence added (${a.docs.length} file${a.docs.length > 1 ? 's' : ''}): ${text(a.note, 'a short note')}`);
      openPoll();
      break;
    case 'sanction': {
      role(...OFFICE); stage('sanction'); notOwn();
      const r = me.role as 'president' | 'secretary';
      need(!c.sanction[r], `The ${ROLE_LABEL[r]} has already approved this disbursement.`);
      c.sanction[r] = me.id;
      log(`Disbursement approved by ${ROLE_LABEL[r]}`);
      if (c.sanction.president && c.sanction.secretary) c.status = 'disbursement';
      break;
    }
    case 'disburse':
      role('treasurer'); stage('disbursement'); notOwn();
      need(balance(db.ledger) >= c.amount, 'Insufficient fund balance.');
      need(a.mode, 'Choose a payment mode.');
      c.payout = { mode: a.mode, ref: text(a.ref, 'the transaction reference', 4), at, by: me.id };
      db.ledger.push({ id: uid(), at, type: 'disbursement', amount: -c.amount, memberId: c.memberId, caseId: c.id, ref: c.payout.ref, note: `Case #${c.no} · ${c.title}`, by: me.id });
      c.status = 'handover';
      log(`${inr(c.amount)} disbursed via ${a.mode} (ref ${c.payout.ref})`);
      break;
    case 'handover':
      role('committee'); stage('handover'); notOwn();
      need(a.docs.some((d) => d.img), 'Add at least one photo of the handover.');
      c.handover = { note: text(a.note, 'handover notes'), at, by: me.id };
      c.docs.push(...a.docs);
      c.status = 'closed'; c.closedAs = 'completed';
      log(`Money handed over and moments captured (${a.docs.length} file${a.docs.length > 1 ? 's' : ''})`);
      break;
    case 'simulateVotes': {
      role('admin'); stage('polling');
      const p = lastPoll(c)!;
      need(at < p.endsAt, 'Voting has ended for this poll.');
      for (const [id, s] of statusIndex(db, monthKey(now))) {
        if (!s.active || id === c.memberId || p.votes[id] || Math.random() > 0.7) continue;
        const r = Math.random();
        p.votes[id] = r < 0.65 ? 'yes' : r < 0.9 ? 'no' : 'na';
      }
      log('Demo: simulated member votes');
      break;
    }
    case 'updateSettings': {
      role('admin');
      const s = a.settings;
      const fee = Math.round(s.fee);
      const activeAfter = Math.round(s.activeAfter);
      const caseMin = Math.round(s.caseMin);
      const caseCap = Math.round(s.caseCap);
      const pollDays = Math.round(s.pollDays);
      need(Number.isFinite(fee) && fee >= 10 && fee <= 10_000, 'Monthly subscription must be between ₹10 and ₹10,000.');
      need(Number.isFinite(activeAfter) && activeAfter >= 1 && activeAfter <= 36, 'Active streak must be between 1 and 36 months.');
      need(Number.isFinite(caseMin) && caseMin >= 100 && caseMin <= 1_000_000, 'Minimum case amount must be between ₹100 and ₹10,00,000.');
      need(Number.isFinite(caseCap) && caseCap >= caseMin && caseCap <= 5_000_000, `Maximum case amount must be at least ${inr(caseMin)} and at most ₹50,00,000.`);
      need(Number.isFinite(pollDays) && pollDays >= 1 && pollDays <= 30, 'Poll duration must be between 1 and 30 days.');
      db.settings = { fee, activeAfter, caseMin, caseCap, pollDays };
      break;
    }
  }
  return db;
}

export type TaskKind = 'dues' | 'vote' | 'approve' | 'sanction' | 'review' | 'evidence' | 'disburse' | 'handover';

export interface Task {
  text: string;
  href: string;
  sub?: string;
  kind: TaskKind;
  cta: string;
  caseId?: string;
  amount?: number;
}

/** What the signed-in user should do next, across their roles. */
export function tasksFor(db: DB, me: Member, st: MemberStatus, now = new Date()): Task[] {
  const { fee } = getSettings(db);
  const t: Task[] = [];
  if (st.dues.length) {
    const amount = st.dues.length * fee;
    t.push({
      kind: 'dues',
      cta: 'Pay',
      amount,
      text: `Pay ${st.dues.length} month${st.dues.length > 1 ? 's' : ''} of subscription · ${inr(amount)}`,
      sub: `${st.dues.length} month${st.dues.length > 1 ? 's' : ''} unpaid`,
      href: '#/me',
    });
  }
  for (const c of db.cases) {
    const own = c.memberId === me.id, href = `#/cases/${c.id}`, sub = `#${c.no} · ${c.title}`;
    const p = lastPoll(c);
    if (own && c.status === 'evidence') t.push({ kind: 'evidence', cta: 'Upload', caseId: c.id, amount: c.amount, text: 'Upload supporting evidence', href, sub });
    if (own) continue;
    if (c.status === 'polling' && st.active && p && !p.votes[me.id] && now.toISOString() < p.endsAt) t.push({ kind: 'vote', cta: 'Vote', caseId: c.id, amount: c.amount, text: 'Cast your vote', href, sub });
    if (OFFICE.includes(me.role) && c.status === 'submitted') t.push({ kind: 'approve', cta: 'Approve', caseId: c.id, amount: c.amount, text: 'Approve case for poll', href, sub });
    if (OFFICE.includes(me.role) && c.status === 'sanction' && !c.sanction[me.role as 'president' | 'secretary']) t.push({ kind: 'sanction', cta: 'Sanction', caseId: c.id, amount: c.amount, text: 'Approve disbursement', href, sub });
    if (MANAGEMENT.includes(me.role) && c.status === 'review') t.push({ kind: 'review', cta: 'Review', caseId: c.id, amount: c.amount, text: 'Review case (poll not passed)', href, sub });
    if (me.role === 'treasurer' && c.status === 'disbursement') t.push({ kind: 'disburse', cta: 'Disburse', caseId: c.id, amount: c.amount, text: `Disburse ${inr(c.amount)}`, href, sub });
    if (me.role === 'committee' && c.status === 'handover') t.push({ kind: 'handover', cta: 'Hand over', caseId: c.id, amount: c.amount, text: 'Hand over money & capture photos', href, sub });
  }
  return t;
}

/** In-app notifications for the signed-in user: actionable queues + updates on their own cases. */
export function notificationsFor(
  db: DB,
  me: Member,
  st: MemberStatus,
  prefs: NotificationPrefs = DEFAULT_NOTIFICATION_PREFS,
  now = new Date(),
): NotificationItem[] {
  const { fee } = getSettings(db);
  const items: NotificationItem[] = [];
  const nowIso = now.toISOString();

  if (prefs.dues && st.dues.length > 0) {
    const shown = st.dues.slice(0, 2).map(monthLabel).join(', ');
    const extra = st.dues.length > 2 ? ` +${st.dues.length - 2} more` : '';
    items.push({
      id: `dues:${st.dues.join(',')}`,
      category: 'dues',
      kind: 'action',
      tone: 'warning',
      title: `Subscription due · ${inr(st.dues.length * fee)}`,
      description: `${st.dues.length} month${st.dues.length > 1 ? 's' : ''} unpaid (${shown}${extra})`,
      href: '#/me',
      at: nowIso,
    });
  }

  for (const c of db.cases) {
    const own = c.memberId === me.id;
    const href = `#/cases/${c.id}`;
    const lastEvent = c.history[c.history.length - 1];
    const lastAt = lastEvent?.at ?? c.createdAt;
    const p = lastPoll(c);

    if (own) {
      if (prefs.cases && c.status === 'evidence') {
        items.push({
          id: `case:${c.id}:evidence:${c.history.length}`,
          category: 'cases',
          kind: 'action',
          tone: 'error',
          title: `Upload evidence for case #${c.no}`,
          description: `${c.title} · Management requested supporting documents`,
          href,
          at: lastAt,
        });
      } else if (prefs.cases && lastEvent && lastEvent.by !== me.id) {
        const tone =
          c.closedAs === 'completed' || c.status === 'sanction' || c.status === 'disbursement' || c.status === 'handover'
            ? 'success'
            : c.closedAs === 'rejected' || c.closedAs === 'no_evidence'
              ? 'error'
              : c.status === 'review'
                ? 'warning'
                : 'accent';
        items.push({
          id: `case:${c.id}:update:${c.history.length}`,
          category: 'cases',
          kind: 'update',
          tone,
          title: `Case #${c.no} · ${caseLabel(c)}`,
          description: `${c.title} — ${formatHistoryText(lastEvent.text, me.role)}`,
          href,
          at: lastAt,
        });
      }
      continue;
    }

    if (prefs.polls && c.status === 'polling' && st.active && p && !p.votes[me.id] && nowIso < p.endsAt) {
      items.push({
        id: `poll:${c.id}:r${p.round}`,
        category: 'polls',
        kind: 'action',
        tone: 'accent',
        title: `Vote on case #${c.no}`,
        description: `${c.title} · ${inr(c.amount)}`,
        href,
        at: p.openedAt,
      });
    }

    if (!prefs.cases) continue;

    if (OFFICE.includes(me.role) && c.status === 'submitted') {
      items.push({
        id: `queue:${c.id}:submitted`,
        category: 'cases',
        kind: 'action',
        tone: 'warning',
        title: `Approve case #${c.no} for poll`,
        description: `${c.title} · ${inr(c.amount)}`,
        href,
        at: lastAt,
      });
    }
    if (OFFICE.includes(me.role) && c.status === 'sanction' && !c.sanction[me.role as 'president' | 'secretary']) {
      items.push({
        id: `queue:${c.id}:sanction`,
        category: 'cases',
        kind: 'action',
        tone: 'accent',
        title: `Approve disbursement for #${c.no}`,
        description: `${c.title} · ${inr(c.amount)}`,
        href,
        at: lastAt,
      });
    }
    if (MANAGEMENT.includes(me.role) && c.status === 'review') {
      items.push({
        id: `queue:${c.id}:review:${c.polls.length}`,
        category: 'cases',
        kind: 'action',
        tone: 'warning',
        title: `Review case #${c.no} (poll not passed)`,
        description: `${c.title} · Decide whether to ask for evidence`,
        href,
        at: lastAt,
      });
    }
    if (me.role === 'treasurer' && c.status === 'disbursement') {
      items.push({
        id: `queue:${c.id}:disbursement`,
        category: 'cases',
        kind: 'action',
        tone: 'accent',
        title: `Disburse ${inr(c.amount)} for #${c.no}`,
        description: `${c.title} · Sanctioned by President & Secretary`,
        href,
        at: lastAt,
      });
    }
    if (me.role === 'committee' && c.status === 'handover') {
      items.push({
        id: `queue:${c.id}:handover`,
        category: 'cases',
        kind: 'action',
        tone: 'accent',
        title: `Hand over funds for #${c.no}`,
        description: `${c.title} · Capture handover photos to close case`,
        href,
        at: lastAt,
      });
    }
  }

  return items.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'action' ? -1 : 1;
    return b.at.localeCompare(a.at);
  });
}
