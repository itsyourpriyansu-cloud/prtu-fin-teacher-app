import { ArrowDownLeft, ArrowUpRight, Check, Sparkle, X } from '@phosphor-icons/react';
import { caseById, currentPoll, memberById, monthLabel, timeLeft } from './domain';
import type { DB, LedgerEntry, Task, WelfareCase } from './types';

export const modeShort = (m?: string) =>
  !m ? '' : m.startsWith('UPI') ? 'UPI' : m.startsWith('NetBanking') ? 'IMPS' : m.startsWith('Bank') ? 'Bank' : m.startsWith('Cash') ? 'Cash' : m;
export const signed = (n: number) => `${n < 0 ? '-' : '+'}₹${Math.abs(n).toLocaleString('en-IN')}`;
export const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export function ledgerTitle(db: DB, e: LedgerEntry) {
  if (e.type === 'opening') return 'Opening Corpus Balance';
  if (e.type === 'disbursement') return `Case #${caseById(db, e.caseId ?? '')?.caseNumber ?? ''} Disbursement`;
  return 'Monthly Subscription';
}

export function LedgerIcon({ e, size = 40 }: { e: LedgerEntry; size?: number }) {
  const [bg, Icon, color] =
    e.type === 'opening' ? ['var(--orange-soft)', Sparkle, '#ff7800'] : e.amount < 0 ? ['var(--pearl)', ArrowUpRight, '#000505'] : ['var(--emerald-soft)', ArrowDownLeft, '#01c479'];
  return (
    <span className="circle" style={{ width: size, height: size, background: bg }}>
      <Icon size={17} weight="bold" color={color} />
    </span>
  );
}

/** Ledger list row. `variant` home shows the month; ledger shows id and mode. */
export function LedgerRow({ db, e, variant, onClick }: { db: DB; e: LedgerEntry; variant: 'home' | 'ledger'; onClick?: () => void }) {
  const who = memberById(db, e.memberId ?? '')?.name ?? '';
  const sub =
    e.type === 'opening'
      ? e.note ?? 'PRTU District Fund · Verified'
      : e.type === 'disbursement'
        ? variant === 'home'
          ? `${modeShort(e.mode) === 'Bank' ? 'Bank NEFT' : modeShort(e.mode)} · Verified`
          : `${who} · ${(e.reference ?? '').slice(0, 8)} · ${modeShort(e.mode)}`
        : variant === 'home'
          ? `${who} · ${monthLabel(e.monthPaid ?? '')}`
          : `${who} · #${e.id} · ${modeShort(e.mode)}`;
  return (
    <button className="list-row" style={{ padding: '12px 14px', cursor: onClick ? 'pointer' : 'default' }} onClick={onClick}>
      <LedgerIcon e={e} />
      <span className="grow col" style={{ gap: 3 }}>
        <span className="t-title ellipsis">{ledgerTitle(db, e)}</span>
        <span className="sub ellipsis" style={{ fontSize: variant === 'ledger' ? '1.15rem' : undefined }}>{sub}</span>
      </span>
      <span className="amt" style={{ color: e.amount > 0 ? 'var(--emerald-text)' : 'var(--ink)' }}>{signed(e.amount)}</span>
    </button>
  );
}

/* ── Case row (S06) ── */
export function caseStatusInfo(c: WelfareCase): { label: string; kind: 'dot' | 'check' | 'x'; color: string; dotColor: string } {
  switch (c.status) {
    case 'awaiting_approval':
      return { label: 'Approval', kind: 'dot', color: 'var(--orange-text)', dotColor: 'var(--orange)' };
    case 'voting':
      return { label: 'Voting', kind: 'dot', color: 'var(--orange-text)', dotColor: 'var(--orange)' };
    case 'review':
      return { label: 'Review', kind: 'dot', color: 'var(--ink)', dotColor: 'var(--ink)' };
    case 'evidence':
      return { label: 'Evidence', kind: 'dot', color: 'var(--orange-text)', dotColor: 'var(--orange)' };
    case 'sanction':
      return { label: 'Sanction', kind: 'dot', color: 'var(--ink)', dotColor: 'var(--ink)' };
    case 'disbursement':
      return { label: 'Disburse', kind: 'dot', color: 'var(--ink)', dotColor: 'var(--ink)' };
    case 'handover':
      return { label: 'Handover', kind: 'check', color: 'var(--emerald-text)', dotColor: 'var(--emerald)' };
    case 'closed':
      return c.closingOutcome === 'completed'
        ? { label: 'Closed', kind: 'check', color: 'var(--emerald-text)', dotColor: 'var(--emerald)' }
        : c.closingOutcome === 'rejected'
          ? { label: 'Rejected', kind: 'x', color: 'var(--red-text)', dotColor: 'var(--red)' }
          : { label: 'Closed', kind: 'x', color: 'var(--gray-text)', dotColor: 'var(--gray)' };
  }
}

export function caseTint(c: WelfareCase): [string, string] {
  if (c.status === 'awaiting_approval' || c.status === 'voting' || c.status === 'evidence') return ['var(--orange-soft)', '#ff7800'];
  if (c.status === 'handover' || (c.status === 'closed' && c.closingOutcome === 'completed')) return ['var(--emerald-soft)', '#007a4b'];
  if (c.status === 'closed' && c.closingOutcome === 'rejected') return ['var(--red-soft)', '#d61022'];
  return ['var(--pearl)', '#000505'];
}

