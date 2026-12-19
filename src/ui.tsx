import { AnimatePresence, motion, useDragControls, type PanInfo } from 'motion/react';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, CaretRight } from '@phosphor-icons/react';
import { resolveTeacherAvatar } from './assetsManifest';
import { hash, memberStatus } from './domain';
import { back, go, useStore } from './store';
import type { DB, Member } from './types';

export const spring = { type: 'spring', stiffness: 420, damping: 36, mass: 0.9 } as const;

/* ── Stroke icons (2px clean geometric strokes) ── */
const S = ({ size, color, w = 2, vb = 24, children }: { size: number; color: string; w?: number; vb?: number; children: ReactNode }) => (
  <svg width={size} height={size} viewBox={`0 0 ${vb} ${vb}`} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);
type IP = { size?: number; color?: string };
export const IHome = ({ size = 20, color = 'currentColor' }: IP) => (
  <S size={size} color={color}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M9 22V12h6v10" /></S>
);
export const IFolder = ({ size = 20, color = 'currentColor' }: IP) => (
  <S size={size} color={color}><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" /></S>
);
export const ILedger = ({ size = 20, color = 'currentColor' }: IP) => (
  <S size={size} color={color}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M16 13H8M16 17H8" /></S>
);
export const IUser = ({ size = 20, color = 'currentColor' }: IP) => (
  <S size={size} color={color}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></S>
);
export const IBell = ({ size = 18, color = 'currentColor' }: IP) => (
  <S size={size} color={color}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></S>
);
export const IEye = ({ size = 16, color = '#18181b', off = false }: IP & { off?: boolean }) => (
  <S size={size} color={color}>
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
    {off && <path d="M3 3l18 18" />}
  </S>
);
export const ISearch = ({ size = 16, color = '#5f5d5e' }: IP) => (
  <S size={size} color={color}><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" /></S>
);
export const IPhone = ({ size = 15, color = '#000505' }: IP) => (
  <S size={size} color={color}>
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
  </S>
);
export const ICheck = ({ size = 18, color = '#01c479', w = 2.6 }: IP & { w?: number }) => (
  <S size={size} color={color} w={w}><path d="M20 6L9 17l-5-5" /></S>
);
export const IChecks = ({ size = 18, color = '#000505' }: IP) => (
  <S size={size} color={color}><path d="M18 6L7 17l-5-5" /><path d="M22 10l-7.5 7.5L13 16" /></S>
);
export const IShare = ({ size = 18, color = '#000505' }: IP) => (
  <S size={size} color={color}><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98" /></S>
);
export const IGear = ({ size = 18, color = '#000505' }: IP) => (
  <S size={size} color={color}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </S>
);
export const IUpload = ({ size = 20, color = '#000505' }: IP) => (
  <S size={size} color={color}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" /></S>
);
export const IDownload = ({ size = 16, color = '#000505' }: IP) => (
  <S size={size} color={color}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" /></S>
);
export const ICamera = ({ size = 18, color = '#000505' }: IP) => (
  <S size={size} color={color}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></S>
);
export const ICopy = ({ size = 16, color = '#000505' }: IP) => (
  <S size={size} color={color}><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></S>
);
export const ILock = ({ size = 14, color = '#5f5d5e' }: IP) => (
  <S size={size} color={color}><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></S>
);
export const IClose = ({ size = 16, color = '#000505' }: IP) => (
  <S size={size} color={color} w={2.2}><path d="M18 6L6 18M6 6l12 12" /></S>
);

/** PRTU crest: obsidian squircle, orange shield outline and spark. */
export function Crest({ size = 44, glow = false, style }: { size?: number; glow?: boolean; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" style={{ flex: 'none', borderRadius: size * 0.3, boxShadow: glow ? '0 8px 24px 0 rgba(255,120,0,0.42)' : undefined, ...style }} aria-hidden>
      <rect width="64" height="64" rx="15" fill="#000505" />
      <path d="M32 12L47 18v12c0 10-6.5 17.5-15 21-8.5-3.5-15-11-15-21V18z" fill="none" stroke="#ff7800" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M32 22c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9z" fill="#ff7800" />
    </svg>
  );
}

