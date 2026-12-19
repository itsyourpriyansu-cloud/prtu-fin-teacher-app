import { motion } from 'motion/react';
import { useState } from 'react';
import { ArrowRight, CaretRight, Check, LockSimple, X } from '@phosphor-icons/react';
import { canSeeTally, caseById, currentPoll, dateLabel, isActive, isManagement, isOfficeBearer, memberById, memberStatus, stageNumber, tally, timeLeft } from '../domain';
import { inr } from '../parts';
import { go, useStore } from '../store';
import { Avatar, Empty, Filters, ILock, IShare, Stages, TopBar, spring } from '../ui';
import type { DB, Member, VoteChoice, WelfareCase } from '../types';

export function stageName(c: WelfareCase) {
  const p = currentPoll(c);
  switch (c.status) {
    case 'awaiting_approval': return 'Awaiting Approval';
    case 'voting': return 'Voting Open';
    case 'review': return `Poll #${p?.round ?? 1} Did Not Pass`;
    case 'evidence': return 'Evidence Requested';
    case 'sanction': return 'Dual Co-Sanction';
    case 'disbursement': return 'Ready to Disburse';
    case 'handover': return 'Handover Verification';
    case 'closed': return c.closingOutcome === 'completed' ? 'Closed & Archived' : c.closingOutcome === 'rejected' ? 'Rejected' : 'Closed · No Evidence';
  }
}

export function stageHint(c: WelfareCase, now: number) {
  const p = currentPoll(c);
  const signed = Number(!!c.sanction.president) + Number(!!c.sanction.secretary);
  switch (c.status) {
    case 'awaiting_approval': return 'President / Secretary';
    case 'voting': return `Poll #${p!.round} · ${timeLeft(p!.closesAt - now)} left`;
    case 'review': return 'Management review';
    case 'evidence': return 'Applicant to respond';
    case 'sanction': return `${signed} of 2 signed`;
    case 'disbursement': return 'Treasurer payout';
    case 'handover': return 'Committee proof';
    case 'closed': return c.closingOutcome === 'completed' ? 'Completed' : 'Archived';
  }
}

const roleOf = (db: DB, id: string) => (id === 'system' ? 'Auto-close' : memberById(db, id)?.role ?? '');
const nameOf = (db: DB, id: string) => (id === 'system' ? 'System' : memberById(db, id)?.name ?? '');

