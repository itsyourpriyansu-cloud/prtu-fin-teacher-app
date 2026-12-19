import { motion } from 'motion/react';
import { ArrowRight, CaretRight, Check, CurrencyInr, Lightning, PencilSimple, Plus, UsersThree } from '@phosphor-icons/react';
import { canRecordDues, currentPoll, fundBalance, isActive, isOfficial, memberStatus, monthFlows, monthLabel, monthOf, openCaseOf, relTime, tasksFor, timeLeft, unreadCountFor } from '../domain';
import { LedgerRow, inr, runTask, spotlight } from '../parts';
import { go, useStore } from '../store';
import { Avatar, BottomSheet, IBell, IEye, Rupee, spring } from '../ui';
import type { DB, WelfareCase } from '../types';

export const GOV_STAGES = ['awaiting_approval', 'review', 'sanction', 'disbursement', 'handover'] as const;
export const govQueue = (db: DB, me: string) => db.cases.filter((c) => (GOV_STAGES as readonly string[]).includes(c.status) && c.applicantId !== me);

/** First open poll this member can still vote on. */
export const votable = (db: DB, me: string, now: number): WelfareCase | undefined =>
  db.cases.find((c) => c.status === 'voting' && c.applicantId !== me && !(me in (currentPoll(c)?.votes ?? {})) && isActive(db, me, now)) ?? db.cases.find((c) => c.status === 'voting');

