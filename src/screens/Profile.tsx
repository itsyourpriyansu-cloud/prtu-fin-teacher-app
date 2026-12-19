import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { CaretRight, Check, CurrencyInr, FileText, GearSix, Lightning, ShieldCheck, UsersThree } from '@phosphor-icons/react';
import { formatMobile } from '../demoConfig';
import { fundBalance, isOfficial, memberStatus, monthLabel, monthOf, openCaseOf } from '../domain';
import { inr } from '../parts';
import { go, useStore } from '../store';
import { Avatar, Crest, IGear, Seg, Toggle, TopBar, spring } from '../ui';
import { govQueue } from './Home';
import type { NotifPrefs, TextScale } from '../types';

const SCALE_LABEL: Record<TextScale, string> = { standard: '1.0× Std', large: '1.125× Lg', 'extra-large': '1.25× XL' };

function ListRow({ icon, title, value, valueColor, onClick }: { icon: ReactNode; title: string; value?: string; valueColor?: string; onClick: () => void }) {
  return (
    <button className="list-row" style={{ padding: '12px 14px', minHeight: 54 }} onClick={onClick}>
      <span className="circle" style={{ width: 36, height: 36, background: 'var(--canvas)' }}>{icon}</span>
      <span className="grow t-title ellipsis" style={{ textAlign: 'left' }}>{title}</span>
      {value && <span className="num" style={{ font: '600 1.2rem/1.1 var(--fb)', color: valueColor ?? 'var(--gray-text)', whiteSpace: 'nowrap' }}>{value}</span>}
      <CaretRight size={13} weight="bold" color="#5f5d5e" />
    </button>
  );
}

export function Profile() {
  const { db, now, me, scale, openModal, openSheet } = useStore();
  if (!me) return null;
  const st = memberStatus(db, me.id, now);
  const mine = db.cases.filter((c) => c.applicantId === me.id);
  const open = openCaseOf(db, me.id);
  const official = isOfficial(me.role);
  const queue = govQueue(db, me.id).length;
  const officials = db.members.filter((m) => isOfficial(m.role)).length;
  const cur = monthOf(now);
  const duesValue = st.unpaid.length ? (st.missed.length ? `${st.unpaid.length} due · ${inr(st.due)}` : `${monthLabel(cur).slice(0, 3)} due · ${inr(st.due)}`) : 'All paid';
  const I = { size: 16, weight: 'bold' as const, color: '#000505' };

  return (
    <div className="screen">
      <header className="row between" style={{ marginBottom: 18, minHeight: 40 }}>
        <h1 className="h-screen">Profile</h1>
        <button className="icon-btn" aria-label="App settings" onClick={() => go('/me/settings')}><IGear /></button>
      </header>

      <div className="col" style={{ alignItems: 'center', textAlign: 'center' }}>
        <Avatar m={me} size={72} db={db} now={now} dot />
        <div style={{ font: '700 2rem/1.25 var(--fh)', color: 'var(--ink)', marginTop: 10 }}>{me.name}</div>
        <div className="sub" style={{ marginTop: 4 }}>{me.id} · {me.school}, {me.district}{me.role !== 'Member' ? ` · ${me.role}` : ''}</div>
        <span className={`chip sm ${st.active ? 'green' : 'orange'}`} style={{ marginTop: 10 }}>
          {st.active ? (
            <>
              <Check size={12} weight="bold" color="#007a4b" /> Active · {st.streak} mo
            </>
          ) : (
            <>
              <i style={{ width: 6, height: 6, borderRadius: 999, background: 'var(--orange)' }} />
              {st.streak} / {db.settings.activeMonthsRequired} mo · Inactive
            </>
          )}
        </span>
      </div>

      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={() => openModal({ kind: 'qr' })}
        className="row gap12"
        style={{
          position: 'relative',
          overflow: 'hidden',
          width: '100%',
          minHeight: 66,
          borderRadius: 20,
          background: 'var(--ink)',
          padding: '12px 16px 12px 14px',
          marginTop: 18,
          textAlign: 'left',
          boxShadow: 'var(--sh-card)',
        }}
      >
        <span aria-hidden style={{ position: 'absolute', right: -30, top: -40, width: 160, height: 140, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,120,0,0.45), rgba(0,5,5,0))' }} />
        <Crest size={38} style={{ position: 'relative' }} />
        <span className="grow col" style={{ gap: 3, position: 'relative' }}>
          <span style={{ font: '700 1.45rem/1.2 var(--fh)', color: '#fff' }}>PRTU Membership Card</span>
          <span style={{ font: '400 1.2rem/1.25 var(--fb)', color: '#c4c6cc' }}>Tap to view scannable QR pass</span>
        </span>
        <CaretRight size={14} weight="bold" color="#ff7800" style={{ position: 'relative' }} />
      </motion.button>

      <div className="card" style={{ marginTop: 14, padding: '3px 0' }}>
        <ListRow
          icon={<CurrencyInr {...I} />}
          title="Payment History & Dues"
          value={duesValue}
          valueColor={st.unpaid.length ? 'var(--orange-text)' : 'var(--emerald-text)'}
          onClick={() => (st.unpaid.length ? openSheet({ kind: 'dues', memberId: me.id }) : go(`/members/${me.id}`))}
        />
        <ListRow
          icon={<FileText {...I} />}
          title="My Raised Cases"
          value={open ? `#${open.caseNumber} open` : `${mine.length} raised · 0 open`}
          valueColor={open ? 'var(--orange-text)' : undefined}
          onClick={() => go(open ? `/cases/${open.id}` : `/members/${me.id}`)}
        />
        <ListRow icon={<UsersThree {...I} />} title="Members Directory" value={`${db.members.length} teachers`} onClick={() => go('/members')} />
        {official && (
          <ListRow
            icon={<Lightning {...I} />}
            title="Management Queue"
            value={`${queue} pending`}
            valueColor={queue ? 'var(--orange-text)' : undefined}
            onClick={() => go('/management')}
          />
        )}
        {me.role === 'Admin' && (
          <>
            <ListRow icon={<ShieldCheck {...I} />} title="Roles & Officials (Admin)" value={`${officials} officials`} onClick={() => go('/management?tab=roles')} />
            <ListRow icon={<GearSix {...I} />} title="Fund Settings (Admin)" value={`${inr(db.settings.monthlyFee)}/mo`} onClick={() => go('/management/settings')} />
          </>
        )}
        <ListRow icon={<span style={{ font: '700 1.3rem/1 var(--fh)', color: 'var(--ink)' }}>Aa</span>} title="App Settings & Preferences" value={SCALE_LABEL[scale]} onClick={() => go('/me/settings')} />
      </div>
    </div>
  );
}

