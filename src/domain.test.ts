import { describe, expect, it } from 'vitest';
import { addMonths, balance, canViewPollResults, DEFAULT_NOTIFICATION_PREFS, formatHistoryText, memberStatus, monthKey, notificationsFor, passes, reduce, statusIndex, tasksFor, type Action } from './domain';
import { seed } from './seed';
import type { DB } from './types';

const now = new Date(2026, 11, 14, 12);
const run = (db: DB, who: string, a: Action, at = now) => reduce(db, who, a, at);
const input = { title: 'Eye surgery for mother', category: 'medical' as const, beneficiary: 'Mother', relation: 'Mother', amount: 30000, description: 'Cataract surgery advised by the doctor at Sarojini.', docs: [] };

describe('membership', () => {
  const m = { id: 'x', name: 'X', phone: '', school: '', district: '', role: 'member' as const, joined: '2025-01' };
  const months = (from: string, n: number) => Array.from({ length: n }, (_, i) => addMonths(from, i));

  it('becomes active after 12 continuous months; current month is grace', () => {
    expect(memberStatus(m, new Set(months('2025-01', 11)), '2025-12').active).toBe(false);
    const st = memberStatus(m, new Set(months('2025-01', 12)), '2026-01'); // Jan 2026 unpaid but not yet late
    expect(st).toMatchObject({ streak: 12, active: true, dues: ['2026-01'] });
  });

  it('a missed month breaks the streak until it is paid', () => {
    const paid = new Set(months('2025-01', 14));
    paid.delete('2025-10');
    expect(memberStatus(m, paid, '2026-02').active).toBe(false);
  });
});

describe('poll rule', () => {
  it('passes only when Yes is over 50% of Yes+No', () => {
    expect(passes({ yes: 6, no: 4 })).toBe(true);
    expect(passes({ yes: 5, no: 5 })).toBe(false);
    expect(passes({ yes: 0, no: 0 })).toBe(false);
  });
});

