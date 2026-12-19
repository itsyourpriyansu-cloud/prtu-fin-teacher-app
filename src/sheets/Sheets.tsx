import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CaretRight, Check, Info, SealCheck, Trash } from '@phosphor-icons/react';
import { TELANGANA_DISTRICTS, normalizeMobile } from '../demoConfig';
import {
  OFFICIAL_PAY_MODES, PAYOUT_MODES, ROLES, SELF_PAY_MODES, canRecordDues, caseById, currentPoll, dateLabel, dateTimeLabel, fundBalance, isActive, memberById, memberStatus, monthLabel, monthOf,
} from '../domain';
import { inr, ledgerTitle, signed } from '../parts';
import { compressImage, go, useStore } from '../store';
import { Avatar, BottomSheet, Field, ICamera, ICheck, ICopy, spring } from '../ui';
import type { NewDoc, Role, WelfareCase } from '../types';

/* ── helpers ── */
function useCaseSheet<K extends 'approve' | 'review' | 'evidence' | 'sanction' | 'disburse' | 'handover'>(kind: K) {
  const { db, sheet, openSheet } = useStore();
  const last = useRef<string>('');
  const open = sheet?.kind === kind;
  if (open) last.current = (sheet as { caseId: string }).caseId;
  return { open, c: caseById(db, last.current), close: () => openSheet(null) };
}

const Body = ({ children }: { children: ReactNode }) => <div className="sheet-body">{children}</div>;
const Foot = ({ children }: { children: ReactNode }) => <div className="sheet-foot">{children}</div>;
const Label = ({ children, style }: { children: ReactNode; style?: React.CSSProperties }) => (
  <div className="field-label" style={style}>{children}</div>
);

function ApplicantStrip({ c, extra }: { c: WelfareCase; extra?: string }) {
  const { db, now } = useStore();
  const m = memberById(db, c.applicantId)!;
  const st = memberStatus(db, m.id, now);
  return (
    <div className="row gap12" style={{ minHeight: 68, padding: '12px 16px 12px 12px', borderRadius: 16, background: 'var(--canvas)', marginBottom: 18 }}>
      <Avatar m={m} size={42} />
      <span className="grow col" style={{ gap: 3, minWidth: 0 }}>
        <span className="t-title14 ellipsis">{m.name} · {c.title}</span>
        <span className="sub ellipsis">{extra ?? `${m.school} · Active ${st.streak} mo`}</span>
      </span>
      <span className="amt" style={{ fontSize: '1.5rem' }}>{inr(c.amount)}</span>
    </div>
  );
}

function Photos({ docs, setDocs, label, hint, accept = 'image/*,application/pdf' }: { docs: (NewDoc & { size: number })[]; setDocs: (d: (NewDoc & { size: number })[]) => void; label: string; hint: string; accept?: string }) {
  const { toast, openModal } = useStore();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      const out = await Promise.all([...files].slice(0, 4).map((f) => compressImage(f)));
      setDocs([...docs, ...out].slice(0, 6));
    } catch (e) {
      toast((e as Error).message, 'err');
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button type="button" className="dropzone" style={{ minHeight: 82 }} onClick={() => input.current?.click()}>
        <span className="circle" style={{ width: 40, height: 40, background: '#fff', border: '1px solid var(--card-line)' }}><ICamera /></span>
        <span className="col" style={{ gap: 3 }}>
          <span style={{ font: '600 1.35rem/1.25 var(--fh)', color: 'var(--ink)' }}>{busy ? 'Resizing photo…' : label}</span>
          <span className="sub">{hint}</span>
        </span>
      </button>
      <input ref={input} type="file" accept={accept} multiple hidden onChange={(e) => (add(e.target.files), (e.target.value = ''))} />
      <AnimatePresence>
        {docs.map((d, i) => (
          <motion.div
            key={d.name + i}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="row gap10"
            style={{ marginTop: 8, minHeight: 50, padding: '8px 12px 8px 10px', borderRadius: 14, background: '#fff', border: '1px solid var(--card-line)', overflow: 'hidden' }}
          >
            <button type="button" className="row gap10 grow" style={{ minWidth: 0, textAlign: 'left' }} onClick={() => openModal({ kind: 'photo', src: d.dataUrl, name: d.name })}>
              <span className="circle" style={{ width: 28, height: 28, background: 'var(--emerald-soft)' }}><ICheck size={14} color="#007a4b" /></span>
              <span className="grow col" style={{ gap: 2, minWidth: 0 }}>
                <span className="ellipsis" style={{ font: '600 1.25rem/1.2 var(--fb)', color: 'var(--ink)' }}>{d.name}</span>
                <span className="sub num" style={{ fontSize: '1.1rem' }}>{Math.max(1, Math.round(d.size / 1024))} KB · Verified</span>
              </span>
            </button>
            <button type="button" className="sub" style={{ color: 'var(--red-text)', fontWeight: 600, minHeight: 36, padding: '0 6px' }} onClick={() => setDocs(docs.filter((_, j) => j !== i))}>Remove</button>
          </motion.div>
        ))}
      </AnimatePresence>
    </>
  );
}