export function Home() {
  const { db, now, me, hideBalance, setHideBalance, openSheet, prefs, readIds } = useStore();
  if (!me) return null;
  const tasks = tasksFor(db, me.id, now);
  const top = tasks[0];
  const spot = top ? spotlight(db, top, now) : null;
  const st = memberStatus(db, me.id, now);
  const balance = fundBalance(db);
  const actives = db.members.filter((m) => isActive(db, m.id, now)).length;
  const flows = monthFlows(db, monthOf(now));
  const recent = [...db.ledger].sort((a, b) => b.timestamp - a.timestamp).slice(0, 4);
  const unread = unreadCountFor(db, me.id, now, prefs, readIds) > 0;
  const hour = new Date(now).getHours();
  const greet = hour < 12 ? 'Namaste,' : hour < 17 ? 'Good afternoon,' : 'Good evening,';
  const recorder = canRecordDues(me.role);

  const quick = [
    { label: 'Pay Dues', Icon: CurrencyInr, dot: st.unpaid.length > 0, on: () => openSheet({ kind: 'dues', memberId: me.id }) },
    { label: 'Raise Case', Icon: Plus, on: () => go('/cases/new') },
    { label: 'Vote', Icon: Check, on: () => { const c = votable(db, me.id, now); go(c ? `/cases/${c.id}` : '/cases?f=voting'); } },
    recorder ? { label: 'Record Pay', Icon: PencilSimple, on: () => go('/members') } : { label: 'Members', Icon: UsersThree, on: () => go('/members') },
  ];

  return (
    <div className="screen">
      <header className="row gap10" style={{ marginBottom: 16 }}>
        <button onClick={() => go('/me')} aria-label="Profile" style={{ borderRadius: 999 }}>
          <Avatar m={me} size={44} db={db} now={now} dot />
        </button>
        <div className="grow">
          <div style={{ font: '500 1.25rem/1.25 var(--fb)', color: 'var(--gray-text)' }}>{greet}</div>
          <div style={{ font: '700 1.75rem/1.25 var(--fh)', color: 'var(--ink)' }} className="ellipsis">{me.name}</div>
        </div>
        <button className="icon-btn" aria-label="Notifications" onClick={() => go('/notifications')}>
          <IBell size={18} color="#000505" />
          {unread && <i style={{ position: 'absolute', top: 7, right: 7, width: 9, height: 9, borderRadius: 999, background: 'var(--orange)', border: '1.5px solid #fff', boxSizing: 'content-box' }} />}
        </button>
      </header>

      {spot && top && (
        <motion.button
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          whileTap={{ scale: 0.985 }}
          transition={spring}
          onClick={() => runTask(top, me.id, openSheet, go)}
          style={{
            position: 'relative',
            overflow: 'hidden',
            width: '100%',
            minHeight: 112,
            borderRadius: 24,
            background: 'var(--ink)',
            border: '1px solid rgba(255,120,0,0.42)',
            boxShadow: 'var(--sh-card)',
            textAlign: 'left',
            padding: '16px 18px',
            marginBottom: 14,
            display: 'block',
          }}
        >
          <span
            aria-hidden
            style={{
              position: 'absolute',
              right: -36,
              top: -28,
              width: 220,
              height: 165,
              borderRadius: '50%',
              background: 'radial-gradient(closest-side, rgba(255,120,0,0.68), rgba(0,5,5,0))',
              pointerEvents: 'none',
            }}
          />
          <span className="row gap6" style={{ position: 'relative' }}>
            <motion.i animate={{ opacity: [1, 0.35, 1] }} transition={{ repeat: Infinity, duration: 1.8 }} style={{ width: 8, height: 8, borderRadius: 999, background: 'var(--orange)' }} />
            <span style={{ font: '700 1.1rem/1.2 var(--fb)', letterSpacing: '0.06em', color: '#ffb570', textTransform: 'uppercase' }}>{spot.label}</span>
          </span>
          <span style={{ position: 'relative', display: 'block', font: '700 1.65rem/1.25 var(--fh)', color: '#fff', marginTop: 9, paddingRight: 8 }}>{spot.title}</span>
          <span className="row between gap8" style={{ position: 'relative', marginTop: 8 }}>
            <span className="ellipsis" style={{ font: '400 1.25rem/1.3 var(--fb)', color: '#c4c6cc' }}>{spot.sub}</span>
            <span className="row" style={{ minHeight: 32, padding: '0 12px 0 14px', borderRadius: 999, background: '#fff', gap: 5, font: '700 1.25rem/1 var(--fh)', color: 'var(--ink)', flex: 'none' }}>
              {spot.cta} <ArrowRight size={13} weight="bold" />
            </span>
          </span>
        </motion.button>
      )}

      <section className="card" style={{ borderRadius: 24, padding: '18px 16px 18px 20px', background: 'linear-gradient(135deg, #ffffff 0%, #f8f9fb 100%)' }}>
        <div className="row between">
          <span style={{ font: '600 1.1rem/1.2 var(--fb)', letterSpacing: '0.06em', color: 'var(--gray-text)' }}>SHARED FUND BALANCE</span>
          <button className="icon-btn sm" aria-label={hideBalance ? 'Show balance' : 'Hide balance'} aria-pressed={hideBalance} onClick={() => setHideBalance(!hideBalance)}>
            <IEye off={hideBalance} />
          </button>
        </div>
        <div className="h-hero" style={{ marginTop: 2 }}>
          <Rupee value={balance} hidden={hideBalance} />
        </div>
        <div style={{ font: '500 1.2rem/1.35 var(--fb)', color: 'var(--gray-text)', marginTop: 4 }}>
          {hideBalance ? 'Balance hidden · Tap eye to reveal' : `Updated ${relTime(recent[0]?.timestamp ?? now, now).replace('Just now', 'just now')} · Append-only ledger`}
        </div>
        <div className="row gap8" style={{ marginTop: 18, alignItems: 'flex-end' }}>
          <div className="row gap6 grow" style={{ flexWrap: 'wrap' }}>
            <span className="chip pearl num">{actives} Active</span>
            <span className="chip green num">+{inr(flows.inflow)}</span>
            <span className="chip pearl num">{db.members.length} Members</span>
          </div>
          <motion.button
            whileTap={{ scale: 0.9 }}
            aria-label={recorder ? 'Record a payment' : 'Pay dues'}
            onClick={() => (recorder ? go('/members') : openSheet({ kind: 'dues', memberId: me.id }))}
            className="circle hit-expand"
            style={{ width: 42, height: 42, background: 'var(--ink)' }}
          >
            <Plus size={18} weight="bold" color="#fff" />
          </motion.button>
        </div>
      </section>

      <div className="quick-grid">
        {quick.map(({ label, Icon, dot, on }) => (
          <motion.button key={label} whileTap={{ scale: 0.92 }} onClick={on} className="col" style={{ alignItems: 'center', gap: 8, minWidth: 0 }}>
            <span className="circle" style={{ position: 'relative', width: 52, height: 52, background: '#fff', border: '1px solid var(--card-line)', boxShadow: 'var(--sh-btn)' }}>
              <Icon size={20} weight="bold" color="#000505" />
              {dot && <i style={{ position: 'absolute', top: 3, right: 5, width: 9, height: 9, borderRadius: 999, background: 'var(--orange)', border: '1.5px solid #fff', boxSizing: 'content-box' }} />}
            </span>
            <span className="center" style={{ font: '600 1.2rem/1.2 var(--fb)', color: 'var(--body)', wordBreak: 'keep-all' }}>{label}</span>
          </motion.button>
        ))}
      </div>

      <div className="row between" style={{ marginBottom: 8 }}>
        <h2 className="h-card">Recent Activity</h2>
        <button className="link" onClick={() => go('/ledger')}>
          Open Ledger <CaretRight size={13} weight="bold" />
        </button>
      </div>
      <div className="card" style={{ padding: '4px 0' }}>
        {recent.map((e) => (
          <LedgerRow key={e.id} db={db} e={e} variant="home" onClick={() => openSheet({ kind: 'receipt', ledgerId: e.id })} />
        ))}
      </div>
    </div>
  );
}

