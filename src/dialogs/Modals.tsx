import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Check, SealCheck, Star, WarningCircle } from '@phosphor-icons/react';
import { caseById, memberById, memberStatus, monthLabel, monthOf } from '../domain';
import { inr, modeShort } from '../parts';
import { go, useStore } from '../store';
import { Avatar, Crest, ModalShell, spring } from '../ui';

const BRAND = ['#ff7800', '#01c479', '#000505', '#ffae66'];

async function burst() {
  const canvas = document.querySelector<HTMLCanvasElement>('#confetti');
  if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { default: confetti } = await import('canvas-confetti');
  const fire = confetti.create(canvas, { resize: true });
  fire({ particleCount: 90, spread: 80, startVelocity: 38, origin: { y: 0.32 }, colors: BRAND, shapes: ['square', 'circle'], scalar: 0.9, ticks: 220 });
  setTimeout(() => fire({ particleCount: 50, angle: 60, spread: 60, origin: { x: 0, y: 0.5 }, colors: BRAND }), 180);
  setTimeout(() => fire({ particleCount: 50, angle: 120, spread: 60, origin: { x: 1, y: 0.5 }, colors: BRAND }), 300);
}

export function Modals() {
  const { modal, openModal } = useStore();
  const close = () => openModal(null);
  const kind = modal?.kind;
  useEffect(() => {
    if (kind === 'duesPaid' || kind === 'completed') void burst();
  }, [kind, modal]);
  return (
    <>
      <canvas id="confetti" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 50 }} />
      <ModalShell open={kind === 'duesPaid'} onClose={close}><DuesPaid /></ModalShell>
      <ModalShell open={kind === 'completed'} onClose={close}><Completed /></ModalShell>
      <ModalShell open={kind === 'confirm'} onClose={close} style={{ borderRadius: 26 }}><Confirm /></ModalShell>
      <ModalShell open={kind === 'qr'} onClose={close} scrim={0.7} className="modal qr-pass" style={{ background: 'transparent', padding: 0, boxShadow: 'none' }}><QrPass /></ModalShell>
      <ModalShell open={kind === 'photo'} onClose={close} scrim={0.85} style={{ background: 'transparent', padding: 0, boxShadow: 'none' }}><Photo /></ModalShell>
    </>
  );
}

/* S24 */
function DuesPaid() {
  const { db, now, modal, openModal, openSheet } = useStore();
  if (modal?.kind !== 'duesPaid') return null;
  const st = memberStatus(db, modal.memberId, now);
  const labels = modal.months.map(monthLabel);
  const sameYear = modal.months.length === 2 && modal.months[0].slice(0, 4) === modal.months[1].slice(0, 4);
  const span =
    labels.length === 1
      ? labels[0]
      : labels.length === 2
        ? sameYear
          ? `${labels[0].slice(0, 3)} & ${labels[1]}`
          : `${labels[0]} & ${labels[1]}`
        : `${labels.length} months`;
  return (
    <div className="col center" style={{ alignItems: 'center' }}>
      <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ ...spring, stiffness: 300, damping: 16 }} className="circle" style={{ width: 78, height: 78, background: 'var(--emerald-soft)' }}>
        <svg width={38} height={38} viewBox="0 0 24 24" fill="none" stroke="#007a4b" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <motion.path d="M20 6L9 17l-5-5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.42, delay: 0.12, ease: 'easeOut' }} />
        </svg>
      </motion.span>
      <h2 style={{ font: '700 2.5rem/1.2 var(--fh)', letterSpacing: '-0.025em', color: 'var(--ink)', margin: '16px 0 0' }}>Dues Paid!</h2>
      <p style={{ font: '400 1.4rem/1.45 var(--fb)', color: 'var(--gray-text)', margin: '6px 6px 0' }}>{inr(modal.amount)} recorded to Open Ledger for {span}.</p>
      <span className={`chip sm ${st.active ? 'green' : 'orange'}`} style={{ marginTop: 14 }}>
        {st.active ? (
          <>
            <Check size={12} weight="bold" color="#007a4b" /> Active · {st.streak}-month streak kept
          </>
        ) : (
          <>
            <i style={{ width: 6, height: 6, borderRadius: 999, background: 'var(--orange)' }} />
            {st.streak} / {db.settings.activeMonthsRequired} mo · {st.monthsToActive} to go
          </>
        )}
      </span>
      <div className="row between gap8" style={{ width: '100%', marginTop: 16, padding: '12px 16px', borderRadius: 16, background: 'var(--canvas)' }}>
        <span className="num ellipsis" style={{ font: '600 1.25rem/1.2 var(--fb)', color: 'var(--gray-text)' }}>#{modal.ledgerId} · {modeShort(modal.mode)} Verified</span>
        <span className="amt" style={{ color: 'var(--emerald-text)', fontSize: '1.5rem' }}>+{inr(modal.amount)}</span>
      </div>
      <div className="row gap10" style={{ width: '100%', marginTop: 18 }}>
        <button
          className="btn pearl"
          style={{ flex: 1 }}
          onClick={() => {
            openModal(null);
            openSheet({ kind: 'receipt', ledgerId: modal.ledgerId });
          }}
        >
          View Receipt
        </button>
        <button className="btn dark" style={{ flex: 1 }} onClick={() => openModal(null)}>Done</button>
      </div>
    </div>
  );
}