/* ── S09 · Stage 1 approval ── */
export function ApproveSheet() {
  const { open, c, close } = useCaseSheet('approve');
  return (
    <BottomSheet raw open={open && !!c} onClose={close} title="Stage 1 · Case Approval" sub={c && `President or Secretary review · Case #${c.caseNumber}`}>
      {c && <ApproveBody c={c} close={close} />}
    </BottomSheet>
  );
}
function ApproveBody({ c, close }: { c: WelfareCase; close: () => void }) {
  const { db, now, dispatch, toast } = useStore();
  const [d, setD] = useState<'approve' | 'reject'>('approve');
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const voters = db.members.filter((m) => m.id !== c.applicantId && isActive(db, m.id, now)).length;
  const submit = () => {
    setTried(true);
    if (d === 'reject' && !note.trim()) return;
    const ok = d === 'approve' ? dispatch({ type: 'approve', caseId: c.id, expectedStatus: 'awaiting_approval', note }) : dispatch({ type: 'reject', caseId: c.id, expectedStatus: 'awaiting_approval', reason: note });
    if (ok) {
      close();
      toast(d === 'approve' ? `Poll #1 opened for Case #${c.caseNumber}` : `Case #${c.caseNumber} rejected`, d === 'approve' ? 'ok' : 'warn');
    }
  };
  return (
    <>
      <Body>
        <ApplicantStrip c={c} />
        <Label>Decision</Label>
        <div className="row" style={{ minHeight: 48, padding: 4, borderRadius: 999, background: 'var(--pearl)', marginBottom: 18, position: 'relative' }}>
          {(['approve', 'reject'] as const).map((k) => (
            <button
              key={k}
              onClick={() => setD(k)}
              aria-pressed={d === k}
              className="row"
              style={{ flex: 1, minHeight: 40, padding: '6px 10px', justifyContent: 'center', gap: 5, borderRadius: 999, position: 'relative', font: '600 1.35rem/1.1 var(--fh)', color: d === k ? '#fff' : k === 'reject' ? 'var(--red-text)' : 'var(--ink)', isolation: 'isolate' }}
            >
              {d === k && <motion.span layoutId="decision" transition={spring} style={{ position: 'absolute', inset: 0, borderRadius: 999, background: k === 'reject' ? 'var(--red)' : 'var(--ink)', zIndex: -1 }} />}
              {k === 'approve' && <Check size={14} weight="bold" color={d === 'approve' ? '#fff' : '#000505'} />}
              {k === 'approve' ? 'Approve for Poll' : 'Reject Case'}
            </button>
          ))}
        </div>
        <Field label="Approval note (mandatory if rejecting)" error={tried && d === 'reject' && !note.trim() ? 'Add a reason so the member understands the decision.' : null}>
          <textarea className={`input ${tried && d === 'reject' && !note.trim() ? 'bad' : ''}`} rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder={d === 'approve' ? 'Verified documents and member eligibility. Approved to open the voting poll.' : 'Explain why this case cannot go to a vote.'} maxLength={300} />
        </Field>
        <div className="sub" style={{ marginTop: -4 }}>
          {d === 'approve' ? `Opening poll notifies all ${voters} active members immediately.` : 'Rejecting closes the case permanently and notifies the applicant.'}
        </div>
      </Body>
      <Foot>
        <button className="btn pearl" style={{ flex: 0.4, minHeight: 50 }} onClick={close}>Cancel</button>
        <button className={`btn ${d === 'reject' ? 'red' : 'dark'}`} style={{ flex: 0.6, minHeight: 50 }} onClick={submit}>{d === 'approve' ? 'Approve & Open Poll' : 'Reject Case'}</button>
      </Foot>
    </>
  );
}