/* ── Avatars: photorealistic portraits + open-source DiceBear Personas fallback + initials safety net ── */
const PAIRS: Record<string, [string, string]> = {
  M001: ['#e7e5f4', '#3f3570'],
  M002: ['#ece6df', '#5c4738'],
  M003: ['#f2e4eb', '#753352'],
  M004: ['#e3ece8', '#2c5e4f'],
  M005: ['#efe8dc', '#6e5228'],
  M006: ['#e6ebf0', '#354b63'],
  M007: ['#efe3de', '#7a3e2e'],
  M008: ['#f4ece4', '#8a4f1c'],
};
const POOL = Object.values(PAIRS);
export const initials = (name: string) =>
  name
    .replace(/\./g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
export const avatarColors = (m: Pick<Member, 'id' | 'name'>) => PAIRS[m.id] ?? POOL[hash(m.name) % POOL.length];

export function Avatar({ m, size = 42, db, dot, now }: { m: Member; size?: number; db?: DB; now?: number; dot?: boolean }) {
  const [bg, fg] = avatarColors(m);
  const [failed, setFailed] = useState(false);
  const src = useMemo(() => resolveTeacherAvatar(m.id, m.name, Math.max(96, size * 2)), [m.id, m.name, size]);
  useEffect(() => { setFailed(false); }, [src]);
  const active = db && now ? memberStatus(db, m.id, now).active : true;
  const d = size >= 60 ? 18 : size >= 42 ? 12 : 10;
  return (
    <span className="avatar" style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.34 }}>
      {!failed ? (
        <img src={src} alt={m.name} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        initials(m.name)
      )}
      {dot && db && <i className="dot" style={{ width: d, height: d, background: active ? 'var(--emerald)' : 'var(--orange)' }} />}
    </span>
  );
}

/* ── Focus trap helper for accessible sheets & modals ── */
function useDialogAccessibility(open: boolean, onClose: () => void, containerRef: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && containerRef.current) {
        const focusables = containerRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open, onClose, containerRef]);
}

/* ── Header ── */
export function TopBar({ title, right, fallback = '/', onBack }: { title: ReactNode; right?: ReactNode; fallback?: string; onBack?: () => void }) {
  return (
    <header className="top">
      <button className="icon-btn" onClick={onBack ?? (() => back(fallback))} aria-label="Back">
        <ArrowLeft size={18} weight="bold" color="#000505" />
      </button>
      <h1 className="h-nav ellipsis">{title}</h1>
      {right ?? <span className="spacer40" />}
    </header>
  );
}

/* ── Filter pills with sliding layoutId highlight ── */
export function Filters<T extends string>({
  value,
  options,
  onChange,
  label,
  inline,
  extra,
}: {
  value: T;
  options: { id: T; label: ReactNode }[];
  onChange: (v: T) => void;
  label?: string;
  inline?: boolean;
  extra?: ReactNode;
}) {
  const id = useId();
  return (
    <div className={`filters${inline ? ' inline' : ''}`} role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} role="tab" aria-selected={value === o.id} className={`filter ${value === o.id ? 'on' : ''}`} onClick={() => onChange(o.id)}>
          {value === o.id && <motion.span layoutId={`f-${id}`} className="bg" transition={spring} />}
          {o.label}
        </button>
      ))}
      {extra}
    </div>
  );
}