/* S25 */
function Completed() {
  const { db, modal, openModal, toast } = useStore();
  if (modal?.kind !== 'completed') return null;
  const c = caseById(db, modal.caseId);
  if (!c) return null;
  const m = memberById(db, c.applicantId)!;
  const by = c.handover ? memberById(db, c.handover.by) : undefined;
  const photo = c.handover?.photos[0]?.dataUrl;
  const share = async () => {
    const text = `PRTU Case #${c.caseNumber} completed · ${inr(c.amount)} delivered to ${m.name} with verified handover proof.`;
    try {
      if (navigator.share) await navigator.share({ title: 'PRTU Welfare', text });
      else {
        await navigator.clipboard.writeText(text);
        toast('Update copied to share');
      }
    } catch {
      /* dismissed */
    }
  };
  return (
    <div className="col center" style={{ alignItems: 'center' }}>
      <div style={{ position: 'relative', width: '100%', height: 150, borderRadius: 20, overflow: 'hidden', border: '1.5px solid var(--emerald)', background: 'linear-gradient(135deg, #efe8df, #ddd2c4)', display: 'grid', placeItems: 'center' }}>
        {photo ? (
          <img src={photo} alt="Handover proof" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <div className="row">
            {by && <Avatar m={by} size={56} />}
            <span style={{ marginLeft: -10 }}><Avatar m={m} size={56} /></span>
          </div>
        )}
        <span className="chip green sm" style={{ position: 'absolute', top: 10, right: 10, background: '#fff' }}>
          <SealCheck size={13} weight="fill" color="#007a4b" /> Handover Sealed
        </span>
      </div>
      <h2 style={{ font: '700 2.3rem/1.2 var(--fh)', letterSpacing: '-0.02em', color: 'var(--ink)', margin: '16px 0 0' }}>Case #{c.caseNumber} Completed!</h2>
      <p style={{ font: '400 1.4rem/1.45 var(--fb)', color: 'var(--gray-text)', margin: '6px 4px 0' }}>{inr(c.amount)} safely delivered and verified for {m.name} with handover proof.</p>
      <span className="chip orange sm" style={{ marginTop: 12 }}>
        <Star size={12} weight="fill" color="#ff7800" /> Stage 8 of 8 · Closed &amp; Archived
      </span>
      <p style={{ font: '400 1.2rem/1.4 var(--fb)', color: 'var(--gray-text)', margin: '10px 6px 0' }}>All {db.members.length} teachers can now view the verified handover record in Open Ledger.</p>
      <div className="row gap10" style={{ width: '100%', marginTop: 16 }}>
        <button className="btn pearl" style={{ flex: 1 }} onClick={share}>Share Update</button>
        <button className="btn dark" style={{ flex: 1 }} onClick={() => (openModal(null), go('/cases'))}>Back to Cases</button>
      </div>
    </div>
  );
}

/* S26b */
function Confirm() {
  const { modal, openModal } = useStore();
  if (modal?.kind !== 'confirm') return null;
  return (
    <div className="col center" style={{ alignItems: 'center' }}>
      <span className="circle" style={{ width: 52, height: 52, background: 'var(--red-soft)' }}><WarningCircle size={26} weight="bold" color="#d61022" /></span>
      <h2 style={{ font: '700 2rem/1.25 var(--fh)', color: 'var(--ink)', margin: '14px 0 0' }}>{modal.title}</h2>
      <p style={{ font: '400 1.35rem/1.45 var(--fb)', color: 'var(--gray-text)', margin: '6px 4px 0' }}>{modal.body}</p>
      <div className="row gap10" style={{ width: '100%', marginTop: 20 }}>
        <button className="btn pearl" style={{ flex: 1 }} onClick={() => openModal(null)} autoFocus>Cancel</button>
        <button
          className="btn red"
          style={{ flex: 1 }}
          onClick={() => {
            openModal(null);
            modal.onConfirm();
          }}
        >
          {modal.confirm}
        </button>
      </div>
    </div>
  );
}

