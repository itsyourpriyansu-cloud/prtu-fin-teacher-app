import { motion } from 'motion/react';
import { useState } from 'react';
import { CaretDown, Check, Info, LockSimple } from '@phosphor-icons/react';
import { DEFAULT_SETTINGS, SETTINGS_BOUNDS } from '../demoConfig';
import { ROLES, isActive, isManagement, isOfficeBearer, isOfficial, memberById } from '../domain';
import { inr, runTask } from '../parts';
import { go, useStore } from '../store';
import { Avatar, Empty, Filters, ISearch, Seg, TopBar, spring } from '../ui';
import { govQueue } from './Home';
import type { FundSettings, Member, Role, Task, WelfareCase } from '../types';

type QF = 'all' | 'approval' | 'review' | 'sanction' | 'disburse' | 'handover';

const STAGE_CHIP: Record<string, { text: string; cls: string; kind: Task['kind'] }> = {
  awaiting_approval: { text: 'STAGE 1 · APPROVAL', cls: 'orange', kind: 'approve' },
  review: { text: 'STAGE 3 · REVIEW', cls: 'pearl', kind: 'review' },
  sanction: { text: 'STAGE 5 · CO-SANCTION', cls: 'pearl', kind: 'sanction' },
  disbursement: { text: 'STAGE 6 · DISBURSE', cls: 'green', kind: 'disburse' },
  handover: { text: 'STAGE 7 · HANDOVER', cls: 'green', kind: 'handover' },
};

export function Management({ query }: { query: URLSearchParams }) {
  const { db, me } = useStore();
  const isAdmin = me?.role === 'Admin';
  const [tab, setTab] = useState<'queue' | 'roles'>(isAdmin && query.get('tab') === 'roles' ? 'roles' : 'queue');
  if (!me) return null;
  const official = isOfficial(me.role);
  const queue = govQueue(db, me.id);

  if (!official) {
    return (
      <div className="screen">
        <TopBar title="Management Hub" fallback="/me" />
        <div className="card">
          <Empty title="Officials only" body="Governance queues and role controls are restricted to PRTU office bearers, Treasurer, Committee members, and Admin." />
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <TopBar title="Management Hub" fallback="/me" />
      {isAdmin && (
        <Seg
          value={tab}
          onChange={setTab}
          style={{ marginBottom: 16 }}
          options={[
            { id: 'queue', label: `Queue (${queue.length})` },
            { id: 'roles', label: 'Roles & Officials' },
          ]}
        />
      )}
      {tab === 'roles' && isAdmin ? <Roles me={me} /> : <Queue cases={queue} me={me} />}
    </div>
  );
}

function canAct(c: WelfareCase, me: Member) {
  if (c.status === 'awaiting_approval') return isOfficeBearer(me.role);
  if (c.status === 'review') return isManagement(me.role);
  if (c.status === 'sanction') return isOfficeBearer(me.role) && !c.sanction[me.role === 'President' ? 'president' : 'secretary'];
  if (c.status === 'disbursement') return me.role === 'Treasurer';
  if (c.status === 'handover') return me.role === 'Committee';
  return false;
}

function Queue({ cases, me }: { cases: WelfareCase[]; me: Member }) {
  const { db, openSheet } = useStore();
  const [f, setF] = useState<QF>('all');
  const list = cases
    .filter((c) =>
      f === 'approval'
        ? c.status === 'awaiting_approval'
        : f === 'review'
          ? c.status === 'review'
          : f === 'sanction'
            ? c.status === 'sanction'
            : f === 'disburse'
              ? c.status === 'disbursement'
              : f === 'handover'
                ? c.status === 'handover'
                : true,
    )
    .sort((a, b) => Object.keys(STAGE_CHIP).indexOf(a.status) - Object.keys(STAGE_CHIP).indexOf(b.status));
  return (
    <>
      <Filters<QF>
        value={f}
        onChange={setF}
        label="Queue filter"
        options={[
          { id: 'all', label: 'All' },
          { id: 'approval', label: 'Approval' },
          { id: 'review', label: 'Review' },
          { id: 'sanction', label: 'Sanction' },
          { id: 'disburse', label: 'Disburse' },
          { id: 'handover', label: 'Handover' },
        ]}
      />
      <div className="col gap10" style={{ marginTop: 14 }}>
        {list.map((c, i) => {
          const chip = STAGE_CHIP[c.status];
          const m = memberById(db, c.applicantId)!;
          const act = canAct(c, me);
          const signed = Number(!!c.sanction.president) + Number(!!c.sanction.secretary);
          const label = { approve: 'Approve', review: 'Review', sanction: `Sign (${signed}/2)`, disburse: 'Disburse', handover: 'Handover', vote: 'Vote', dues: 'Pay', evidence: 'Add' }[chip.kind];
          return (
            <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: i * 0.035 }} className="card" style={{ borderRadius: 20, padding: '14px 16px' }}>
              <div className="row between gap8">
                <span className={`chip sm ${chip.cls}`} style={{ letterSpacing: '0.04em' }}>{chip.text}</span>
                <button className="num hit-expand" style={{ font: '600 1.25rem/1 var(--fb)', color: 'var(--gray-text)', padding: '4px 2px' }} onClick={() => go(`/cases/${c.id}`)}>#{c.caseNumber}</button>
              </div>
              <div className="row gap10" style={{ marginTop: 12 }}>
                <Avatar m={m} size={40} />
                <button className="grow col" style={{ gap: 3, textAlign: 'left', minWidth: 0 }} onClick={() => go(`/cases/${c.id}`)}>
                  <span className="ellipsis" style={{ font: '700 1.45rem/1.2 var(--fh)', color: 'var(--ink)' }}>{m.name}</span>
                  <span className="amt" style={{ fontSize: '1.35rem' }}>{inr(c.amount)}</span>
                </button>
                {act ? (
                  <button
                    className="pill-btn"
                    style={{ minWidth: 88, padding: '8px 14px', fontSize: '1.3rem' }}
                    onClick={() => runTask({ id: c.id, kind: chip.kind, caseId: c.id, title: '', subtitle: '', cta: '', at: 0 }, me.id, openSheet, go)}
                  >
                    {label}
                  </button>
                ) : (
                  <button className="pill-btn pearl" style={{ minWidth: 74, padding: '8px 14px', fontSize: '1.3rem' }} onClick={() => go(`/cases/${c.id}`)}>View</button>
                )}
              </div>
            </motion.div>
          );
        })}
        {!list.length && (
          <div className="card"><Empty title="Queue is clear" body="No cases are waiting at this governance stage." /></div>
        )}
      </div>
      <p className="sub center" style={{ marginTop: 16 }}>Your own raised cases are automatically hidden from this queue.</p>
    </>
  );
}