/* ── S10 · Stage 3 management review ── */
export function ReviewSheet() {
  const { open, c, close } = useCaseSheet('review');
  return (
    <BottomSheet raw open={open && !!c} onClose={close} title="Stage 3 · Management Review" sub={c && `Request clarification or close · Case #${c.caseNumber}`}>
      {c && <ReviewBody c={c} close={close} />}
    </BottomSheet>
  );
}
function ReviewBody({ c, close }: { c: WelfareCase; close: () => void }) {
  const { dispatch, toast, openModal } = useStore();
  const [msg, setMsg] = useState('');
  const [tried, setTried] = useState(false);
  const p = currentPoll(c);
  const request = () => {
    setTried(true);
    if (!msg.trim()) return;
    if (dispatch({ type: 'requestEvidence', caseId: c.id, expectedStatus: 'review', message: msg })) {
      close();
      toast('Evidence request sent to the applicant');
    }
  };
  const closeCase = () => {
    setTried(true);
    if (!msg.trim()) return;
    openModal({
      kind: 'confirm',
      title: 'Close without evidence?',
      body: `Case #${c.caseNumber} will be closed permanently and your note above will be saved as the closing reason.`,
      confirm: 'Close Case',
      onConfirm: () => {
        if (dispatch({ type: 'closeNoEvidence', caseId: c.id, expectedStatus: 'review', reason: msg })) {
          close();
          toast(`Case #${c.caseNumber} closed`, 'warn');
        }
      },
    });
  };
  return (
    <>
      <Body>
        <div className="row gap10" style={{ alignItems: 'flex-start', padding: '12px 14px', borderRadius: 14, background: 'var(--orange-soft)', marginBottom: 18 }}>
          <Info size={18} weight="bold" color="#ff7800" style={{ flex: 'none', marginTop: 1 }} />
          <span style={{ font: '500 1.3rem/1.42 var(--fb)', color: 'var(--orange-dark)' }}>
            Poll round {p?.round ?? 1} did not reach majority. Ask the member for clearer documents or close the case.
          </span>
        </div>
        <Field label="Clarification message or closing reason" error={tried && !msg.trim() ? 'Write a message for the applicant or the reason for closing.' : null}>
          <textarea className={`input ${tried && !msg.trim() ? 'bad' : ''}`} rows={5} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Please upload the itemized hospital bill with doctor stamp and discharge summary so members can review in the next poll." maxLength={400} />
        </Field>
      </Body>
      <Foot>
        <div className="col gap8" style={{ width: '100%' }}>
          <button className="cta" onClick={request}>Send Evidence Request</button>
          <button className="btn redsoft" style={{ width: '100%', minHeight: 46 }} onClick={closeCase}>Close without evidence</button>
        </div>
      </Foot>
    </>
  );
}

/* ── S11 · Stage 4 evidence ── */
export function EvidenceSheet() {
  const { open, c, close } = useCaseSheet('evidence');
  return (
    <BottomSheet raw open={open && !!c} onClose={close} title="Stage 4 · Add Evidence" sub={c && `Re-opens Case #${c.caseNumber} for Poll Round ${c.polls.length + 1}`}>
      {c && <EvidenceBody c={c} close={close} />}
    </BottomSheet>
  );
}
function EvidenceBody({ c, close }: { c: WelfareCase; close: () => void }) {
  const { dispatch, toast } = useStore();
  const [docs, setDocs] = useState<(NewDoc & { size: number })[]>([]);
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const submit = () => {
    setTried(true);
    if (!docs.length || !note.trim()) return;
    if (dispatch({ type: 'submitEvidence', caseId: c.id, expectedStatus: 'evidence', note, documents: docs.map(({ name, dataUrl }) => ({ name, dataUrl })) })) {
      close();
      toast(`Evidence added · Poll #${c.polls.length + 1} is open`);
    }
  };
  return (
    <>
      <Body>
        <div style={{ padding: '12px 14px', borderRadius: 14, background: 'var(--pearl)', marginBottom: 18 }}>
          <div className="row gap6"><i style={{ width: 8, height: 8, borderRadius: 999, background: 'var(--orange)' }} /><span className="label">Committee note</span></div>
          <p style={{ font: '500 1.3rem/1.45 var(--fb)', color: 'var(--body)', margin: '6px 0 0' }}>{c.evidenceRequest}</p>
        </div>
        <Photos docs={docs} setDocs={setDocs} label="Add at least one photo or PDF" hint="Automatically resized for reliable saving" />
        {tried && !docs.length && <div className="err">Add at least one photo or document.</div>}
        <div style={{ height: 18 }} />
        <Field label="Your note for members" error={tried && !note.trim() ? 'Add a short note for members.' : null}>
          <textarea className={`input ${tried && !note.trim() ? 'bad' : ''}`} rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Attached stamped bill and discharge summary." maxLength={300} />
        </Field>
      </Body>
      <Foot>
        <button className="cta" onClick={submit}>Submit Evidence &amp; Open Poll #{c.polls.length + 1}</button>
      </Foot>
    </>
  );
}