/* S26a · Apple Wallet Obsidian + Fire Orange SVG QR Pass */
function QrPass() {
  const { db, now, me, modal, openModal, toast } = useStore();
  const [svgUri, setSvgUri] = useState('');
  const open = modal?.kind === 'qr';
  const payload = me ? `PRTU-WELFARE|${me.id}|${me.name}|${me.district}|${monthOf(now)}` : '';

  useEffect(() => {
    if (!open || !payload) return;
    let active = true;
    import('qrcode').then(({ default: QRCode }) =>
      QRCode.toString(payload, { type: 'svg', margin: 0, color: { dark: '#000505', light: '#ffffff' }, errorCorrectionLevel: 'M' }).then((svg) => {
        if (active) setSvgUri(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`);
      }),
    );
    return () => { active = false; };
  }, [open, payload]);

  if (!open || !me) return null;
  const st = memberStatus(db, me.id, now);
  const download = async () => {
    const { default: QRCode } = await import('qrcode');
    const png = await QRCode.toDataURL(payload, { margin: 2, width: 400, color: { dark: '#000505', light: '#ffffff' }, errorCorrectionLevel: 'M' });
    const a = document.createElement('a');
    a.href = png;
    a.download = `prtu-pass-${me.id}.png`;
    a.click();
    toast('Pass QR saved');
  };

  return (
    <div style={{ perspective: 900 }}>
      <motion.div
        initial={{ rotateX: 8, scale: 0.94, opacity: 0 }}
        animate={{ rotateX: 0, scale: 1, opacity: 1 }}
        transition={spring}
        style={{ position: 'relative', overflow: 'hidden', borderRadius: 28, background: 'var(--ink)', border: '1.2px solid rgba(255,120,0,0.42)', boxShadow: '0 24px 60px -12px rgba(255,120,0,0.34)', padding: '20px 20px 18px' }}
      >
        <span aria-hidden style={{ position: 'absolute', right: -80, top: -90, width: 260, height: 220, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,120,0,0.42), rgba(0,5,5,0))' }} />
        <span aria-hidden className="qr-glint" />
        <div className="row gap10" style={{ position: 'relative' }}>
          <Crest size={38} />
          <div className="grow">
            <div style={{ font: '700 1.4rem/1.2 var(--fh)', letterSpacing: '0.06em', color: '#fff' }}>PRTU WELFARE</div>
            <div style={{ font: '500 1.05rem/1.2 var(--fb)', letterSpacing: '0.05em', color: '#b4b6bc', marginTop: 2 }}>MEMBER IDENTITY PASS</div>
          </div>
          <span className="chip sm" style={{ background: st.active ? '#0b3b28' : 'rgba(255,120,0,0.2)', color: st.active ? '#34e89e' : '#ffb570', fontWeight: 700, letterSpacing: '0.04em' }}>{st.active ? 'ACTIVE' : 'INACTIVE'}</span>
        </div>
        <div className="col center" style={{ alignItems: 'center', marginTop: 16, position: 'relative' }}>
          <Avatar m={me} size={68} />
          <div style={{ font: '700 2.1rem/1.2 var(--fh)', color: '#fff', marginTop: 10 }}>{me.name}</div>
          <div style={{ font: '400 1.25rem/1.35 var(--fb)', color: '#c4c6cc', marginTop: 4 }}>{me.id} · {me.school} · {me.district}</div>
          <motion.div initial={{ scale: 0.88, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...spring, delay: 0.08 }} style={{ width: 164, height: 164, borderRadius: 20, background: '#fff', padding: 14, marginTop: 14 }}>
            {svgUri && <img src={svgUri} alt={`QR pass for ${me.name}`} style={{ width: '100%', height: '100%', display: 'block' }} />}
          </motion.div>
        </div>
        <div style={{ height: 1, background: 'rgba(255,255,255,0.12)', margin: '16px 0 12px' }} />
        <div className="row between" style={{ position: 'relative' }}>
          <div>
            <div style={{ font: '600 1rem/1 var(--fb)', letterSpacing: '0.06em', color: '#a1a4ac' }}>STREAK</div>
            <div className="num" style={{ font: '700 1.6rem/1.2 var(--fb)', color: st.active ? '#34e89e' : '#ffb570', marginTop: 5 }}>{st.streak} Months</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ font: '600 1rem/1 var(--fb)', letterSpacing: '0.06em', color: '#a1a4ac' }}>MEMBER SINCE</div>
            <div className="num" style={{ font: '700 1.6rem/1.2 var(--fb)', color: '#fff', marginTop: 5 }}>{monthLabel(me.joiningMonth)}</div>
          </div>
        </div>
      </motion.div>
      <div className="row gap10" style={{ marginTop: 12 }}>
        <button className="btn white" style={{ flex: 1, minHeight: 48 }} onClick={download} disabled={!svgUri}>Download Pass</button>
        <button className="btn" style={{ minWidth: 104, minHeight: 48, background: '#262a2e', color: '#fff' }} onClick={() => openModal(null)}>Close</button>
      </div>
    </div>
  );
}

function Photo() {
  const { modal, openModal } = useStore();
  if (modal?.kind !== 'photo') return null;
  return (
    <div className="col" style={{ alignItems: 'center', gap: 12 }}>
      <img src={modal.src} alt={modal.name} style={{ maxWidth: '100%', maxHeight: '72dvh', borderRadius: 18, background: '#fff', objectFit: 'contain' }} />
      <div className="row between gap10" style={{ width: '100%' }}>
        <span className="ellipsis" style={{ font: '600 1.35rem/1.25 var(--fb)', color: '#fff' }}>{modal.name}</span>
        <button className="btn white" style={{ minHeight: 42 }} onClick={() => openModal(null)}>Close</button>
      </div>
    </div>
  );
}
