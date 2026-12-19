import { describe, expect, it } from 'vitest';
import { seed } from './seed';
import { DomainError, MOVED_ON, caseById, currentPoll, fundBalance, memberStatus, monthOf, reduce, tasksFor, addMonths } from './domain';
import type { DB } from './types';

const NOW = new Date(2026, 11, 19, 10, 0).getTime();
const DAY = 86_400_000;
const fresh = (): DB => seed(NOW);
const throws = (fn: () => unknown, msg?: string | RegExp) => {
  expect(fn).toThrow(DomainError);
  if (msg) expect(fn).toThrow(msg);
};

describe('PRTU welfare domain', () => {
  it('seeds 60 teachers, 12 cases and the demo corpus', () => {
    const db = fresh();
    expect(db.members).toHaveLength(60);
    expect(db.cases.map((c) => c.caseNumber)).toEqual(Array.from({ length: 12 }, (_, i) => 1001 + i));
    expect(fundBalance(db)).toBe(1_174_700);
    const active = db.members.filter((m) => memberStatus(db, m.id, NOW).active).length;
    expect(active).toBe(48);
    expect(new Set(db.cases.map((c) => c.status)).size).toBe(8);
  });

  it('gives the 8 demo accounts their roles and standing', () => {
    const db = fresh();
    expect(db.members.slice(0, 8).map((m) => m.role)).toEqual(['Admin', 'President', 'Secretary', 'Treasurer', 'Committee', 'Committee', 'Member', 'Member']);
    const sunitha = memberStatus(db, 'M007', NOW);
    expect(sunitha.active).toBe(true);
    expect(sunitha.streak).toBe(24);
    expect(sunitha.currentDue).toBe(true);
    const arjun = memberStatus(db, 'M008', NOW);
    expect(arjun.active).toBe(false);
    expect(arjun.streak).toBe(5);
    expect(arjun.monthsToActive).toBe(7);
  });

  it('a member cannot act on their own case', () => {
    const db = fresh();
    const c = db.cases.find((x) => x.status === 'awaiting_approval')!;
    const db2 = reduce(db, 'M001', { type: 'setRole', memberId: c.applicantId, role: 'President' }, NOW);
    throws(() => reduce(db2, c.applicantId, { type: 'approve', caseId: c.id, expectedStatus: 'awaiting_approval' }, NOW), 'own case');
    const v = db.cases.find((x) => x.status === 'voting')!;
    throws(() => reduce(db, v.applicantId, { type: 'vote', caseId: v.id, expectedStatus: 'voting', choice: 'yes' }, NOW), 'own case');
  });

  it('allows only one open case per member', () => {
    const db = fresh();
    const kavitha = caseById(db, 'C1007')!.applicantId;
    throws(
      () => reduce(db, kavitha, { type: 'createCase', category: 'Medical', title: 'Second request', beneficiary: 'Self', relation: 'Self', amount: 5000, description: 'Another emergency that needs more support.', documents: [] }, NOW),
      'already have Case #1007',
    );
  });

  it('gates voting and raising cases on active membership', () => {
    const db = fresh();
    throws(() => reduce(db, 'M008', { type: 'vote', caseId: 'C1007', expectedStatus: 'voting', choice: 'yes' }, NOW), 'Active membership');
    throws(() => reduce(db, 'M008', { type: 'createCase', category: 'Medical', title: 'Hospital bills', beneficiary: 'Self', relation: 'Self', amount: 5000, description: 'Hospital bills after a sudden illness.', documents: [] }, NOW), 'Active membership');
    const ok = reduce(db, 'M007', { type: 'vote', caseId: 'C1007', expectedStatus: 'voting', choice: 'yes' }, NOW);
    expect(currentPoll(caseById(ok, 'C1007')!)!.votes.M007).toBe('yes');
  });

  it('keeps Simulate Votes Admin-only', () => {
    const db = fresh();
    throws(() => reduce(db, 'M002', { type: 'simulateVotes', caseId: 'C1007', expectedStatus: 'voting' }, NOW), 'Admin');
    const before = Object.keys(currentPoll(caseById(db, 'C1007')!)!.votes).length;
    const after = reduce(db, 'M001', { type: 'simulateVotes', caseId: 'C1007', expectedStatus: 'voting', count: 5 }, NOW);
    expect(Object.keys(currentPoll(caseById(after, 'C1007')!)!.votes).length).toBe(before + 5);
  });

  it('locks the Admin out of changing their own role', () => {
    const db = fresh();
    throws(() => reduce(db, 'M001', { type: 'setRole', memberId: 'M001', role: 'Member' }, NOW), 'own role');
    throws(() => reduce(db, 'M002', { type: 'setRole', memberId: 'M007', role: 'Committee' }, NOW), 'Only the Admin');
  });

  it('rejects stale actions with "This case has moved on"', () => {
    const db = fresh();
    const next = reduce(db, 'M002', { type: 'approve', caseId: 'C1009', expectedStatus: 'awaiting_approval' }, NOW);
    throws(() => reduce(next, 'M003', { type: 'approve', caseId: 'C1009', expectedStatus: 'awaiting_approval' }, NOW), MOVED_ON);
  });

  it('passes polls on more than half of Yes + No and expires them', () => {
    let db = fresh();
    throws(() => reduce(db, 'M001', { type: 'closePoll', caseId: 'C1007', expectedStatus: 'voting' }, NOW), 'President or Secretary');
    const later = currentPoll(caseById(db, 'C1007')!)!.closesAt + 1;
    db = reduce(db, 'M001', { type: 'expirePolls' }, later);
    expect(caseById(db, 'C1007')!.status).toBe('sanction');
    expect(caseById(db, 'C1008')!.status).toBe('review');
  });

  it('needs both President and Secretary before disbursement', () => {
    let db = fresh();
    expect(caseById(db, 'C1006')!.status).toBe('sanction');
    throws(() => reduce(db, 'M002', { type: 'sanction', caseId: 'C1006', expectedStatus: 'sanction' }, NOW), 'already sanctioned');
    db = reduce(db, 'M003', { type: 'sanction', caseId: 'C1006', expectedStatus: 'sanction' }, NOW);
    expect(caseById(db, 'C1006')!.status).toBe('disbursement');
    expect(tasksFor(db, 'M004', NOW).some((t) => t.kind === 'disburse' && t.caseId === 'C1006')).toBe(true);
  });

  it('keeps the ledger append-only through payout and handover', () => {
    let db = fresh();
    const before = db.ledger.map((e) => e.id);
    const bal = fundBalance(db);
    db = reduce(db, 'M004', { type: 'disburse', caseId: 'C1011', expectedStatus: 'disbursement', mode: 'Bank Transfer', reference: 'UTR998877' }, NOW);
    expect(db.ledger.slice(0, before.length).map((e) => e.id)).toEqual(before);
    expect(fundBalance(db)).toBe(bal - 30000);
    db = reduce(db, 'M005', { type: 'handover', caseId: 'C1011', expectedStatus: 'handover', notes: 'Handed over to family.', photos: [{ name: 'p.jpg', dataUrl: 'data:x' }] }, NOW + DAY);
    expect(caseById(db, 'C1011')!).toMatchObject({ status: 'closed', closingOutcome: 'completed' });
  });

  it('records dues only for unpaid past or current months', () => {
    const db = fresh();
    const cur = monthOf(NOW);
    const paid = reduce(db, 'M007', { type: 'pay', memberId: 'M007', months: [cur], mode: 'UPI (GPay / PhonePe)' }, NOW);
    expect(memberStatus(paid, 'M007', NOW).unpaid).toEqual([]);
    throws(() => reduce(paid, 'M007', { type: 'pay', memberId: 'M007', months: [cur], mode: 'UPI' }, NOW), 'already paid');
    throws(() => reduce(db, 'M007', { type: 'pay', memberId: 'M007', months: [addMonths(cur, 1)], mode: 'UPI' }, NOW), 'future');
    throws(() => reduce(db, 'M007', { type: 'pay', memberId: 'M008', months: [cur], mode: 'UPI' }, NOW), 'Treasurer or Admin');
    expect(() => reduce(db, 'M004', { type: 'pay', memberId: 'M008', months: [cur], mode: 'Cash · Receipt' }, NOW)).not.toThrow();
  });
});