/* ── S12 · Stage 5 dual co-sanction (STRICTLY zero vote tallies leaked!) ── */
export function SanctionSheet() {
  const { open, c, close } = useCaseSheet('sanction');
  return (
    <BottomSheet raw open={open && !!c} onClose={close} title="Stage 5 · Dual Co-Sanction" sub={c && `Both President & Secretary must sign · #${c.caseNumber}`}>
      {c && <SanctionBody c={c} close={close} />}
    </BottomSheet>
  );
}
function SanctionBody({ c, close }: { c: WelfareCase; close: () => void }) {
  const { db, me, dispatch, toast } = useStore();
  const m = memberById(db, c.applicantId)!;
  const sign = () => {
    const next = dispatch({ type: 'sanction', caseId: c.id, expectedStatus: 'sanction' });
    if (next) {
      close();
      toast(caseById(next, c.id)?.status === 'disbursement' ? 'Both signatures in · Treasurer unlocked' : 'Co-sanction signed · Waiting for the second signature');
    }
  };
  return (
    <>
      <Body>
        <div className="center" style={{ marginBottom: 16 }}>
          <div className="label">Sanction amount</div>
          <div className="h-hero" style={{ marginTop: 4 }}>{inr(c.amount)}</div>
          <div className="sub" style={{ marginTop: 4 }}>{m.name} · {c.title} · Poll Passed</div>
        </div>
        {(['president', 'secretary'] as const).map((slot) => {
          const s = c.sanction[slot];
          const role = slot === 'president' ? 'President' : 'Secretary';
          const who = s ? memberById(db, s.by) : db.members.find((x) => x.role === role);
          const mine = !s && me?.role === role;
          return (
            <div key={slot} className="row gap12" style={{ minHeight: 72, padding: '12px 14px', borderRadius: 18, background: '#fff', border: mine ? '1.5px solid var(--orange)' : '1px solid var(--card-line)', marginBottom: 8 }}>
              {who && <Avatar m={who} size={42} />}
              <span className="grow col" style={{ gap: 3, minWidth: 0 }}>
                <span className="t-title14 ellipsis">{who?.name}</span>
                <span className="sub ellipsis">{role} · {who?.district}</span>
              </span>
              <span className={`chip sm ${s ? 'green' : mine ? 'orange' : 'pearl'}`}>
                {s ? (
                  <>
                    <Check size={12} weight="bold" color="#007a4b" /> {dateLabel(s.at)}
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
        })}
        <div style={{ padding: '12px 14px', borderRadius: 14, background: 'var(--pearl)', font: '500 1.25rem/1.45 var(--fb)', color: 'var(--body)', marginTop: 10 }}>
          Once both sign, Treasurer is unlocked to disburse {inr(c.amount)}.
        </div>
      </Body>
      <Foot>
        <button className="btn pearl" style={{ flex: 0.38, minHeight: 50 }} onClick={close}>Cancel</button>
        <button className="btn dark" style={{ flex: 0.62, minHeight: 50 }} onClick={sign}>Approve Co-Sanction</button>
      </Foot>
    </>
  );
}

/* ── S13 · Stage 6 disbursement ── */
export function DisburseSheet() {
  const { open, c, close } = useCaseSheet('disburse');
  return (
    <BottomSheet raw open={open && !!c} onClose={close} title="Stage 6 · Disburse Funds" sub="Treasurer payout · Permanent ledger debit">
      {c && <DisburseBody c={c} close={close} />}
    </BottomSheet>
  );
}
function DisburseBody({ c, close }: { c: WelfareCase; close: () => void }) {
  const { db, dispatch, toast } = useStore();
  const [mode, setMode] = useState(PAYOUT_MODES[0]);
  const [ref, setRef] = useState('');
  const [tried, setTried] = useState(false);
  const bal = fundBalance(db);
  const okRef = ref.trim().length >= 4;
  const covered = c.amount <= bal;
  const pay = () => {
    setTried(true);
    if (!okRef || !covered) return;
    if (dispatch({ type: 'disburse', caseId: c.id, expectedStatus: 'disbursement', mode, reference: ref })) {
      close();
      toast(`${inr(c.amount)} disbursed · Ledger updated`);
    }
  };
  return (
    <>
      <Body>
        <div className="center" style={{ marginBottom: 18 }}>
          <div className="h-hero">{inr(c.amount)}</div>
          <span className={`chip num ${covered ? 'green' : 'red'}`} style={{ marginTop: 10 }}>
            {covered && <Check size={13} weight="bold" color="#007a4b" />}
            {covered ? `Covered by ${inr(bal)} fund balance` : `Fund balance ${inr(bal)} is not enough`}
          </span>
        </div>
        <Label>Payment mode</Label>
        <ModeGrid modes={PAYOUT_MODES} value={mode} onChange={setMode} />
        <div style={{ height: 18 }} />
        <Field label="UTR / transaction reference" error={tried && !okRef ? 'Enter the transaction reference (at least 4 characters).' : null}>
          <div className="row gap8" style={{ minHeight: 48, borderRadius: 12, background: 'var(--canvas)', border: `1px solid ${tried && !okRef ? 'var(--red)' : 'var(--input-line)'}`, padding: '0 14px' }}>
            <input
              className="num"
              style={{ flex: 1, minWidth: 0, border: 0, outline: 0, background: 'none', font: '600 1.45rem/1.2 var(--fb)', color: 'var(--ink)' }}
              value={ref}
              onChange={(e) => setRef(e.target.value.toUpperCase())}
              placeholder="NEFT6341908274"
              maxLength={30}
            />
            {okRef && (
              <span className="row gap4" style={{ font: '600 1.15rem/1 var(--fb)', color: 'var(--emerald-text)', flex: 'none' }}>
                Valid <Check size={13} weight="bold" color="#007a4b" />
              </span>
            )}
          </div>
        </Field>
        <div className="row between gap10" style={{ padding: '12px 16px', borderRadius: 16, background: 'var(--canvas)' }}>
          <span className="col" style={{ gap: 3 }}>
            <span style={{ font: '500 1.25rem/1.2 var(--fb)', color: 'var(--gray-text)' }}>New balance after payout</span>
            <span style={{ font: '500 1.15rem/1.2 var(--fb)', color: 'var(--gray-text)' }}>Permanent verified record</span>
          </span>
          <span className="num" style={{ font: '700 1.8rem/1 var(--fh)', color: 'var(--ink)' }}>{inr(bal - c.amount)}</span>
        </div>
      </Body>
      <Foot>
        <button className="cta" onClick={pay} disabled={!covered}>Disburse {inr(c.amount)} Now</button>
      </Foot>
    </>
  );
}

function ModeGrid({ modes, value, onChange }: { modes: string[]; value: string; onChange: (m: string) => void }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
      {modes.map((m, i) => {
        const spanTwo = (modes.length === 3 && i === 0) || m.length > 18;
        return (
          <button
            key={m}
            type="button"
            onClick={() => onChange(m)}
            aria-pressed={value === m}
            style={{
              position: 'relative',
              minHeight: 46,
              padding: '10px 12px',
              borderRadius: 999,
              border: value === m ? 0 : '1px solid var(--input-line)',
              background: '#fff',
              font: '600 1.25rem/1.2 var(--fh)',
              color: value === m ? '#fff' : 'var(--body)',
              isolation: 'isolate',
              gridColumn: spanTwo ? 'span 2' : undefined,
            }}
          >
            {value === m && <motion.span layoutId={`mode-${modes.join()}`} transition={spring} style={{ position: 'absolute', inset: 0, borderRadius: 999, background: 'var(--ink)', zIndex: -1 }} />}
            {m}
          </button>
        );
      })}
    </div>
  );
}

/* ── S14 · Stage 7 handover ── */
export function HandoverSheet() {
  const { open, c, close } = useCaseSheet('handover');
  return (
    <BottomSheet raw open={open && !!c} onClose={close} title="Stage 7 · Handover Proof" sub={c && `Committee verification · Closes Case #${c.caseNumber}`}>
      {c && <HandoverBody c={c} close={close} />}
    </BottomSheet>
  );
}
function HandoverBody({ c, close }: { c: WelfareCase; close: () => void }) {
  const { dispatch, openModal, toast } = useStore();
  const [docs, setDocs] = useState<(NewDoc & { size: number })[]>([]);
  const [notes, setNotes] = useState('');
  const [tried, setTried] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      const out = await Promise.all([...files].slice(0, 3).map((f) => compressImage(f)));
      setDocs((d) => [...d, ...out].slice(0, 4));
    } catch (e) {
      toast((e as Error).message, 'err');
    }
  };
  const done = () => {
    setTried(true);
    if (!docs.length || !notes.trim()) return;
    if (dispatch({ type: 'handover', caseId: c.id, expectedStatus: 'handover', notes, photos: docs.map(({ name, dataUrl }) => ({ name, dataUrl })) })) {
      close();
      openModal({ kind: 'completed', caseId: c.id });
    }
  };
  const first = docs[0];
  return (
    <>
      <Body>
        {first ? (
          <>
            <div style={{ position: 'relative', height: 178, borderRadius: 20, overflow: 'hidden', border: '1.5px solid var(--emerald)' }}>
              <img src={first.dataUrl} alt="Handover proof" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <span className="chip green sm" style={{ position: 'absolute', top: 12, right: 12, background: '#fff' }}>
                <SealCheck size={13} weight="fill" color="#007a4b" /> Photo Ready
              </span>
              <button
                type="button"
                aria-label="Remove handover photo"
                onClick={() => setDocs((d) => d.slice(1))}
                className="circle"
                style={{ position: 'absolute', top: 12, left: 12, width: 34, height: 34, background: 'rgba(0,5,5,0.72)' }}
              >
                <Trash size={15} weight="bold" color="#fff" />
              </button>
              {docs.length > 1 && <span className="chip dark sm" style={{ position: 'absolute', bottom: 12, right: 12 }}>+{docs.length - 1} more</span>}
            </div>
            <div className="sub num" style={{ margin: '8px 2px 10px' }}>{first.name} · {Math.max(1, Math.round(first.size / 1024))} KB</div>
            <button type="button" className="btn pearl" style={{ width: '100%', minHeight: 44, fontSize: '1.3rem' }} onClick={() => input.current?.click()}>Add Another Handover Photo</button>
          </>
        ) : (
          <button type="button" className="dropzone" style={{ minHeight: 174, flexDirection: 'column', justifyContent: 'center', borderColor: tried ? 'var(--red)' : undefined }} onClick={() => input.current?.click()}>
            <span className="circle" style={{ width: 48, height: 48, background: '#fff', border: '1px solid var(--card-line)' }}><ICamera size={20} /></span>
            <span style={{ font: '600 1.4rem/1.25 var(--fh)', color: 'var(--ink)' }}>Take or choose handover photo</span>
            <span className="sub center">Cheque, receipt or family with committee · Required</span>
          </button>
        )}
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => (add(e.target.files), (e.target.value = ''))} />
        <div style={{ height: 18 }} />
        <Field label="Handover notes" error={tried && !notes.trim() ? 'Add handover notes.' : null}>
          <textarea className={`input ${tried && !notes.trim() ? 'bad' : ''}`} rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Handed over cheque & receipt in presence of district PRTU committee members. Family confirmed receipt." maxLength={400} />
        </Field>
      </Body>
      <Foot>
        <button className="cta" onClick={done}>Complete Handover &amp; Close</button>
      </Foot>
    </>
  );
}