function RolePill({ m, me }: { m: Member; me: Member }) {
  const { dispatch, toast, openModal } = useStore();
  const admin = me.role === 'Admin';
  if (m.id === me.id || !admin)
    return (
      <span className="chip pearl" style={{ gap: 5 }}>
        {m.id === me.id && <LockSimple size={12} weight="bold" />} {m.role}
      </span>
    );
  return (
    <label className="row gap6" style={{ position: 'relative', minHeight: 36, borderRadius: 999, border: '1px solid var(--input-line)', background: '#fff', padding: '0 12px', justifyContent: 'space-between', font: '600 1.25rem/1 var(--fh)', color: 'var(--ink)', flex: 'none' }}>
      {m.role}
      <CaretDown size={11} weight="bold" />
      <select
        aria-label={`Role for ${m.name}`}
        value={m.role}
        onChange={(e) => {
          const role = e.target.value as Role;
          openModal({
            kind: 'confirm',
            title: `Make ${m.name.split(' ')[0]} ${role}?`,
            body: `${m.name} will move from ${m.role} to ${role}. Permissions change immediately.`,
            confirm: 'Change Role',
            onConfirm: () => {
              if (dispatch({ type: 'setRole', memberId: m.id, role })) toast(`${m.name} is now ${role}`);
            },
          });
        }}
        style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
      >
        {ROLES.map((r) => <option key={r}>{r}</option>)}
      </select>
    </label>
  );
}