export function CaseDetail({ id }: { id: string }) {
  const { db, now, me, dispatch, openSheet, openModal, toast } = useStore();
  const [docFilter, setDocFilter] = useState<'all' | 'request' | 'handover'>('all');
  const c = caseById(db, id);
  if (!me) return null;
  if (!c)
    return (
      <div className="screen no-dock">
        <TopBar title="Case" fallback="/cases" />
        <Empty title="Case not found" body="This case may have been removed with a demo reset." action={<button className="btn pearl" onClick={() => go('/cases')}>Back to Cases</button>} />
      </div>
    );

  const applicant = memberById(db, c.applicantId)!;
  const own = c.applicantId === me.id;
  const n = stageNumber(c.status);
  const poll = currentPoll(c);
  const myVote = poll?.votes[me.id];
  const st = memberStatus(db, me.id, now);
  const admin = canSeeTally(me.role);
  const expected = c.status;

  const allDocs = [
    ...c.documents.map((d) => ({ ...d, group: 'request' as const })),
    ...(c.handover?.photos ?? []).map((d) => ({ ...d, group: 'handover' as const })),
  ];
  const visibleDocs = allDocs.filter((d) => docFilter === 'all' || d.group === docFilter);

  const share = async () => {
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title: `PRTU Case #${c.caseNumber}`, text: `${applicant.name} · ${c.title} · ${inr(c.amount)}`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast('Case link copied');
      }
    } catch {
      /* share sheet dismissed */
    }
  };

  // Governance action strictly scoped to capability matrix (doc/01).
  let cta: { label: string; on: () => void } | null = null;
  if (!own) {
    if (c.status === 'awaiting_approval' && isOfficeBearer(me.role)) cta = { label: 'Review & Approve', on: () => openSheet({ kind: 'approve', caseId: c.id }) };
    if (c.status === 'voting' && isOfficeBearer(me.role))
      cta = {
        label: 'Close Poll Early & Advance',
        on: () =>
          openModal({
            kind: 'confirm',
            title: 'Close poll early?',
            body: `Poll #${poll!.round} will close now and the case advances based on the current votes.`,
            confirm: 'Close Poll',
            onConfirm: () => {
              if (dispatch({ type: 'closePoll', caseId: c.id, expectedStatus: expected })) toast(`Poll #${poll!.round} closed`);
            },
          }),
      };
    if (c.status === 'review' && isManagement(me.role)) cta = { label: 'Review Case', on: () => openSheet({ kind: 'review', caseId: c.id }) };
    if (c.status === 'sanction' && isOfficeBearer(me.role) && !c.sanction[me.role === 'President' ? 'president' : 'secretary']) cta = { label: 'Approve Co-Sanction', on: () => openSheet({ kind: 'sanction', caseId: c.id }) };
    if (c.status === 'disbursement' && me.role === 'Treasurer') cta = { label: `Disburse ${inr(c.amount)}`, on: () => openSheet({ kind: 'disburse', caseId: c.id }) };
    if (c.status === 'handover' && me.role === 'Committee') cta = { label: 'Record Handover Proof', on: () => openSheet({ kind: 'handover', caseId: c.id }) };
  } else if (c.status === 'evidence') cta = { label: 'Add Evidence', on: () => openSheet({ kind: 'evidence', caseId: c.id }) };

  const vote = (choice: VoteChoice) => {
    if (dispatch({ type: 'vote', caseId: c.id, expectedStatus: expected, choice })) toast(`Vote ${myVote ? 'changed' : 'cast'} on Case #${c.caseNumber} · Saved`);
  };

  return (
    <>
      <div className={`screen no-dock${cta ? ' has-cta' : ''}`}>
        <TopBar title={`Case #${c.caseNumber}`} fallback="/cases" right={<button className="icon-btn" aria-label="Share case" onClick={share}><IShare /></button>} />

        <section className="card" style={{ borderRadius: 20, padding: '14px 16px 16px', boxShadow: 'var(--sh-btn)' }}>
          <div className="row between gap8" style={{ marginBottom: 14, flexWrap: 'wrap' }}>
            <span style={{ font: '600 1.35rem/1.25 var(--fh)', color: 'var(--ink)' }}>Stage {n} of 8 · {stageName(c)}</span>
            <span className="num" style={{ font: '600 1.2rem/1.2 var(--fb)', color: c.status === 'closed' && c.closingOutcome === 'completed' ? 'var(--emerald-text)' : 'var(--orange-text)', whiteSpace: 'nowrap' }}>{stageHint(c, now)}</span>
          </div>
          <Stages n={n} />
        </section>

        <section className="card" style={{ padding: 18, marginTop: 12 }}>
          <button className="row gap12" style={{ textAlign: 'left', width: '100%' }} onClick={() => go(`/members/${applicant.id}`)}>
            <Avatar m={applicant} size={46} db={db} now={now} dot />
            <span className="grow col" style={{ gap: 3 }}>
              <span className="t-title14 ellipsis">{applicant.name}</span>
              <span className="sub ellipsis">{applicant.school} · {applicant.district}</span>
            </span>
            <span className="chip pearl sm">{c.category}</span>
          </button>

          <h2 className="h-card" style={{ fontSize: '1.85rem', marginTop: 14 }}>{c.title}</h2>
          <div className="sub" style={{ marginTop: 4 }}>
            Beneficiary: {c.relation === 'Self' ? 'Self' : `${c.beneficiary} (${c.relation})`} · Raised {dateLabel(c.createdAt)}
          </div>
          <div className="num" style={{ font: '700 3rem/1.15 var(--fh)', letterSpacing: '-0.025em', color: 'var(--ink)', marginTop: 12 }}>{inr(c.amount)}</div>
          <p style={{ font: '400 1.4rem/1.48 var(--fb)', color: 'var(--body)', margin: '8px 0 0' }}>{c.description}</p>

          {allDocs.length > 0 && (
            <div style={{ marginTop: 16 }}>
              {c.handover && c.documents.length > 0 && (
                <div style={{ marginBottom: 10 }}>
                  <Filters<'all' | 'request' | 'handover'>
                    inline
                    value={docFilter}
                    onChange={setDocFilter}
                    label="Document filter"
                    options={[
                      { id: 'all', label: `All (${allDocs.length})` },
                      { id: 'request', label: `Request & Evidence (${c.documents.length})` },
                      { id: 'handover', label: `Handover (${c.handover.photos.length})` },
                    ]}
                  />
                </div>
              )}
              <div className="row gap10" style={{ overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: 2 }}>
                {visibleDocs.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => openModal({ kind: 'photo', src: d.dataUrl, name: d.name })}
                    className="col"
                    style={{ flex: 'none', width: 92, gap: 6, textAlign: 'left' }}
                    aria-label={`Open ${d.name}`}
                  >
                    <span style={{ width: 92, height: 74, borderRadius: 14, overflow: 'hidden', border: d.group === 'handover' ? '1.5px solid var(--emerald)' : '1px solid var(--card-line)', background: 'var(--canvas)', display: 'block' }}>
                      <img src={d.dataUrl} alt={d.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </span>
                    <span className="ellipsis" style={{ font: '500 1.1rem/1.2 var(--fb)', color: 'var(--gray-text)', width: '100%' }}>{d.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {own && c.status !== 'closed' && <SelfGuard />}

        {c.status === 'voting' && poll && !own && (
          st.active ? (
            <section className="card" style={{ padding: 18, marginTop: 12 }}>
              <div className="row between gap8">
                <span className="label">Cast your vote</span>
                <span style={{ font: '500 1.15rem/1.2 var(--fb)', color: 'var(--gray-text)' }}>Change anytime until close</span>
              </div>
              <div className="row gap8" style={{ marginTop: 14 }}>
                {(['yes', 'no', 'na'] as VoteChoice[]).map((v) => {
                  const on = myVote === v;
                  const label = v === 'yes' ? 'Yes' : v === 'no' ? 'No' : 'N/A';
                  return (
                    <motion.button
                      key={v}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => vote(v)}
                      aria-pressed={on}
                      className="row"
                      style={{ position: 'relative', flex: 1, minHeight: 46, justifyContent: 'center', gap: 5, borderRadius: 999, background: 'var(--pearl)', font: '600 1.4rem/1 var(--fh)', color: on ? '#fff' : 'var(--ink)', isolation: 'isolate' }}
                    >
                      {on && <motion.span layoutId="vote-pill" transition={spring} style={{ position: 'absolute', inset: 0, borderRadius: 999, background: 'var(--ink)', zIndex: -1 }} />}
                      {on && <Check size={14} weight="bold" color="#fff" />}
                      {label}
                    </motion.button>
                  );
                })}
              </div>
              <div style={{ font: '400 1.2rem/1.35 var(--fb)', color: 'var(--gray-text)', marginTop: 10 }}>Active members only · Applicant cannot vote</div>
            </section>
          ) : (
            <VoteLock streak={st.streak} need={db.settings.activeMonthsRequired} />
          )
        )}

        {c.status === 'voting' && poll && admin && <Tally db={db} c={c} now={now} onSimulate={() => { if (dispatch({ type: 'simulateVotes', caseId: c.id, expectedStatus: expected, count: 10 })) toast('10 demo votes added'); }} />}

        {!admin && c.polls.some((p) => p.closedAt) && ['review', 'evidence'].includes(c.status) && (
          <section className="card" style={{ borderRadius: 20, padding: 16, marginTop: 12 }}>
            <span className="chip pearl sm">Poll round {c.polls.filter((p) => p.closedAt).length} closed</span>
            <div style={{ font: '700 1.5rem/1.25 var(--fh)', color: 'var(--ink)', marginTop: 10 }}>Voting has ended for this round</div>
            <div style={{ font: '400 1.3rem/1.4 var(--fb)', color: 'var(--gray-text)', marginTop: 5 }}>
              Vote tallies remain private. {c.status === 'review' ? 'Case now awaits Management review.' : 'The applicant has been asked for more evidence.'}
            </div>
          </section>
        )}

        {admin && c.polls.some((p) => p.closedAt) && c.status !== 'voting' && <ClosedTallies c={c} />}

        {c.status === 'evidence' && c.evidenceRequest && <Note title="Committee note" body={c.evidenceRequest} />}
        {c.status === 'sanction' && (
          <section className="card" style={{ padding: 16, marginTop: 12 }}>
            <div className="label" style={{ marginBottom: 10 }}>Dual co-sanction</div>
            {(['president', 'secretary'] as const).map((slot) => <Signer key={slot} db={db} slot={slot} c={c} me={me} />)}
          </section>
        )}
        {c.payout && (
          <button
            className="row between gap10"
            style={{ width: '100%', padding: '14px 16px', borderRadius: 18, marginTop: 12, background: 'var(--emerald-soft)', textAlign: 'left' }}
            onClick={() => openSheet({ kind: 'receipt', ledgerId: c.payout!.ledgerId })}
          >
            <span className="grow">
              <span className="label" style={{ color: 'var(--emerald-text)', display: 'block' }}>Verified payout · Tap for receipt</span>
              <span className="num" style={{ display: 'block', font: '500 1.3rem/1.4 var(--fb)', color: 'var(--body)', marginTop: 4 }}>
                {inr(c.amount)} released via {c.payout.mode} · Ref {c.payout.reference} · {dateLabel(c.payout.at)}
              </span>
            </span>
            <CaretRight size={15} weight="bold" color="#007a4b" />
          </button>
        )}
        {c.handover && (
          <section className="card" style={{ padding: 16, marginTop: 12 }}>
            <div className="label" style={{ marginBottom: 10 }}>Handover proof</div>
            <div className="row gap8" style={{ flexWrap: 'wrap' }}>
              {c.handover.photos.map((p) => (
                <button key={p.id} onClick={() => openModal({ kind: 'photo', src: p.dataUrl, name: p.name })} style={{ width: 104, height: 78, borderRadius: 14, overflow: 'hidden', border: '1.5px solid var(--emerald)' }} aria-label={`Open ${p.name}`}>
                  <img src={p.dataUrl} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </button>
              ))}
            </div>
            <p style={{ font: '400 1.35rem/1.45 var(--fb)', color: 'var(--body)', margin: '10px 0 0' }}>{c.handover.notes}</p>
          </section>
        )}
        {c.status === 'closed' && c.closingReason && <Note title={c.closingOutcome === 'rejected' ? 'Rejection reason' : 'Closing reason'} body={c.closingReason} tone="red" />}

        <div className="label" style={{ margin: '20px 0 9px' }}>Audit history timeline</div>
        <Timeline db={db} c={c} />
      </div>
      {cta && (
        <div className="cta-bar">
          <motion.button initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={spring} className="cta" onClick={cta.on}>
            {cta.label}
          </motion.button>
        </div>
      )}
    </>
  );
}

function SelfGuard() {
  return (
    <section style={{ display: 'flex', gap: 12, padding: 16, borderRadius: 20, background: 'var(--pearl)', border: '1px solid var(--input-line)', marginTop: 12 }}>
      <span className="circle" style={{ width: 36, height: 36, background: '#fff' }}><ILock /></span>
      <div>
        <div style={{ font: '700 1.5rem/1.25 var(--fh)', color: 'var(--ink)' }}>Your Own Welfare Case</div>
        <p style={{ font: '400 1.3rem/1.45 var(--fb)', color: 'var(--body)', margin: '5px 0 0' }}>
          You cannot approve, vote, sanction, disburse, or hand over your own case. Other officials will process this step.
        </p>
      </div>
    </section>
  );
}

function VoteLock({ streak, need }: { streak: number; need: number }) {
  const { openSheet, me } = useStore();
  return (
    <section className="card" style={{ borderRadius: 20, borderColor: 'var(--orange-line)', padding: 16, marginTop: 12 }}>
      <div style={{ font: '700 1.5rem/1.25 var(--fh)', color: 'var(--ink)' }}>Active membership required to vote</div>
      <p style={{ font: '400 1.3rem/1.45 var(--fb)', color: 'var(--gray-text)', margin: '6px 0 10px' }}>
        {need} continuous paid months required — you&apos;re currently at {streak} month{streak === 1 ? '' : 's'}.
      </p>
      <div className="row gap8">
        <div className="progress grow" style={{ height: 7, background: 'var(--pearl)' }}>
          <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: Math.min(1, streak / need) }} transition={spring} />
        </div>
        <span className="num" style={{ font: '700 1.2rem/1 var(--fb)', color: 'var(--orange-text)' }}>{streak} / {need} mo</span>
      </div>
      <button className="link" style={{ color: 'var(--ink)', marginTop: 8 }} onClick={() => me && openSheet({ kind: 'dues', memberId: me.id })}>
        Pay dues to stay on track <ArrowRight size={13} weight="bold" />
      </button>
    </section>
  );
}