/* ── S16 · Verified Transaction Receipt Sheet (Swipeable BottomSheet) ── */
export function ReceiptSheet() {
  const { db, sheet, openSheet, toast } = useStore();
  const last = useRef('');
  const open = sheet?.kind === 'receipt';
  if (open) last.current = sheet.ledgerId;
  const e = db.ledger.find((x) => x.id === last.current);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) setCopied(false);
  }, [open]);

  const m = e ? memberById(db, e.memberId ?? '') : undefined;
  const recorder = e ? memberById(db, e.recordedBy ?? '') : undefined;
  const c = e?.caseId ? caseById(db, e.caseId) : undefined;
  const sub = e
    ? e.type === 'subscription'
      ? `Monthly Subscription · ${monthLabel(e.monthPaid!)}`
      : e.type === 'disbursement'
        ? `Case #${c?.caseNumber ?? ''} · ${c?.title ?? ''}`
        : 'Opening corpus · PRTU District Fund'
    : '';
  const rows: [string, string][] = e
    ? [
        ['Member', m?.name ?? 'PRTU Telangana'],
        ['District & ID', m ? `${m.district} · ${m.id}` : 'State fund'],
        ...(c ? [['Welfare Case', `Case #${c.caseNumber} · ${c.category}`] as [string, string]] : []),
        ['Date & Time', dateTimeLabel(e.timestamp).replace(',', ' ·').replace(/\b(am|pm)\b/, (x) => x.toUpperCase())],
        ['Payment Mode', e.mode ?? '—'],
        ['UTR / Reference', e.reference ?? '—'],
        ['Recorded By', !recorder ? 'System' : recorder.id === e.memberId ? 'Self-Pay (Verified)' : `${recorder.name} · ${recorder.role}`],
      ]
    : [];

  return (
    <BottomSheet
      raw
      open={open && !!e}
      onClose={() => openSheet(null)}
      title="Verified Receipt"
      sub={e ? `#${e.id} · Append-only Open Ledger` : undefined}
    >
      {e && (
        <>
          <Body>
            <div className="col center" style={{ alignItems: 'center' }}>
              <span className="circle" style={{ width: 58, height: 58, background: 'var(--emerald-soft)' }}>
                <SealCheck size={30} weight="fill" color="#007a4b" />
              </span>
              <div className="num" style={{ font: '700 3.6rem/1.12 var(--fh)', letterSpacing: '-0.03em', color: e.amount > 0 ? 'var(--emerald-text)' : 'var(--ink)', marginTop: 10 }}>
                {signed(e.amount)}
              </div>
              <div style={{ font: '500 1.35rem/1.35 var(--fb)', color: 'var(--gray-text)', marginTop: 4 }}>{e.type === 'subscription' ? sub : ledgerTitle(db, e)}</div>
            </div>

            <div style={{ width: '100%', borderRadius: 18, background: 'var(--canvas)', padding: '4px 16px', marginTop: 18, textAlign: 'left' }}>
              {rows.map(([k, v], i) => (
                <div key={k} className="row between gap12" style={{ minHeight: 42, padding: '8px 0', borderTop: i ? '1px solid #e9ebee' : 0 }}>
                  <span style={{ font: '500 1.25rem/1.2 var(--fb)', color: 'var(--gray-text)', flex: 'none' }}>{k}</span>
                  <span className="ellipsis num" style={{ font: '600 1.3rem/1.25 var(--fb)', color: 'var(--ink)', textAlign: 'right' }}>{v}</span>
                </div>
              ))}
            </div>

            {c && (
              <button
                className="row between"
                style={{ width: '100%', marginTop: 12, padding: '12px 14px', borderRadius: 14, background: 'var(--pearl)', font: '600 1.3rem/1.2 var(--fh)', color: 'var(--ink)' }}
                onClick={() => {
                  openSheet(null);
                  go(`/cases/${c.id}`);
                }}
              >
                <span>Inspect Case #{c.caseNumber}</span>
                <CaretRight size={14} weight="bold" />
              </button>
            )}

            <div className="center" style={{ font: '500 1.15rem/1.2 var(--fb)', color: 'var(--gray-text)', marginTop: 14 }}>
              Permanent open ledger record.
            </div>
          </Body>
          <Foot>
            <button
              className="btn pearl"
              style={{ flex: 1, minHeight: 50 }}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(e.reference ?? e.id);
                  setCopied(true);
                  toast('Reference copied');
                  setTimeout(() => setCopied(false), 1800);
                } catch {
                  toast('Could not copy on this device', 'warn');
                }
              }}
            >
              {copied ? <Check size={16} weight="bold" color="#007a4b" /> : <ICopy />}
              {copied ? 'Copied' : 'Copy Ref'}
            </button>
            <button className="btn dark" style={{ flex: 1, minHeight: 50 }} onClick={() => openSheet(null)}>Done</button>
          </Foot>
        </>
      )}
    </BottomSheet>
  );
}