function Roles({ me }: { me: Member }) {
  const { db, now } = useStore();
  const [q, setQ] = useState('');
  const officials = db.members.filter((m) => isOfficial(m.role)).sort((a, b) => (a.id === me.id ? -1 : b.id === me.id ? 1 : ROLES.indexOf(a.role) - ROLES.indexOf(b.role)));
  const active = db.members.filter((m) => m.role === 'Member' && isActive(db, m.id, now));
  const results = q.trim() ? active.filter((m) => `${m.name} ${m.district} ${m.school}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6) : [];
  const stats = [
    { v: db.members.filter((m) => isOfficeBearer(m.role)).length, k: 'Office Bearers' },
    { v: db.members.filter((m) => m.role === 'Treasurer').length, k: 'Treasurer' },
    { v: db.members.filter((m) => m.role === 'Committee').length, k: 'Committee' },
  ];
  return (
    <>
      <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', borderRadius: 20, padding: '14px 0', boxShadow: 'var(--sh-btn)' }}>
        {stats.map((s, i) => (
          <div key={s.k} className="col center" style={{ gap: 4, padding: '0 8px', borderLeft: i ? '1px solid var(--row-line)' : 0 }}>
            <div className="num" style={{ font: '700 2rem/1.1 var(--fh)', color: 'var(--ink)' }}>{s.v}</div>
            <div style={{ font: '500 1.15rem/1.3 var(--fb)', color: 'var(--gray-text)', textWrap: 'balance' }}>{s.k}</div>
          </div>
        ))}
      </div>
      <div className="label" style={{ margin: '18px 0 9px' }}>Officials</div>
      <div className="card" style={{ padding: '3px 0' }}>
        {officials.map((m) => (
          <div key={m.id} className="list-row" style={{ padding: '14px 14px' }}>
            <Avatar m={m} size={40} />
            <span className="grow col" style={{ gap: 3, minWidth: 0 }}>
              <span className="t-title14 ellipsis">{m.name}{m.id === me.id ? ' (You)' : ''}</span>
              <span className="sub ellipsis">{m.id === me.id && me.role === 'Admin' ? 'Cannot change own role' : `${m.district} · ${m.id}`}</span>
            </span>
            <RolePill m={m} me={me} />
          </div>
        ))}
      </div>
      <div className="label" style={{ margin: '18px 0 9px' }}>Promote an active member</div>
      <label className="search">
        <ISearch size={15} />
        <input placeholder={`Search ${active.length} active teachers...`} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search active teachers" />
      </label>
      {results.length > 0 && (
        <div className="card" style={{ padding: '3px 0', marginTop: 10 }}>
          {results.map((m) => (
            <div key={m.id} className="list-row" style={{ padding: '12px 14px' }}>
              <Avatar m={m} size={36} />
              <span className="grow col" style={{ gap: 3, minWidth: 0 }}>
                <span className="t-title ellipsis">{m.name}</span>
                <span className="sub ellipsis">{m.district} · {m.id}</span>
              </span>
              <RolePill m={m} me={me} />
            </div>
          ))}
        </div>
      )}
      {q.trim() && !results.length && <p className="sub center" style={{ marginTop: 12 }}>No active member matches “{q}”.</p>}
    </>
  );
}

/* ── S23 · Fund settings ── */
const FIELDS: { k: keyof FundSettings; label: string; hint: string; unit: () => string; prefix?: boolean }[] = [
  { k: 'monthlyFee', label: 'Monthly Subscription (₹)', hint: '₹10 – ₹10,000', unit: () => '', prefix: true },
  { k: 'activeMonthsRequired', label: 'Active Streak Required', hint: '1 – 36 months', unit: () => 'months' },
  { k: 'minCaseAmount', label: 'Minimum Case Amount (₹)', hint: '₹100 – ₹10,00,000', unit: () => '', prefix: true },
  { k: 'maxCaseAmount', label: 'Maximum Case Amount (₹)', hint: 'min – ₹50,00,000', unit: () => '', prefix: true },
  { k: 'pollDays', label: 'Voting Poll Duration', hint: '1 – 30 days', unit: () => 'days' },
];
const short = (n: number) =>
  n >= 100000 ? `₹${(n / 100000).toFixed(2).replace(/\.?0+$/, '')}L` : n >= 1000 ? `₹${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : `₹${n}`;

export function FundSettingsScreen() {
  const { db, me, dispatch, toast } = useStore();
  const [v, setV] = useState<Record<keyof FundSettings, string>>(() => Object.fromEntries(Object.entries(db.settings).map(([k, n]) => [k, String(n)])) as Record<keyof FundSettings, string>);
  if (!me) return null;
  const admin = me.role === 'Admin';
  const num = (k: keyof FundSettings) => Number(v[k]);
  const err = (k: keyof FundSettings): string | null => {
    const n = num(k);
    const f = FIELDS.find((x) => x.k === k)!;
    const [lo, hi] = k === 'maxCaseAmount' ? [num('minCaseAmount'), SETTINGS_BOUNDS.maxCaseAmount[1]] : SETTINGS_BOUNDS[k];
    if (!v[k] || !Number.isInteger(n)) return 'Enter a whole number.';
    if (n < lo || n > hi) {
      const fmt = (x: number) => (f.prefix ? `₹${x.toLocaleString('en-IN')}` : x.toLocaleString('en-IN'));
      return `Must be between ${fmt(lo)} and ${fmt(hi)}.`;
    }
    return null;
  };
  const valid = FIELDS.every((f) => !err(f.k));
  const next = Object.fromEntries(FIELDS.map((f) => [f.k, num(f.k)])) as unknown as FundSettings;
  const changed = FIELDS.some((f) => next[f.k] !== db.settings[f.k]);

  return (
    <>
      <div className="screen no-dock has-cta" style={admin ? { paddingBottom: 'calc(154px + env(safe-area-inset-bottom))' } : undefined}>
        <TopBar title="Fund Settings" fallback="/me" right={<span className="chip dark" style={{ gap: 5 }}><LockSimple size={12} weight="bold" /> Admin</span>} />
        {!admin ? (
          <div className="card"><Empty title="Admin only" body="Only the Admin can change the fund's rules. Current policy is shown on your profile." /></div>
        ) : (
          <>
            <div className="row gap8" style={{ padding: '12px 14px', borderRadius: 14, background: 'var(--orange-soft)', font: '500 1.25rem/1.4 var(--fb)', color: 'var(--orange-dark)', marginBottom: 12 }}>
              <Info size={16} weight="bold" color="#ff7800" style={{ flex: 'none' }} />
              Changes apply immediately to new payments, cases &amp; polls.
            </div>
            <section className="card" style={{ padding: '16px 18px 2px' }}>
              {FIELDS.map((f) => {
                const e = err(f.k);
                return (
                  <label key={f.k} style={{ display: 'block', marginBottom: 16 }}>
                    <span className="row between gap8" style={{ marginBottom: 8, flexWrap: 'wrap' }}>
                      <span className="t-title">{f.label}</span>
                      <span className="num" style={{ font: '500 1.15rem/1 var(--fb)', color: 'var(--gray-text)' }}>{f.hint}</span>
                    </span>
                    <span className="row" style={{ minHeight: 46, borderRadius: 12, background: 'var(--canvas)', border: `1px solid ${e ? 'var(--red)' : 'var(--input-line)'}`, padding: '0 14px', gap: 6 }}>
                      {f.prefix && <span style={{ font: '700 1.55rem/1 var(--fh)', color: 'var(--ink)' }}>₹</span>}
                      <input
                        inputMode="numeric"
                        className="num"
                        value={f.prefix && v[f.k] ? Number(v[f.k]).toLocaleString('en-IN') : v[f.k]}
                        onChange={(ev) => setV({ ...v, [f.k]: ev.target.value.replace(/\D/g, '').slice(0, 8) })}
                        style={{ flex: 1, minWidth: 0, border: 0, outline: 0, background: 'none', font: '700 1.55rem/1.2 var(--fh)', color: 'var(--ink)' }}
                      />
                      {!f.prefix && <span style={{ font: '600 1.3rem/1 var(--fb)', color: 'var(--gray-text)' }}>{f.unit()}</span>}
                      {!e && <Check size={15} weight="bold" color="#007a4b" style={{ flex: 'none' }} />}
                    </span>
                    {e && <span className="err" style={{ display: 'block' }}>{e}</span>}
                  </label>
                );
              })}
            </section>
            <section className="card" style={{ padding: 16, marginTop: 12 }}>
              <div className="label">Active policy summary</div>
              <div className="num" style={{ font: '600 1.4rem/1.4 var(--fh)', color: 'var(--ink)', marginTop: 6 }}>
                {valid ? `${inr(next.monthlyFee)}/mo · ${next.activeMonthsRequired} mo active · ${short(next.minCaseAmount)}–${short(next.maxCaseAmount)} cases · ${next.pollDays}d polls` : 'Fix the highlighted values'}
              </div>
            </section>
          </>
        )}
      </div>
      {admin && (
        <div className="cta-bar" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 8px)' }}>
          <motion.button
            className="cta"
            disabled={!valid || !changed}
            onClick={() => {
              if (dispatch({ type: 'updateSettings', settings: next })) toast('Fund settings saved');
            }}
          >
            Save Fund Settings
          </motion.button>
          <button className="btn" style={{ width: '100%', minHeight: 42, color: 'var(--gray-text)', fontSize: '1.3rem' }} onClick={() => setV(Object.fromEntries(Object.entries(DEFAULT_SETTINGS).map(([k, n]) => [k, String(n)])) as Record<keyof FundSettings, string>)}>
            Restore default settings
          </button>
        </div>
      )}
    </>
  );
}