describe('case flow', () => {
  const db0 = seed(now);
  const voters = [...statusIndex(db0, monthKey(now))].filter(([id, s]) => s.active && id !== 'm7').map(([id]) => id);

  it('seed keeps demo accounts in the expected states and covers every status, category, and outcome', () => {
    const st = statusIndex(db0, monthKey(now));
    expect(st.get('m7')!.active).toBe(true);
    expect(st.get('m8')!.active).toBe(false);
    expect(new Set(db0.cases.map((c) => c.status)).size).toBe(8);
    expect(new Set(db0.cases.map((c) => c.category)).size).toBe(7);
    expect(new Set(db0.cases.filter((c) => c.status === 'closed').map((c) => c.closedAs))).toEqual(
      new Set(['completed', 'rejected', 'no_evidence']),
    );
    expect(db0.cases.some((c) => c.polls.length === 2)).toBe(true);
    expect(db0.cases.filter((c) => c.docs.some((d) => Boolean(d.img))).length).toBeGreaterThanOrEqual(3);
  });

  it('subscriptions record payment mode and receipt reference on the ledger', () => {
    const unpaid = db0.members.find((m) => statusIndex(db0, monthKey(now)).get(m.id)!.dues.length > 0)!;
    const dueMonth = statusIndex(db0, monthKey(now)).get(unpaid.id)!.dues[0];
    const db = run(db0, 'm1', { type: 'pay', memberId: unpaid.id, months: [dueMonth], mode: 'UPI (GPay / PhonePe)', ref: 'PRTU-UPI-901234' });
    const entry = db.ledger[db.ledger.length - 1];
    expect(entry.ref).toBe('PRTU-UPI-901234');
    expect(entry.note).toContain('UPI');
  });

  it('runs Case Master → Poll → Sanction → Disburse → Handover → Closed', () => {
    let db = run(db0, 'm17', { type: 'createCase', input });
    const id = db.cases[0].id;
    expect(() => run(db, 'm17', { type: 'approve', caseId: id })).toThrow(/President/);
    db = run(db, 'm3', { type: 'approve', caseId: id });
    expect(() => run(db, 'm8', { type: 'vote', caseId: id, vote: 'yes' })).toThrow(/active/);
    expect(() => run(db, 'm17', { type: 'vote', caseId: id, vote: 'yes' })).toThrow(/own case/);
    for (const v of voters.filter((x) => x !== 'm17').slice(0, 5)) db = run(db, v, { type: 'vote', caseId: id, vote: 'yes' });
    db = run(db, 'm2', { type: 'closePoll', caseId: id });
    expect(db.cases[0].status).toBe('sanction');
    db = run(db, 'm2', { type: 'sanction', caseId: id });
    expect(() => run(db, 'm2', { type: 'sanction', caseId: id })).toThrow(/already/);
    db = run(db, 'm3', { type: 'sanction', caseId: id });
    const before = balance(db.ledger);
    db = run(db, 'm4', { type: 'disburse', caseId: id, mode: 'UPI', ref: 'UPI123456' });
    expect(balance(db.ledger)).toBe(before - 30000);
    expect(() => run(db, 'm5', { type: 'handover', caseId: id, note: 'Given', docs: [] })).toThrow(/photo/);
    db = run(db, 'm5', { type: 'handover', caseId: id, note: 'Given at home', docs: [{ id: 'p', name: 'p.jpg', kind: 'handover', img: 'data:', at: '', by: 'm5' }] });
    expect(db.cases[0]).toMatchObject({ status: 'closed', closedAs: 'completed' });
  });

  it('failed poll → management → evidence → re-poll; deadline auto-closes', () => {
    let db = run(db0, 'm17', { type: 'createCase', input });
    const id = db.cases[0].id;
    db = run(db, 'm2', { type: 'approve', caseId: id });
    db = run(db, voters[0], { type: 'vote', caseId: id, vote: 'no' });
    db = run(db, 'system', { type: 'expirePolls' }, new Date(+now + 2 * 864e5));
    expect(db.cases[0].status).toBe('polling'); // still open before 3-day deadline
    db = run(db, 'system', { type: 'expirePolls' }, new Date(+now + 3 * 864e5));
    expect(db.cases[0].status).toBe('review');
    expect(tasksFor(db, db.members[4], statusIndex(db).get('m5')!).some((t) => t.text.startsWith('Review'))).toBe(true);
    db = run(db, 'm5', { type: 'requestEvidence', caseId: id, note: 'Need bills' });
    expect(() => run(db, 'm2', { type: 'submitEvidence', caseId: id, note: 'x', docs: [] })).toThrow(/applicant/);
    db = run(db, 'm17', { type: 'submitEvidence', caseId: id, note: 'Bills attached', docs: [{ id: 'd', name: 'bill.pdf', kind: 'evidence', at: '', by: 'm17' }] });
    expect(db.cases[0].status).toBe('polling');
    expect(db.cases[0].polls).toHaveLength(2);
  });

  it('blocks a second open case and amounts over the cap', () => {
    const db = run(db0, 'm17', { type: 'createCase', input });
    expect(() => run(db, 'm17', { type: 'createCase', input })).toThrow(/already/);
    expect(() => run(db0, 'm17', { type: 'createCase', input: { ...input, amount: 200000 } })).toThrow(/between/);
  });

  it('subscriptions: no double payment, no months before joining', () => {
    const m8 = db0.members.find((m) => m.id === 'm8')!;
    const due = statusIndex(db0, monthKey(now)).get('m8')!.dues;
    const db = due.length ? run(db0, 'm8', { type: 'pay', memberId: 'm8', months: due }) : db0;
    expect(statusIndex(db, monthKey(now)).get('m8')!.dues).toEqual([]);
    expect(() => run(db, 'm8', { type: 'pay', memberId: 'm8', months: [addMonths(m8.joined, -1)] })).toThrow(/outside/);
    expect(() => run(db, 'm8', { type: 'pay', memberId: 'm7', months: [monthKey(now)] })).toThrow(/own dues/);
  });

  it('admin fund settings: role-gated, validated, and immediately applied', () => {
    const updated = { fee: 200, activeAfter: 5, caseMin: 2000, caseCap: 150000, pollDays: 5 };
    expect(() => run(db0, 'm2', { type: 'updateSettings', settings: updated })).toThrow(/Admin/);
    expect(() => run(db0, 'm1', { type: 'updateSettings', settings: { ...updated, caseCap: 1000 } })).toThrow(/at least/);
    expect(() => run(db0, 'm1', { type: 'updateSettings', settings: { ...updated, pollDays: 0 } })).toThrow(/between 1 and 30/);

    let db = run(db0, 'm1', { type: 'updateSettings', settings: updated });
    expect(db.settings).toEqual(updated);
    // m8 (5-month tenure) becomes active once activeAfter is lowered to 5
    expect(statusIndex(db, monthKey(now)).get('m8')!.active).toBe(true);
    // New case respects updated caseCap and pollDays
    db = run(db, 'm17', { type: 'createCase', input: { ...input, amount: 120000 } });
    const id = db.cases[0].id;
    db = run(db, 'm2', { type: 'approve', caseId: id });
    expect(db.cases[0].history[db.cases[0].history.length - 1].text).toContain('5 days');
    // New subscription payment charges the updated fee (₹200)
    const unpaidMember = db.members.find((m) => statusIndex(db, monthKey(now)).get(m.id)!.dues.length > 0)!;
    const dueMonth = statusIndex(db, monthKey(now)).get(unpaidMember.id)!.dues[0];
    const before = balance(db.ledger);
    db = run(db, 'm1', { type: 'pay', memberId: unpaidMember.id, months: [dueMonth] });
    expect(balance(db.ledger)).toBe(before + 200);
  });

  it('notifications: surfaces actions, case updates, and respects user preferences', () => {
    const db = run(db0, 'm17', { type: 'createCase', input });
    const id = db.cases[0].id;
    const afterApprove = run(db, 'm2', { type: 'approve', caseId: id });
    const st = statusIndex(afterApprove, monthKey(now));

    // Applicant gets an informational update when President approves their case for poll
    const applicant = afterApprove.members.find((m) => m.id === 'm17')!;
    const applicantNotifs = notificationsFor(afterApprove, applicant, st.get('m17')!, DEFAULT_NOTIFICATION_PREFS, now);
    expect(applicantNotifs.some((n) => n.kind === 'update' && n.href === `#/cases/${id}`)).toBe(true);

    // Another active member gets an actionable poll vote notification
    const voter = afterApprove.members.find((m) => m.id === 'm7')!;
    const voterNotifs = notificationsFor(afterApprove, voter, st.get('m7')!, DEFAULT_NOTIFICATION_PREFS, now);
    expect(voterNotifs.some((n) => n.category === 'polls' && n.kind === 'action' && n.href === `#/cases/${id}`)).toBe(true);

    // Turning off poll alerts hides poll notifications while keeping dues/case alerts intact
    const mutedPolls = notificationsFor(afterApprove, voter, st.get('m7')!, { ...DEFAULT_NOTIFICATION_PREFS, polls: false }, now);
    expect(mutedPolls.some((n) => n.category === 'polls')).toBe(false);
  });

  it('poll results visibility: restricted strictly to Admin', () => {
    expect(canViewPollResults('admin')).toBe(true);
    for (const r of ['president', 'secretary', 'treasurer', 'committee', 'member'] as const) {
      expect(canViewPollResults(r)).toBe(false);
    }

    const sample = 'Poll round 1 closed: 18 yes · 4 no · 2 N/A — passed';
    expect(formatHistoryText(sample, 'admin')).toBe(sample);
    expect(formatHistoryText(sample, 'member')).toBe('Poll round 1 closed');
    expect(formatHistoryText(sample, 'president')).toBe('Poll round 1 closed');
    expect(formatHistoryText('Case raised', 'member')).toBe('Case raised');

    // Closed poll notification to a non-admin applicant must not leak vote counts
    let db = run(db0, 'm17', { type: 'createCase', input });
    const id = db.cases[0].id;
    db = run(db, 'm2', { type: 'approve', caseId: id });
    db = run(db, voters[0], { type: 'vote', caseId: id, vote: 'yes' });
    db = run(db, 'm2', { type: 'closePoll', caseId: id });
    const st = statusIndex(db, monthKey(now));
    const applicant = db.members.find((m) => m.id === 'm17')!;
    const notifs = notificationsFor(db, applicant, st.get('m17')!, DEFAULT_NOTIFICATION_PREFS, now);
    const closedNotif = notifs.find((n) => n.href === `#/cases/${id}`);
    expect(closedNotif?.description).toContain('Poll round 1 closed');
    expect(closedNotif?.description).not.toMatch(/\d+\s+yes/i);
  });
});