export function Seg<T extends string>({ value, options, onChange, style }: { value: T; options: { id: T; label: ReactNode }[]; onChange: (v: T) => void; style?: CSSProperties }) {
  const id = useId();
  return (
    <div className="seg" role="tablist" style={style}>
      {options.map((o) => (
        <button key={o.id} role="tab" aria-selected={value === o.id} className={value === o.id ? 'on' : ''} onClick={() => onChange(o.id)}>
          {value === o.id && <motion.span layoutId={`s-${id}`} className="thumb" transition={spring} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ on, onChange, label, orange }: { on: boolean; onChange: (v: boolean) => void; label: string; orange?: boolean }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} className={`toggle ${on ? 'on' : ''} ${orange ? 'orange-on' : ''}`} onClick={() => onChange(!on)}>
      <motion.i className="knob" animate={{ x: on ? 22 : 0 }} transition={spring} />
    </button>
  );
}

/* ── Bottom sheet: swipe down to close ── */
/** `raw` children supply their own .sheet-body and .sheet-foot, so form state lives and resets with them. */
export function BottomSheet({ open, onClose, title, sub, children, footer, head, raw }: { open: boolean; onClose: () => void; title: ReactNode; sub?: ReactNode; children: ReactNode; footer?: ReactNode; head?: ReactNode; raw?: boolean }) {
  const drag = useDragControls();
  const ref = useRef<HTMLDivElement>(null);
  useDialogAccessibility(open, onClose, ref);
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="scrim" className="scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
          <motion.div
            ref={ref}
            key="sheet"
            className="sheet"
            role="dialog"
            aria-modal="true"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={spring}
            drag="y"
            dragListener={false}
            dragControls={drag}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.55 }}
            onDragEnd={(_: unknown, i: PanInfo) => (i.offset.y > 100 || i.velocity.y > 550) && onClose()}
          >
            <div onPointerDown={(e) => drag.start(e)} style={{ touchAction: 'none', cursor: 'grab' }}>
              <div className="sheet-handle" />
              <div className="sheet-head">
                {head}
                <div className="grow">
                  <h2 className="sheet-title">{title}</h2>
                  {sub && <div className="sheet-sub">{sub}</div>}
                </div>
                <button className="icon-btn sm" onClick={onClose} aria-label="Close">
                  <IClose size={15} />
                </button>
              </div>
            </div>
            {raw ? children : <div className="sheet-body">{children}</div>}
            {footer && <div className="sheet-foot">{footer}</div>}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function ModalShell({ open, onClose, children, scrim = 0.44, style, className = 'modal' }: { open: boolean; onClose: () => void; children: ReactNode; scrim?: number; style?: CSSProperties; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogAccessibility(open, onClose, ref);
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="ms" className="modal-scrim" style={{ background: `rgba(0,5,5,${scrim})` }} onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
          <div className="modal-wrap">
            <motion.div
              ref={ref}
              key="m"
              className={className}
              role="dialog"
              aria-modal="true"
              style={style}
              initial={{ opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 8 }}
              transition={spring}
            >
              {children}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ── Floating 4+1 Frosted Glass Dock with Ember Orb ── */
export function Dock({ tab, badge }: { tab: string; badge?: boolean }) {
  const { openSheet } = useStore();
  const Tab = ({ id, label, Icon, to }: { id: string; label: string; Icon: typeof IHome; to: string }) => {
    const active = tab === id;
    return (
      <button className={`dock-tab ${active ? 'on' : ''}`} onClick={() => go(to)} aria-current={active ? 'page' : undefined}>
        <motion.span animate={{ y: active ? -1.5 : 0 }} transition={spring} style={{ display: 'grid', placeItems: 'center' }}>
          <Icon size={20} color={active ? '#000505' : '#858283'} />
        </motion.span>
        <span>{label}</span>
        {id === 'cases' && badge && <i className="badge" />}
      </button>
    );
  };
  return (
    <nav className="dock" aria-label="Main">
      <Tab id="home" label="Home" Icon={IHome} to="/" />
      <Tab id="cases" label="Cases" Icon={IFolder} to="/cases" />
      <div className="orb-wrap">
        <motion.button className="orb" aria-label="PRTU quick actions" whileTap={{ scale: 0.9 }} onClick={() => openSheet({ kind: 'orb' })}>
          <Crest size={54} style={{ borderRadius: 999 }} />
        </motion.button>
        <span className="orb-label">PRTU</span>
      </div>
      <Tab id="ledger" label="Ledger" Icon={ILedger} to="/ledger" />
      <Tab id="me" label="Me" Icon={IUser} to="/me" />
    </nav>
  );
}

/* ── Small shared pieces ── */
export function Row({ icon, title, sub, right, onClick, chevron = true }: { icon?: ReactNode; title: ReactNode; sub?: ReactNode; right?: ReactNode; onClick?: () => void; chevron?: boolean }) {
  return (
    <button className="list-row" onClick={onClick} disabled={!onClick} style={{ cursor: onClick ? 'pointer' : 'default' }}>
      {icon}
      <span className="grow col gap4">
        <span className="t-title ellipsis">{title}</span>
        {sub && <span className="sub ellipsis">{sub}</span>}
      </span>
      {right}
      {chevron && onClick && <CaretRight size={14} weight="bold" color="#858283" />}
    </button>
  );
}

export function Stages({ n }: { n: number }) {
  return (
    <div className="stage-dashes" aria-label={`Stage ${n} of 8`}>
      {Array.from({ length: 8 }, (_, i) => (
        <motion.i key={i} className={i + 1 < n || n === 8 ? 'done' : i + 1 === n ? 'now' : ''} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: i * 0.035, ...spring }} style={{ transformOrigin: 'left' }} />
      ))}
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="col center" style={{ alignItems: 'center', padding: '36px 24px' }}>
      <span className="circle" style={{ width: 64, height: 64, background: 'var(--canvas)', border: '1px solid var(--card-line)' }}>
        <ISearch size={22} />
      </span>
      <div className="h-card" style={{ fontSize: '1.7rem', marginTop: 14 }}>{title}</div>
      <p className="sub" style={{ fontSize: '1.3rem', margin: '6px 0 16px', lineHeight: 1.45 }}>{body}</p>
      {action}
    </div>
  );
}

export function Field({ label, hint, children, error }: { label: ReactNode; hint?: ReactNode; children: ReactNode; error?: string | null }) {
  return (
    <label style={{ display: 'block', marginBottom: 16 }}>
      <span className="row between gap8">
        <span className="field-label">{label}</span>
        {hint && <span className="field-label" style={{ letterSpacing: 0, textTransform: 'none', fontWeight: 600 }}>{hint}</span>}
      </span>
      {children}
      {error && <div className="err">{error}</div>}
    </label>
  );
}

export function ToastStack() {
  const { toasts, dismissToast } = useStore();
  return (
    <div className="toasts" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            className={`toast ${t.tone}`}
            role={t.tone === 'err' ? 'alert' : 'status'}
            drag="y"
            dragConstraints={{ top: -60, bottom: 0 }}
            dragElastic={{ top: 0.4, bottom: 0.05 }}
            onDragEnd={(_: unknown, i: PanInfo) => (i.offset.y < -20 || i.velocity.y < -250) && dismissToast(t.id)}
            onClick={() => dismissToast(t.id)}
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.96 }}
            transition={spring}
            layout
          >
            <i className="tdot" />
            <span className="grow">{t.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Rupee figure with smooth tabular count-up and blur privacy morph. */
export function Rupee({ value, hidden, className, style }: { value: number; hidden?: boolean; className?: string; style?: CSSProperties }) {
  const [shown, setShown] = useState(value);
  const prevRef = useRef(value);
  useEffect(() => {
    const from = prevRef.current;
    prevRef.current = value;
    if (from === value || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const dur = 420;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(from + (value - from) * eased));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <motion.span
      className={`num ${className ?? ''}`}
      style={{ display: 'inline-block', ...style }}
      animate={{ filter: hidden ? 'blur(0px)' : 'blur(0px)', opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      <AnimatePresence mode="wait" initial={false}>
        {hidden ? (
          <motion.span key="masked" initial={{ opacity: 0, filter: 'blur(8px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, filter: 'blur(8px)' }} transition={{ duration: 0.18 }}>
            ₹ ••••••
          </motion.span>
        ) : (
          <motion.span key="shown" initial={{ opacity: 0, filter: 'blur(8px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, filter: 'blur(8px)' }} transition={{ duration: 0.18 }}>
            ₹{shown.toLocaleString('en-IN')}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.span>
  );
}
