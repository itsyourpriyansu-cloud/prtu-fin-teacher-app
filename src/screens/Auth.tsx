import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Backspace } from '@phosphor-icons/react';
import { DEMO_ACCOUNTS, DEMO_OTP, formatMobile, normalizeMobile } from '../demoConfig';
import { memberStatus } from '../domain';
import { useStore } from '../store';
import { Avatar, Crest, TopBar, spring } from '../ui';

export function Splash() {
  return (
    <div
      className="screen no-dock col between center"
      style={{
        alignItems: 'center',
        paddingTop: 'max(56px, env(safe-area-inset-top) + 32px)',
        paddingBottom: 'max(48px, env(safe-area-inset-bottom) + 28px)',
        paddingLeft: 24,
        paddingRight: 24,
      }}
    >
      <span aria-hidden style={{ height: 12 }} />
      <div className="col center" style={{ alignItems: 'center', position: 'relative' }}>
        <motion.div
          aria-hidden
          animate={{ scale: [0.94, 1.06, 0.94], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            position: 'absolute',
            top: -42,
            width: 184,
            height: 184,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,120,0,0.24) 0%, rgba(246,247,249,0) 70%)',
            pointerEvents: 'none',
          }}
        />
        <motion.div initial={{ scale: 0.78, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={spring} style={{ position: 'relative' }}>
          <Crest size={96} glow />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14, ...spring }} style={{ marginTop: 22 }}>
          <div style={{ font: '700 3rem/1.15 var(--fh)', letterSpacing: '-0.03em', color: 'var(--ink)' }}>PRTU Welfare</div>
          <div style={{ font: '500 1.4rem/1.35 var(--fb)', color: 'var(--gray-text)', marginTop: 6 }}>Telangana Teachers&apos; Mutual Welfare Fund</div>
        </motion.div>
      </div>
      <div className="col center" style={{ alignItems: 'center', gap: 16, width: '100%' }}>
        <div style={{ width: 148, height: 4, borderRadius: 999, background: 'var(--divider)', overflow: 'hidden' }}>
          <motion.i
            style={{ display: 'block', height: '100%', background: 'var(--orange)', borderRadius: 999, transformOrigin: 'left' }}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 1.0, ease: 'easeInOut' }}
          />
        </div>
        <div style={{ font: '500 1.2rem/1.2 var(--fb)', color: 'var(--gray-text)' }}>Open Ledger · Verified Solidarity</div>
      </div>
    </div>
  );
}

const SHORT: Record<string, string> = { Admin: 'Admin', President: 'Pres', Secretary: 'Sec', Treasurer: 'Treas', Committee: 'Comm' };

function cleanIndianDigits(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.length > 10 && d.startsWith('91')) d = d.slice(2);
  else if (d.length > 10 && d.startsWith('0')) d = d.slice(1);
  return d.slice(0, 10);
}