/* ── S17 / S17b · Pay or record dues ── */
export function DuesSheet() {
  const { db, sheet, openSheet, me } = useStore();
  const last = useRef<{ memberId: string; upToMonth?: string }>({ memberId: '' });
  const open = sheet?.kind === 'dues';
  if (open) last.current = { memberId: sheet.memberId, upToMonth: sheet.upToMonth };
  const m = memberById(db, last.current.memberId);
  const official = !!m && !!me && m.id !== me.id;
  return (
    <BottomSheet
      raw
      open={open && !!m}
      onClose={() => openSheet(null)}
      title={official ? `Record Dues · ${m!.name}` : 'Pay Monthly Dues'}
      sub={m && (official ? `Official recording · ${m.id} · ${m.district}` : `${m.name} · Keep active streak`)}
    >
      {m && <DuesBody key={`${m.id}:${last.current.upToMonth ?? ''}`} memberId={m.id} official={official} upToMonth={last.current.upToMonth} />}
    </BottomSheet>
  );
}
function DuesBody({ memberId, official, upToMonth }: { memberId: string; official: boolean; upToMonth?: string }) {
  const { db, now, me, dispatch, openSheet, openModal, toast } = useStore();
  const st = memberStatus(db, memberId, now);
  const cur = monthOf(now);
  const initialCount = upToMonth && st.unpaid.includes(upToMonth) ? st.unpaid.indexOf(upToMonth) + 1 : st.unpaid.length;
  const [count, setCount] = useState(initialCount);
  const modes = official ? OFFICIAL_PAY_MODES : SELF_PAY_MODES;
  const [mode, setMode] = useState(modes[0]);
  const [ref, setRef] = useState('');
  const fee = db.settings.monthlyFee;
  const months = st.unpaid.slice(0, count);
  if (official && me && !canRecordDues(me.role)) return <Body><p className="sub">Only the Treasurer or Admin can record dues for others.</p></Body>;
  if (!st.unpaid.length)
    return (
      <Body>
        <div className="col center" style={{ alignItems: 'center', padding: '24px 0 12px' }}>
          <span className="circle" style={{ width: 56, height: 56, background: 'var(--emerald-soft)' }}><ICheck size={26} color="#007a4b" /></span>
          <div className="h-card" style={{ marginTop: 12 }}>All months paid</div>
          <p className="sub" style={{ fontSize: '1.3rem' }}>Paid through {monthLabel(cur)} · Streak {st.streak} months</p>
        </div>
      </Body>
    );
  const pay = () => {
    const next = dispatch({ type: 'pay', memberId, months, mode, reference: ref });
    if (!next) return;
    openSheet(null);
    const entries = next.ledger.slice(-months.length);
    if (official) toast(`${inr(months.length * fee)} recorded for ${memberById(db, memberId)?.name}`);
    openModal({ kind: 'duesPaid', amount: months.length * fee, months, ledgerId: entries[entries.length - 1].id, mode, memberId });
  };
  return (
    <>
      <Body>
        <Label>Select unpaid months (oldest first)</Label>
        <div className="col gap8" style={{ marginBottom: 18 }}>
          {st.unpaid.map((mo, i) => {
            const on = i < count;
            const grace = mo === cur;
            return (
              <motion.button
                key={mo}
                whileTap={{ scale: 0.985 }}
                onClick={() => setCount(on ? i : i + 1)}
                aria-pressed={on}
                className="row gap12"
                style={{ minHeight: 62, padding: '10px 16px 10px 14px', borderRadius: 16, background: '#fff', border: on ? '1.5px solid var(--ink)' : '1px solid var(--input-line)', textAlign: 'left' }}
              >
                <span className="circle" style={{ width: 24, height: 24, borderRadius: 8, background: on ? 'var(--ink)' : '#fff', border: on ? 0 : '1.5px solid var(--muted-bar)' }}>
                  {on && <ICheck size={13} color="#fff" />}
                </span>
                <span className="grow col" style={{ gap: 4, minWidth: 0 }}>
                  <span style={{ font: '700 1.45rem/1.15 var(--fh)', color: 'var(--ink)' }}>{monthLabel(mo)}</span>
                  <span className="row gap6" style={{ font: '500 1.2rem/1.2 var(--fb)', color: 'var(--gray-text)' }}>
                    <i style={{ width: 7, height: 7, borderRadius: 999, background: grace ? 'var(--orange)' : 'var(--red)', flex: 'none' }} />
                    {grace ? 'Grace month · Due now' : 'Missed · Restores streak'}
                  </span>
                </span>
                <span className="amt" style={{ fontSize: '1.45rem' }}>{inr(fee)}</span>
              </motion.button>
            );
          })}
        </div>
        <Label>Payment mode</Label>
        <ModeGrid modes={modes} value={mode} onChange={setMode} />
        <div style={{ height: 18 }} />
        <Field label={official ? 'District receipt / UTR reference' : 'Optional UTR / reference'}>
          <input className="input" style={{ background: 'var(--pearl)', borderColor: 'transparent' }} value={ref} onChange={(e) => setRef(e.target.value)} placeholder={official ? `RCPT-${memberById(db, memberId)?.district.toUpperCase().slice(0, 8)}-0419` : 'e.g. UPI Ref 435289...'} maxLength={30} />
        </Field>
        <hr className="divider" style={{ background: 'var(--divider)', margin: '2px 0 14px' }} />
        <div className="row between">
          <span className="num" style={{ font: '500 1.35rem/1 var(--fb)', color: 'var(--gray-text)' }}>{count} month{count === 1 ? '' : 's'} selected</span>
          <span className="num" style={{ font: '700 2.2rem/1 var(--fh)', color: 'var(--ink)' }}>{inr(count * fee)}</span>
        </div>
      </Body>
      <Foot>
        <button className="cta" disabled={!count} onClick={pay}>{official ? `Record ${inr(count * fee)} Payment` : `Pay ${inr(count * fee)}`}</button>
      </Foot>
    </>
  );
}