export function Settings() {
  const { db, now, me, scale, setScale, prefs, setPrefs, signOut, resetDemo, openModal } = useStore();
  if (!me) return null;
  const st = memberStatus(db, me.id, now);
  const set = (k: keyof NotifPrefs) => (v: boolean) => setPrefs({ ...prefs, [k]: v });
  const rows: { k: keyof NotifPrefs; title: string; sub: string }[] = [
    { k: 'polls', title: 'Voting Polls', sub: 'New open polls & 24h closing reminders' },
    { k: 'dues', title: 'Monthly Dues', sub: 'Grace period & missed month alerts' },
    { k: 'cases', title: 'Case Updates', sub: 'Stage transitions & handover proofs' },
    { k: 'toasts', title: 'Pop-up Messages', sub: 'Important error messages always appear' },
  ];
  const label = { standard: 'Standard (1.0×)', large: 'Large (1.125×)', 'extra-large': 'Extra Large (1.25×)' }[scale];
  return (
    <div className="screen no-dock">
      <TopBar title="App Settings" fallback="/me" />

      <div className="label" style={{ marginBottom: 9 }}>Text size (accessibility)</div>
      <section className="card" style={{ padding: 16 }}>
        <Seg<TextScale>
          value={scale}
          onChange={setScale}
          options={[
            { id: 'standard', label: 'Standard' },
            { id: 'large', label: 'Large' },
            { id: 'extra-large', label: 'Extra Large' },
          ]}
        />
        <motion.div layout transition={spring} style={{ marginTop: 12, padding: '12px 14px', borderRadius: 14, background: 'var(--canvas)' }}>
          <div style={{ font: '600 1.05rem/1.2 var(--fb)', letterSpacing: '0.05em', color: 'var(--gray-text)', textTransform: 'uppercase' }}>Live preview · {label}</div>
          <div className="num" style={{ font: '600 1.45rem/1.35 var(--fh)', color: 'var(--ink)', marginTop: 6 }}>
            Fund Balance {inr(fundBalance(db))} · {st.active ? 'Active Member' : 'Inactive Member'}
          </div>
        </motion.div>
      </section>

      <div className="label" style={{ margin: '20px 0 9px' }}>Notification preferences</div>
      <section className="card" style={{ padding: '2px 0' }}>
        {rows.map((r) => (
          <div key={r.k} className="list-row" style={{ minHeight: 64, padding: '12px 16px' }}>
            <span className="grow col" style={{ gap: 3 }}>
              <span className="t-title14">{r.title}</span>
              <span className="sub">{r.sub}</span>
            </span>
            <Toggle on={prefs[r.k]} onChange={set(r.k)} label={r.title} orange={r.k === 'toasts'} />
          </div>
        ))}
      </section>

      <div className="label" style={{ margin: '20px 0 9px' }}>Account &amp; demo data</div>
      <section className="card" style={{ padding: 16 }}>
        <div className="t-title14">Signed in as {me.name}</div>
        <div className="sub num" style={{ marginTop: 4 }}>{formatMobile(me.mobile)} · Light Mode Only</div>
        <button className="btn pearl" style={{ width: '100%', minHeight: 46, marginTop: 14 }} onClick={signOut}>Sign Out</button>
        <button
          className="btn"
          style={{ width: '100%', minHeight: 44, marginTop: 6, color: 'var(--red-text)', fontSize: '1.35rem' }}
          onClick={() =>
            openModal({
              kind: 'confirm',
              title: 'Reset Demo Data?',
              body: 'This restores all 60 teachers, 12 cases, and ₹11,74,700 corpus back to the initial demo state.',
              confirm: 'Reset Data',
              onConfirm: resetDemo,
            })
          }
        >
          Reset Demo Data
        </button>
      </section>
    </div>
  );
}