export function SignIn() {
  const { db, now, signIn, toast } = useStore();
  const [mobile, setMobile] = useState('');
  const [step, setStep] = useState<'mobile' | 'otp'>('mobile');
  const [error, setError] = useState<string | null>(null);

  const send = (raw = mobile) => {
    const n = normalizeMobile(raw);
    if (!n) return setError('Enter a valid 10-digit mobile number.');
    if (!db.members.some((m) => m.mobile === n)) return setError('This number is not registered with PRTU Welfare.');
    setMobile(n);
    setError(null);
    setStep('otp');
  };

  if (step === 'otp') {
    const member = db.members.find((m) => m.mobile === mobile)!;
    return (
      <Otp
        mobile={mobile}
        onBack={() => setStep('mobile')}
        onDone={() => {
          signIn(member.id);
          toast(`Welcome, ${member.name.split(' ')[0]}`);
        }}
      />
    );
  }

  return (
    <div className="screen no-dock">
      <div className="row gap10" style={{ marginBottom: 20 }}>
        <Crest size={44} />
        <div className="grow">
          <div className="h-screen">PRTU Welfare</div>
          <div style={{ font: '500 1.3rem/1.25 var(--fb)', color: 'var(--gray-text)', marginTop: 2 }}>Sign in with your registered mobile</div>
        </div>
      </div>

      <form
        className="card"
        style={{ padding: 18 }}
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <label className="field-label" htmlFor="mobile">Mobile number</label>
        <div className="row" style={{ minHeight: 50, borderRadius: 14, background: 'var(--canvas)', border: `1px solid ${error ? 'var(--red)' : 'var(--input-line)'}`, padding: '0 14px', gap: 12 }}>
          <span className="num" style={{ font: '700 1.5rem/1 var(--fb)', color: 'var(--ink)' }}>+91</span>
          <i style={{ width: 1, height: 22, background: 'var(--input-line)' }} />
          <input
            id="mobile"
            inputMode="tel"
            autoComplete="tel"
            placeholder="98480 00007"
            value={mobile.length > 5 ? `${mobile.slice(0, 5)} ${mobile.slice(5)}` : mobile}
            onChange={(e) => {
              setMobile(cleanIndianDigits(e.target.value));
              setError(null);
            }}
            style={{ flex: 1, border: 0, background: 'none', outline: 0, font: '600 1.55rem/1.2 var(--fb)', color: 'var(--ink)', minWidth: 0, letterSpacing: '0.02em' }}
          />
        </div>
        {error && <div className="err">{error}</div>}
        <button className="cta" style={{ marginTop: 16 }} type="submit">Send 6-Digit OTP</button>
      </form>

      <div className="row gap6" style={{ margin: '14px 0 18px', flexWrap: 'wrap', justifyContent: 'center' }}>
        {['Open Ledger', 'Democratic Voting', 'Dual Sanction', 'Handover Proof'].map((t) => (
          <span key={t} className="chip white sm" style={{ color: 'var(--gray-text)' }}>{t}</span>
        ))}
      </div>

      <div className="label" style={{ marginBottom: 9 }}>Quick demo accounts (OTP 123456)</div>
      <div className="card" style={{ padding: '4px 0' }}>
        {DEMO_ACCOUNTS.map((a) => {
          const m = db.members.find((x) => x.mobile === a.mobile);
          if (!m) return null;
          const st = memberStatus(db, m.id, now);
          const chip = m.role !== 'Member' ? SHORT[m.role] : st.active ? 'Active' : `${st.streak} mo`;
          const sub = m.role !== 'Member' ? `${m.role} · ${m.district}` : st.active ? `Active Member · ${st.streak} mo` : `Inactive Member · ${st.streak} mo`;
          return (
            <motion.button key={a.mobile} whileTap={{ scale: 0.985 }} className="list-row" style={{ padding: '10px 14px', gap: 11 }} onClick={() => send(a.mobile)}>
              <Avatar m={m} size={38} db={db} now={now} dot />
              <span className="grow col" style={{ gap: 2 }}>
                <span className="t-title ellipsis">{m.name}</span>
                <span className="sub ellipsis">{sub}</span>
              </span>
              <span className={`chip sm ${m.role === 'Member' && !st.active ? 'orange' : 'pearl'}`} style={{ minWidth: 56 }}>{chip}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

const LETTERS = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ'];

function Otp({ mobile, onBack, onDone }: { mobile: string; onBack: () => void; onDone: () => void }) {
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  const [left, setLeft] = useState(30);
  const input = useRef<HTMLInputElement>(null);
  const { toast } = useStore();

  useEffect(() => {
    const id = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  // Only auto-focus the native input on touch devices or when user explicitly taps the digit boxes,
  // avoiding a double keyboard on phones while preserving hardware keyboard entry on desktop.
  useEffect(() => {
    if (matchMedia('(pointer: coarse)').matches) input.current?.focus();
  }, []);

  const verify = (c = code) => {
    if (c.length < 6) return;
    if (c === DEMO_OTP) onDone();
    else {
      setWrong(true);
      toast('That code is not right. Use the demo code 123456.', 'err');
    }
  };
  const set = (c: string) => {
    const next = c.replace(/\D/g, '').slice(0, 6);
    setCode(next);
    setWrong(false);
    if (next.length === 6) verify(next);
  };

  return (
    <div className="screen no-dock col" style={{ paddingBottom: 0 }}>
      <TopBar title="Verify OTP" onBack={onBack} />
      <div style={{ padding: '6px 2px 0' }}>
        <div style={{ font: '700 2.4rem/1.2 var(--fh)', letterSpacing: '-0.025em', color: 'var(--ink)' }}>Enter 6-digit code</div>
        <div style={{ font: '500 1.35rem/1.4 var(--fb)', color: 'var(--gray-text)', marginTop: 6 }}>
          Sent to <span className="num">{formatMobile(mobile)}</span> ·{' '}
          <button onClick={onBack} className="link" style={{ display: 'inline-flex', minHeight: 32, padding: '2px 4px', margin: '-2px -4px' }}>
            Change number
          </button>
        </div>
        <motion.div
          className="row"
          style={{ gap: 8, marginTop: 28, position: 'relative', cursor: 'text' }}
          animate={wrong ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }}
          transition={{ duration: 0.32 }}
          onClick={() => input.current?.focus()}
        >
          {Array.from({ length: 6 }, (_, i) => {
            const active = i === Math.min(code.length, 5);
            return (
              <div
                key={i}
                className="num"
                style={{
                  flex: 1,
                  minWidth: 0,
                  height: 56,
                  borderRadius: 14,
                  background: '#fff',
                  display: 'grid',
                  placeItems: 'center',
                  font: '700 2.3rem/1 var(--fh)',
                  color: 'var(--ink)',
                  border: wrong ? '2px solid var(--red)' : active ? '2px solid var(--orange)' : `1px solid ${i < code.length ? 'var(--muted-bar)' : 'var(--divider)'}`,
                  boxShadow: active && !wrong ? '0 0 12px rgba(255,120,0,0.28)' : 'var(--sh-btn)',
                }}
              >
                {code[i] ?? ''}
              </div>
            );
          })}
          <input
            ref={input}
            className="sr"
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-label="One-time code"
            value={code}
            onChange={(e) => set(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && verify()}
          />
        </motion.div>
        <div className="center" style={{ marginTop: 20 }}>
          <button
            type="button"
            className="chip orange"
            onClick={() => set(DEMO_OTP)}
            aria-label="Fill demo code 123456"
          >
            Demo code is 123456
          </button>
        </div>
        <div className="center" style={{ font: '500 1.3rem/1.3 var(--fb)', color: 'var(--gray-text)', marginTop: 18 }}>
          Didn&apos;t receive code?{' '}
          {left > 0 ? (
            <span className="num">Resend in {left}s</span>
          ) : (
            <button
              className="link"
              style={{ display: 'inline-flex', minHeight: 36 }}
              onClick={() => {
                setLeft(30);
                toast('New code sent · Demo code is 123456');
              }}
            >
              Resend code
            </button>
          )}
        </div>
      </div>
      <div style={{ flex: 1, minHeight: 20 }} />
      <div style={{ paddingBottom: 'max(18px, env(safe-area-inset-bottom) + 12px)' }}>
        <button className="cta" disabled={code.length < 6} onClick={() => verify()}>Verify &amp; Enter</button>
      </div>
      <div className="otp-keypad" aria-hidden="false">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <Key key={n} onClick={() => set(wrong ? String(n) : code + n)} label={String(n)} sub={LETTERS[n - 1]} />
        ))}
        <span />
        <Key onClick={() => set(wrong ? '0' : code + '0')} label="0" />
        <motion.button whileTap={{ scale: 0.94 }} onClick={() => set(code.slice(0, -1))} aria-label="Delete" style={{ height: 50, borderRadius: 10, background: '#d5d8df', display: 'grid', placeItems: 'center' }}>
          <Backspace size={22} weight="bold" color="#000505" />
        </motion.button>
      </div>
    </div>
  );
}

function Key({ label, sub, onClick }: { label: string; sub?: string; onClick: () => void }) {
  return (
    <motion.button whileTap={{ scale: 0.94, backgroundColor: '#f1f2f6' }} onClick={onClick} style={{ height: 50, borderRadius: 10, background: '#fff', boxShadow: 'var(--sh-btn)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <span className="num" style={{ font: '600 2.1rem/1.1 var(--fh)', color: 'var(--ink)' }}>{label}</span>
      {sub && <span style={{ font: '700 0.9rem/1 var(--fb)', letterSpacing: 0.8, color: 'var(--gray-text)' }}>{sub}</span>}
    </motion.button>
  );
}