function TallyBarRow({ label, pct }: { label: string; pct: number }) {
  return (
    <>
      <span className="num" style={{ font: '600 1.25rem/1.2 var(--fb)', color: 'var(--body)', whiteSpace: 'nowrap' }}>{label}</span>
      <div style={{ position: 'relative', height: 12, borderRadius: 999, background: 'var(--pearl)', overflow: 'hidden' }}>
        <motion.i
          initial={{ scaleX: 0 }}
          animate={{ scaleX: Math.max(pct / 100, pct > 0 ? 0.04 : 0) }}
          transition={{ ...spring, stiffness: 160, damping: 26 }}
          style={{ position: 'absolute', inset: 0, transformOrigin: 'left', borderRadius: 999, background: 'linear-gradient(90deg, rgba(255,120,0,0.22) 0%, #ff7800 100%)' }}
        />
      </div>
    </>
  );
}

/** Admin-only private tally with tick ruler and demo vote simulation. */
function Tally({ db, c, now, onSimulate }: { db: DB; c: WelfareCase; now: number; onSimulate: () => void }) {
  const p = currentPoll(c)!;
  const t = tally(p);
  const eligible = db.members.filter((m) => m.id !== c.applicantId && isActive(db, m.id, now)).length;
  const pct = (n: number) => (t.total ? Math.round((n / t.total) * 100) : 0);
  return (
    <section className="card" style={{ padding: 16, marginTop: 12, borderColor: 'var(--orange-line)' }}>
      <div className="row between gap8">
        <span className="chip orange sm" style={{ gap: 5, letterSpacing: '0.04em' }}>
          <LockSimple size={12} weight="bold" /> ADMIN ONLY TALLY
        </span>
        <span className="num" style={{ font: '600 1.2rem/1 var(--fb)', color: 'var(--gray-text)' }}>{t.total} of {eligible} voted</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(78px, auto) 1fr', alignItems: 'center', gap: '10px 12px', marginTop: 14 }}>
        <TallyBarRow label={`Yes · ${pct(t.yes)}%`} pct={pct(t.yes)} />
        <TallyBarRow label={`No · ${pct(t.no)}%`} pct={pct(t.no)} />
        <TallyBarRow label={`N/A · ${pct(t.na)}%`} pct={pct(t.na)} />
        <span aria-hidden />
        <div style={{ height: 10, backgroundImage: 'repeating-linear-gradient(90deg, #d4d6dc 0 1px, transparent 1px 8px)', backgroundSize: '100% 5px', backgroundRepeat: 'no-repeat', position: 'relative' }}>
          <i style={{ position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(90deg, #c2c5ce 0 1px, transparent 1px 25%)' }} />
        </div>
      </div>
      <div style={{ font: '600 1.2rem/1.35 var(--fb)', color: t.passed ? 'var(--emerald-text)' : 'var(--red-text)', margin: '12px 0' }}>
        {t.passed ? 'Passes' : 'Not passing yet'} (&gt;50% of Yes + No required)
      </div>
      <button className="btn pearl" style={{ width: '100%', minHeight: 42, fontSize: '1.35rem' }} onClick={onSimulate}>Simulate Votes (Demo)</button>
    </section>
  );
}

function ClosedTallies({ c }: { c: WelfareCase }) {
  return (
    <section className="card" style={{ padding: 16, marginTop: 12, borderColor: 'var(--orange-line)' }}>
      <span className="chip orange sm" style={{ gap: 5, letterSpacing: '0.04em' }}>
        <LockSimple size={12} weight="bold" /> ADMIN ONLY TALLY
      </span>
      {c.polls.filter((p) => p.closedAt).map((p) => {
        const t = tally(p);
        const yesPct = t.total ? Math.round((t.yes / t.total) * 100) : 0;
        return (
          <div key={p.round} style={{ marginTop: 12 }}>
            <div className="row between gap8" style={{ font: '600 1.25rem/1.3 var(--fb)', color: 'var(--body)' }}>
              <span className="num">Poll #{p.round} · {t.yes} Yes · {t.no} No · {t.na} N/A</span>
              <span className="row gap4" style={{ color: p.passed ? 'var(--emerald-text)' : 'var(--red-text)', flex: 'none' }}>
                {p.passed ? <Check size={13} weight="bold" /> : <X size={13} weight="bold" />}
                {p.passed ? 'Passed' : 'Not passed'}
              </span>
            </div>
            <div className="progress" style={{ marginTop: 6, height: 6, background: 'var(--pearl)' }}>
              <i style={{ width: `${yesPct}%`, background: p.passed ? 'var(--emerald)' : 'var(--orange)' }} />
            </div>
          </div>
        );
      })}
    </section>
  );
}

function Signer({ db, slot, c, me }: { db: DB; slot: 'president' | 'secretary'; c: WelfareCase; me: Member }) {
  const s = c.sanction[slot];
  const role = slot === 'president' ? 'President' : 'Secretary';
  const who = s ? memberById(db, s.by) : db.members.find((m) => m.role === role);
  const mine = !s && me.role === role;
  return (
    <div className="row gap10" style={{ padding: 12, borderRadius: 16, background: 'var(--canvas)', border: mine ? '1.5px solid var(--orange)' : '1px solid transparent', marginTop: 8 }}>
      {who && <Avatar m={who} size={40} />}
      <span className="grow col" style={{ gap: 3, minWidth: 0 }}>
        <span className="t-title14 ellipsis">{who?.name ?? role}</span>
        <span className="sub ellipsis">{role} · {who?.district}</span>
      </span>
      <span className={`chip sm ${s ? 'green' : mine ? 'orange' : 'pearl'}`}>
        {s ? (
          <>
            <Check size={12} weight="bold" color="#007a4b" /> Approved {dateLabel(s.at)}
          </>
        ) : (
          <>
            <i style={{ width: 6, height: 6, borderRadius: 999, background: mine ? 'var(--orange)' : 'var(--gray)' }} />
            {mine ? 'Your approval' : 'Pending'}
          </>
        )}
      </span>
    </div>
  );
}

function Note({ title, body, tone }: { title: string; body: string; tone?: 'green' | 'red' }) {
  return (
    <section style={{ padding: '14px 16px', borderRadius: 18, marginTop: 12, background: tone === 'green' ? 'var(--emerald-soft)' : tone === 'red' ? 'var(--red-soft)' : 'var(--orange-soft)' }}>
      <div className="label" style={{ color: tone === 'green' ? 'var(--emerald-text)' : tone === 'red' ? 'var(--red-text)' : 'var(--orange-dark)' }}>{title}</div>
      <p style={{ font: '500 1.35rem/1.45 var(--fb)', color: tone ? 'var(--body)' : 'var(--orange-dark)', margin: '5px 0 0' }}>{body}</p>
    </section>
  );
}

function Timeline({ db, c }: { db: DB; c: WelfareCase }) {
  const rows: { at: number; by: string; title: string; color: string }[] = [];
  for (const h of c.history) {
    const head = h.text.split(' · ')[0];
    const color = /Rejected|did not pass|without evidence/.test(h.text) ? 'var(--red)' : /Approved|passed|released|completed|Sanctioned/.test(h.text) ? 'var(--emerald)' : h.text === 'Case raised' ? 'var(--ink)' : 'var(--orange)';
    const title = h.text === 'Case raised' ? `Case #${c.caseNumber} Raised` : head.replace(/\b(?!(?:by|for|of)\b)[a-z]/g, (ch) => ch.toUpperCase());
    rows.push({ at: h.at, by: h.by, title, color });
  }
  for (const p of c.polls) {
    const opener = c.history.find((h) => h.at === p.openedAt)?.by ?? 'system';
    rows.push({ at: p.openedAt + 1, by: opener, title: `Poll Round ${p.round} Opened`, color: 'var(--orange)' });
  }
  rows.sort((a, b) => b.at - a.at);
  return (
    <section className="card" style={{ padding: '18px 16px 8px' }}>
      {rows.map((r, i) => (
        <div key={i} className="row" style={{ alignItems: 'flex-start', gap: 12, position: 'relative', paddingBottom: 18 }}>
          {i < rows.length - 1 && <i style={{ position: 'absolute', left: 5, top: 14, bottom: -2, width: 2, background: 'var(--divider)' }} />}
          <i style={{ width: 12, height: 12, borderRadius: 999, background: r.color, marginTop: 4, flex: 'none', position: 'relative' }} />
          <div className="grow">
            <div className="t-title">{r.title}</div>
            <div className="sub" style={{ marginTop: 3 }}>{nameOf(db, r.by)} · {roleOf(db, r.by)} · {dateLabel(r.at)}</div>
          </div>
        </div>
      ))}
    </section>
  );
}