export function caseMeta(db: DB, c: WelfareCase, now: number) {
  const who = memberById(db, c.applicantId)?.name ?? '';
  const p = currentPoll(c);
  if (c.status === 'voting' && p) return `${who} · Poll #${p.round} · ${timeLeft(p.closesAt - now)}`;
  if (c.status === 'sanction') return `${who} · Co-Sanction (${Number(!!c.sanction.president) + Number(!!c.sanction.secretary)}/2)`;
  if (c.status === 'awaiting_approval') return `${who} · Stage 1 Approval`;
  if (c.status === 'review') return `${who} · Poll #${p?.round ?? 1} not passed`;
  if (c.status === 'evidence') return `${who} · Evidence requested`;
  if (c.status === 'disbursement') return `${who} · Ready to disburse`;
  if (c.status === 'handover') return `${who} · Disbursed`;
  return `${who} · ${c.closingOutcome === 'completed' ? 'Completed' : c.closingOutcome === 'rejected' ? 'Rejected' : 'Closed'}`;
}

export function CaseRow({ db, c, now, onClick }: { db: DB; c: WelfareCase; now: number; onClick: () => void }) {
  const [bg, fg] = caseTint(c);
  const st = caseStatusInfo(c);
  return (
    <button className="list-row" style={{ padding: '14px 14px' }} onClick={onClick}>
      <span className="circle" style={{ width: 42, height: 42, background: bg, color: fg, font: '700 1.6rem/1 var(--fh)' }}>{c.category[0]}</span>
      <span className="grow col" style={{ gap: 4 }}>
        <span className="t-title14 ellipsis">#{c.caseNumber} · {c.title}</span>
        <span className="sub ellipsis" style={{ fontSize: '1.2rem' }}>{caseMeta(db, c, now)}</span>
      </span>
      <span className="col" style={{ alignItems: 'flex-end', gap: 4 }}>
        <span className="amt" style={{ fontSize: '1.4rem' }}>{inr(c.amount)}</span>
        <span className="row gap4" style={{ font: '600 1.15rem/1 var(--fb)', color: st.color, whiteSpace: 'nowrap' }}>
          {st.kind === 'dot' ? (
            <i style={{ width: 6, height: 6, borderRadius: 999, background: st.dotColor, flex: 'none' }} />
          ) : st.kind === 'check' ? (
            <Check size={12} weight="bold" color={st.color} />
          ) : (
            <X size={12} weight="bold" color={st.color} />
          )}
          {st.label}
        </span>
      </span>
    </button>
  );
}

/* ── Ember spotlight copy per task ── */
export function spotlight(db: DB, t: Task, now: number) {
  const c = t.caseId ? caseById(db, t.caseId) : undefined;
  const who = c ? memberById(db, c.applicantId)?.name ?? '' : '';
  const amt = c ? inr(c.amount) : '';
  switch (t.kind) {
    case 'vote': {
      const p = currentPoll(c!)!;
      return { label: `Needs your vote · Poll #${p.round}`, title: `Vote on Case #${c!.caseNumber} · Closes ${timeLeft(p.closesAt - now)}`, sub: `${who} · ${c!.title} · ${amt}`, cta: 'Vote' };
    }
    case 'disburse':
      return { label: 'Needs disbursement · Stage 6', title: `Disburse Case #${c!.caseNumber} · ${amt}`, sub: 'Dual co-sanctioned · Ready for UTR', cta: 'Pay' };
    case 'approve':
      return { label: 'Needs approval · Stage 1', title: `Review Case #${c!.caseNumber} · ${amt}`, sub: `${who} · ${c!.title}`, cta: 'Review' };
    case 'sanction':
      return { label: 'Needs co-sanction · Stage 5', title: `Sign Case #${c!.caseNumber} · ${amt}`, sub: `${who} · ${c!.sanction.president || c!.sanction.secretary ? '1 of 2 signed' : '0 of 2 signed'}`, cta: 'Sign' };
    case 'review':
      return { label: 'Needs review · Stage 3', title: `Review Case #${c!.caseNumber} · ${amt}`, sub: `${who} · Poll did not pass`, cta: 'Review' };
    case 'handover':
      return { label: 'Needs handover · Stage 7', title: `Hand over Case #${c!.caseNumber}`, sub: `${who} · ${amt} released`, cta: 'Record' };
    case 'evidence':
      return { label: 'Evidence requested · Stage 4', title: `Add evidence · Case #${c!.caseNumber}`, sub: 'Committee asked for supporting documents', cta: 'Add' };
    case 'dues':
      return { label: 'Dues due · Grace month', title: t.title, sub: t.subtitle, cta: 'Pay' };
  }
}

/** Send a task to the screen or sheet that completes it. */
export function runTask(t: Task, me: string, openSheet: (s: import('./store').Sheet) => void, go: (p: string) => void) {
  const id = t.caseId ?? '';
  switch (t.kind) {
    case 'vote':
      return go(`/cases/${id}`);
    case 'dues':
      return openSheet({ kind: 'dues', memberId: me });
    case 'approve':
      return openSheet({ kind: 'approve', caseId: id });
    case 'review':
      return openSheet({ kind: 'review', caseId: id });
    case 'evidence':
      return openSheet({ kind: 'evidence', caseId: id });
    case 'sanction':
      return openSheet({ kind: 'sanction', caseId: id });
    case 'disburse':
      return openSheet({ kind: 'disburse', caseId: id });
    case 'handover':
      return openSheet({ kind: 'handover', caseId: id });
  }
}