export function OrbSheet() {
  const { db, now, me, sheet, openSheet } = useStore();
  if (!me) return null;
  const st = memberStatus(db, me.id, now);
  const open = openCaseOf(db, me.id);
  const v = votable(db, me.id, now);
  const p = v && currentPoll(v);
  const official = isOfficial(me.role);
  const queue = govQueue(db, me.id).length;
  const actives = db.members.filter((m) => isActive(db, m.id, now)).length;
  const close = () => openSheet(null);
  const cap = Math.min(db.settings.maxCaseAmount, fundBalance(db));
  const items = [
    {
      title: 'Pay Monthly Dues',
      sub: st.unpaid.length ? (st.missed.length ? `${st.unpaid.length} months · ${inr(st.due)} due` : `${monthLabel(monthOf(now))} grace month · ${inr(st.due)} due`) : 'All months paid · Thank you',
      bg: 'var(--emerald-soft)',
      icon: <CurrencyInr size={17} weight="bold" color="#007a4b" />,
      on: () => openSheet({ kind: 'dues', memberId: me.id }),
    },
    {
      title: 'Raise a New Case',
      sub: !st.active ? `Locked · ${st.monthsToActive} more months to unlock` : open ? `Case #${open.caseNumber} already open` : `Active ${st.streak} mo · Eligible up to ${inr(cap)}`,
      bg: 'var(--orange-soft)',
      icon: <Plus size={17} weight="bold" color="#ff7800" />,
      on: () => (close(), go('/cases/new')),
    },
    {
      title: 'Vote on Open Polls',
      sub: v && p ? `Case #${v.caseNumber} closes in ${timeLeft(p.closesAt - now)}` : 'No polls open right now',
      bg: 'var(--pearl)',
      icon: <Check size={17} weight="bold" color="#000505" />,
      on: () => (close(), go(v ? `/cases/${v.id}` : '/cases')),
    },
    {
      title: 'Members Directory',
      sub: `${db.members.length} teachers · ${actives} active`,
      bg: 'var(--pearl)',
      icon: <UsersThree size={17} weight="bold" color="#000505" />,
      on: () => (close(), go('/members')),
    },
    ...(official
      ? [
          {
            title: 'Management Queue',
            sub: `${queue} governance item${queue === 1 ? '' : 's'} awaiting action`,
            bg: 'var(--ink)',
            icon: <Lightning size={17} weight="fill" color="#ff7800" />,
            on: () => (close(), go('/management')),
          },
        ]
      : []),
  ];
  return (
    <BottomSheet open={sheet?.kind === 'orb'} onClose={close} title="PRTU Quick Actions" sub="Fast single-tap access · Role aware">
      <div className="col gap8">
        {items.map((it, i) => (
          <motion.button
            key={it.title}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.035 * i, ...spring }}
            whileTap={{ scale: 0.98 }}
            onClick={it.on}
            className="row gap12"
            style={{ minHeight: 56, borderRadius: 16, background: 'var(--canvas)', padding: '10px 14px 10px 10px', textAlign: 'left' }}
          >
            <span className="circle" style={{ width: 38, height: 38, background: it.bg }}>{it.icon}</span>
            <span className="grow col" style={{ gap: 2 }}>
              <span style={{ font: '600 1.4rem/1.25 var(--fh)', color: 'var(--ink)' }}>{it.title}</span>
              <span className="sub ellipsis">{it.sub}</span>
            </span>
            <CaretRight size={14} weight="bold" color="#5f5d5e" />
          </motion.button>
        ))}
      </div>
    </BottomSheet>
  );
}