/* ── S18b · Add member (Admin) ── */
export function AddMemberSheet() {
  const { sheet, openSheet } = useStore();
  return (
    <BottomSheet raw open={sheet?.kind === 'addMember'} onClose={() => openSheet(null)} title="Add New Member" sub="Admin only · Telangana government teacher">
      <AddMemberBody />
    </BottomSheet>
  );
}
function AddMemberBody() {
  const { db, now, dispatch, openSheet, toast } = useStore();
  const [f, setF] = useState({ name: '', mobile: '', school: '', district: 'Siddipet', role: 'Member' as Role });
  const [tried, setTried] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const digits = f.mobile.replace(/\D/g, '');
  const n = normalizeMobile(f.mobile);
  const errors = {
    name: f.name.trim().length < 3 ? 'Enter the full name.' : null,
    mobile: !n ? 'Enter a valid 10-digit mobile number.' : db.members.some((m) => m.mobile === n) ? 'This mobile number is already registered.' : null,
    school: !f.school.trim() ? 'Enter the school name.' : null,
  };
  const add = () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    if (dispatch({ type: 'addMember', ...f })) {
      openSheet(null);
      toast(`${f.name.trim()} added to the directory`);
    }
  };
  return (
    <>
      <Body>
        <Field label="Full name" error={tried ? errors.name : null}>
          <input className={`input ${tried && errors.name ? 'bad' : ''}`} value={f.name} onChange={set('name')} placeholder="K. Narasimha Rao" autoComplete="off" />
        </Field>
        <Field label="10-digit mobile number" error={tried || digits.length >= 10 ? errors.mobile : null}>
          <input className={`input ${tried && errors.mobile ? 'bad' : ''}`} inputMode="tel" autoComplete="tel" value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value.replace(/[^\d+ ]/g, '').slice(0, 16) })} placeholder="+91 98480 12345" />
        </Field>
        <Field label="School name" error={tried ? errors.school : null}>
          <input className={`input ${tried && errors.school ? 'bad' : ''}`} value={f.school} onChange={set('school')} placeholder="ZPHS Gajwel High School" />
        </Field>
        <Field label={`Telangana district (${TELANGANA_DISTRICTS.length} districts)`}>
          <select className="input" value={f.district} onChange={set('district')}>
            {TELANGANA_DISTRICTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Assign role">
          <select className="input" value={f.role} onChange={set('role')}>
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </select>
        </Field>
        <div className="row gap8" style={{ padding: '12px 14px', borderRadius: 14, background: 'var(--orange-soft)', font: '500 1.25rem/1.4 var(--fb)', color: 'var(--orange-dark)' }}>
          <Info size={16} weight="bold" color="#ff7800" style={{ flex: 'none' }} />
          Joining month automatically set to {monthOf(now)} (current month).
        </div>
      </Body>
      <Foot>
        <button className="cta" onClick={add}>Add Member to Directory</button>
      </Foot>
    </>
  );
}

export function AllSheets() {
  return (
    <>
      <ApproveSheet />
      <ReviewSheet />
      <EvidenceSheet />
      <SanctionSheet />
      <DisburseSheet />
      <HandoverSheet />
      <ReceiptSheet />
      <DuesSheet />
      <AddMemberSheet />
    </>
  );
}
