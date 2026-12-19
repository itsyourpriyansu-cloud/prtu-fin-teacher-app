import { motion } from 'motion/react';
import { useState } from 'react';
import { CaretDown, CaretLeft, CaretRight, Check, CurrencyInr, LockSimple, Plus } from '@phosphor-icons/react';
import { formatMobile } from '../demoConfig';
import { ROLES, canRecordDues, canSeePhones, isOfficial, memberById, memberStatus, monthOf, paidMonths } from '../domain';
import { CaseRow, inr } from '../parts';
import { go, useStore } from '../store';
import { Avatar, Empty, Filters, IPhone, ISearch, TopBar, spring } from '../ui';
import type { Role } from '../types';

type F = 'all' | 'active' | 'inactive' | 'officials';

export function Members({ query }: { query: URLSearchParams }) {
  const { db, now, me, openSheet } = useStore();
  const [f, setF] = useState<F>((query.get('f') as F) || 'all');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(40);
  if (!me) return null;
  const status = new Map(db.members.map((m) => [m.id, memberStatus(db, m.id, now)]));
  const active = db.members.filter((m) => status.get(m.id)!.active).length;
  const phones = canSeePhones(me.role);
  const recorder = canRecordDues(me.role);
  const list = db.members
    .filter((m) => (f === 'active' ? status.get(m.id)!.active : f === 'inactive' ? !status.get(m.id)!.active : f === 'officials' ? isOfficial(m.role) : true))
    .filter((m) => {
      const s = q.trim().toLowerCase();
      if (!s) return true;
      const digits = s.replace(/\D/g, '');
      const text = `${m.name} ${m.school} ${m.district} ${m.role} ${m.id}`.toLowerCase();
      return text.includes(s) || (phones && digits.length >= 3 && m.mobile.includes(digits));
    })
    .sort((a, b) => Number(isOfficial(b.role)) - Number(isOfficial(a.role)) || a.id.localeCompare(b.id));

  return (
    <div className="screen">
      <TopBar
        title="Members"
        right={
          me.role === 'Admin' ? (
            <button className="pill-btn" onClick={() => openSheet({ kind: 'addMember' })}>
              <Plus size={12} weight="bold" /> Add
            </button>
          ) : undefined
        }
      />
      <div className="center sub num" style={{ margin: '-10px 0 14px' }}>
        {db.members.length} teachers · {active} active · {db.members.length - active} inactive
      </div>
      <label className="search" style={{ marginBottom: 12 }}>
        <ISearch size={15} />
        <input
          placeholder={phones ? 'Search name, phone, school, district...' : 'Search name, school, district, role...'}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search members"
        />
      </label>
      <Filters<F>
        value={f}
        onChange={(v) => (setF(v), setLimit(40))}
        label="Member filter"
        options={[
          { id: 'all', label: `All (${db.members.length})` },
          { id: 'active', label: 'Active' },
          { id: 'inactive', label: 'Inactive' },
          { id: 'officials', label: 'Officials' },
        ]}
      />
      <div className="card" style={{ marginTop: 14, padding: '3px 0' }}>
        {list.length ? (
          list.slice(0, limit).map((m) => {
            const st = status.get(m.id)!;
            return (
              <div key={m.id} className="list-row" style={{ padding: '13px 14px', gap: 10 }}>
                <button className="row gap12 grow" style={{ textAlign: 'left', minWidth: 0 }} onClick={() => go(`/members/${m.id}`)}>
                  <Avatar m={m} size={42} db={db} now={now} dot />
                  <span className="grow col" style={{ gap: 4, minWidth: 0 }}>
                    <span className="t-title14 ellipsis">{m.name}{m.id === me.id ? ' (You)' : ''}</span>
                    <span className="sub ellipsis">
                      {m.role} · {m.district} · <span className="num" style={{ color: st.active ? 'var(--gray-text)' : 'var(--orange-text)' }}>{st.streak} mo</span>
                    </span>
                  </span>
                </button>
                {phones && (
                  <a className="circle hit-expand" href={`tel:+91${m.mobile}`} aria-label={`Call ${m.name}`} style={{ width: 36, height: 36, background: 'var(--pearl)' }}>
                    <IPhone />
                  </a>
                )}
                {recorder && (
                  <button
                    className="circle hit-expand"
                    aria-label={`Record dues for ${m.name}`}
                    onClick={() => openSheet({ kind: 'dues', memberId: m.id })}
                    style={{ width: 36, height: 36, background: st.unpaid.length ? 'var(--orange-soft)' : 'var(--pearl)' }}
                  >
                    <CurrencyInr size={17} weight="bold" color={st.unpaid.length ? '#bf5200' : '#000505'} />
                  </button>
                )}
              </div>
            );
          })
        ) : (
          <Empty title="No members found" body="Try another name, school or district." action={<button className="btn pearl" style={{ minHeight: 42 }} onClick={() => (setQ(''), setF('all'))}>Clear Filters</button>} />
        )}
        {list.length > limit && (
          <button className="btn pearl" style={{ margin: '8px 14px 12px', width: 'calc(100% - 28px)', minHeight: 42, fontSize: '1.3rem' }} onClick={() => setLimit((l) => l + 40)}>
            Show {Math.min(40, list.length - limit)} more
          </button>
        )}
      </div>
    </div>
  );
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function MemberDetail({ id }: { id: string }) {
  const { db, now, me, dispatch, openSheet, openModal, toast } = useStore();
  const m = memberById(db, id);
  const cur = monthOf(now);
  const [year, setYear] = useState(Number(cur.slice(0, 4)));
  if (!me) return null;
  if (!m)
    return (
      <div className="screen no-dock">
        <TopBar title="Member Profile" fallback="/members" />
        <Empty title="Member not found" body="This member may have been removed with a demo reset." />
      </div>
    );
  const st = memberStatus(db, m.id, now);
  const paid = paidMonths(db, m.id);
  const phones = canSeePhones(me.role);
  const self = m.id === me.id;
  const canPay = self || canRecordDues(me.role);
  const admin = me.role === 'Admin';
  const cases = db.cases.filter((c) => c.applicantId === m.id).sort((a, b) => b.caseNumber - a.caseNumber);
  const firstYear = Number(m.joiningMonth.slice(0, 4));
  const curYear = Number(cur.slice(0, 4));

  const receiptForMonth = (mo: string) =>
    db.ledger.find((e) => e.type === 'subscription' && e.memberId === m.id && e.monthPaid === mo);

  return (
    <div className="screen no-dock">
      <TopBar
        title="Member Profile"
        fallback="/members"
        right={phones && !self ? <a className="icon-btn" href={`tel:+91${m.mobile}`} aria-label="Call member"><IPhone size={18} /></a> : undefined}
      />
      <div className="col" style={{ alignItems: 'center', textAlign: 'center' }}>
        <Avatar m={m} size={72} db={db} now={now} dot />
        <div style={{ font: '700 2rem/1.25 var(--fh)', color: 'var(--ink)', marginTop: 10 }}>{m.name}</div>
        <div className="sub" style={{ marginTop: 4 }}>{m.school} · {m.district} · {m.id} · Since {m.joiningMonth}</div>
        {phones && <div className="sub num" style={{ marginTop: 3 }}>{formatMobile(m.mobile)} · {m.role}</div>}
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

      <section className="card row" style={{ minHeight: 68, padding: '12px 0', marginTop: 16, borderRadius: 20 }}>
        {[
          { k: 'Paid', v: inr(st.totalPaid), c: 'var(--ink)' },
          { k: 'Streak', v: `${st.streak} mo`, c: 'var(--orange-text)' },
          { k: 'Unpaid Due', v: inr(st.due), c: st.due ? 'var(--red-text)' : 'var(--emerald-text)' },
        ].map((s, i) => (
          <div key={s.k} className="grow col center" style={{ gap: 4, padding: '0 6px', borderLeft: i ? '1px solid var(--divider)' : 0 }}>
            <span className="num" style={{ font: '700 1.6rem/1.15 var(--fh)', color: s.c }}>{s.v}</span>
            <span style={{ font: '500 1.15rem/1.1 var(--fb)', color: 'var(--gray-text)' }}>{s.k}</span>
          </div>
        ))}
      </section>

      {(phones && !self) || canPay ? (
        <div className="row gap10" style={{ marginTop: 12 }}>
          {phones && !self && (
            <a className="btn pearl" href={`tel:+91${m.mobile}`} style={{ flex: 1, minHeight: 44, fontSize: '1.35rem' }}>
              <IPhone size={15} /> Call Member
            </a>
          )}
          {canPay && (
            <button className="btn dark" style={{ flex: 1, minHeight: 44, fontSize: '1.35rem' }} onClick={() => openSheet({ kind: 'dues', memberId: m.id })}>
              {self ? 'Pay Dues' : 'Record Dues'}
            </button>
          )}
        </div>
      ) : null}

      {admin && (
        <section className="card row between gap12" style={{ padding: '12px 16px', marginTop: 12, borderRadius: 18 }}>
          <div className="col" style={{ gap: 2, minWidth: 0 }}>
            <span className="t-title14">Role Assignment</span>
            <span className="sub">{self ? 'Cannot change own role' : 'Admin permission control'}</span>
          </div>
          {self ? (
            <span className="chip pearl" style={{ gap: 5 }}>
              <LockSimple size={12} weight="bold" /> {m.role}
            </span>
          ) : (
            <label className="row gap6" style={{ position: 'relative', minHeight: 36, borderRadius: 999, border: '1px solid var(--input-line)', background: '#fff', padding: '0 14px', font: '600 1.25rem/1 var(--fh)', color: 'var(--ink)', flex: 'none' }}>
              {m.role}
              <CaretDown size={12} weight="bold" />
              <select
                aria-label={`Change role for ${m.name}`}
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
          )}
        </section>
      )}

      <section className="card" style={{ padding: 18, marginTop: 14 }}>
        <div className="row between gap8">
          <h2 className="h-card">Payment Calendar</h2>
          <div className="row" style={{ minHeight: 36, borderRadius: 999, background: 'var(--pearl)', padding: '0 4px' }}>
            <button
              className="hit-expand"
              aria-label="Previous year"
              disabled={year <= firstYear}
              onClick={() => setYear(year - 1)}
              style={{ width: 32, height: 32, display: 'grid', placeItems: 'center', opacity: year <= firstYear ? 0.3 : 1 }}
            >
              <CaretLeft size={13} weight="bold" />
            </button>
            <span className="num" style={{ font: '600 1.3rem/1 var(--fb)', color: 'var(--ink)', padding: '0 4px' }}>{year}</span>
            <button
              className="hit-expand"
              aria-label="Next year"
              disabled={year >= curYear}
              onClick={() => setYear(year + 1)}
              style={{ width: 32, height: 32, display: 'grid', placeItems: 'center', opacity: year >= curYear ? 0.3 : 1 }}
            >
              <CaretRight size={13} weight="bold" />
            </button>
          </div>
        </div>
        <motion.div key={year} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={spring} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8, marginTop: 16 }}>
          {MONTHS.map((label, i) => {
            const mo = `${year}-${String(i + 1).padStart(2, '0')}`;
            const kind = mo < m.joiningMonth ? 'pre' : mo > cur ? 'future' : paid.has(mo) ? 'paid' : mo === cur ? 'due' : 'gap';
            const receipt = kind === 'paid' ? receiptForMonth(mo) : undefined;
            const clickable = (kind === 'paid' && !!receipt) || (canPay && (kind === 'gap' || kind === 'due'));
            const look = {
              pre: { bg: 'var(--canvas)', border: '1px solid transparent', color: '#8f939c', head: '#8f939c', tag: '—' },
              future: { bg: 'var(--canvas)', border: '1px solid transparent', color: '#8f939c', head: '#8f939c', tag: '—' },
              paid: { bg: 'var(--emerald-soft)', border: '1px solid transparent', color: 'var(--emerald-text)', head: 'var(--ink)', tag: 'Paid' },
              gap: { bg: 'var(--red-soft)', border: '1.5px dashed rgba(250,29,46,0.55)', color: 'var(--red-text)', head: 'var(--ink)', tag: 'Missed' },
              due: { bg: 'var(--orange-soft)', border: '1.5px solid var(--orange)', color: 'var(--orange-dark)', head: 'var(--ink)', tag: 'Due' },
            }[kind];
            return (
              <button
                key={mo}
                disabled={!clickable}
                onClick={() => {
                  if (kind === 'paid' && receipt) openSheet({ kind: 'receipt', ledgerId: receipt.id });
                  else if (canPay && (kind === 'gap' || kind === 'due')) openSheet({ kind: 'dues', memberId: m.id, upToMonth: mo });
                }}
                style={{
                  minHeight: 58,
                  padding: '8px 2px',
                  borderRadius: 13,
                  background: look.bg,
                  border: look.border,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  cursor: clickable ? 'pointer' : 'default',
                }}
                aria-label={`${label} ${year}: ${look.tag}`}
              >
                <span style={{ font: '600 1.25rem/1 var(--fb)', color: look.head }}>{label}</span>
                <span className="row" style={{ gap: 3, font: '700 1.05rem/1 var(--fb)', color: look.color }}>
                  {kind === 'paid' && <Check size={10} weight="bold" color="#007a4b" />}
                  {kind === 'gap' && <i style={{ width: 5, height: 5, borderRadius: 999, background: 'var(--red)' }} />}
                  {kind === 'due' && <i style={{ width: 5, height: 5, borderRadius: 999, background: 'var(--orange)' }} />}
                  {look.tag}
                </span>
              </button>
            );
          })}
        </motion.div>
        <div className="row" style={{ gap: 14, marginTop: 14, flexWrap: 'wrap' }}>
          {[
            ['var(--emerald)', 'Paid (tap for receipt)'],
            ['var(--orange)', 'Grace Due'],
            ['var(--red)', 'Missed Gap'],
            ['#d4d6dc', 'Pre-join'],
          ].map(([c, l]) => (
            <span key={l} className="row gap6" style={{ font: '500 1.15rem/1.2 var(--fb)', color: 'var(--gray-text)' }}>
              <i style={{ width: 7, height: 7, borderRadius: 999, background: c }} />
              {l}
            </span>
          ))}
        </div>
      </section>

      <section className="card" style={{ marginTop: 14, padding: cases.length ? '14px 0 3px' : 18 }}>
        <h2 className="h-card" style={{ padding: cases.length ? '0 16px 4px' : 0 }}>Member&apos;s Cases</h2>
        {cases.length ? (
          cases.map((c) => <CaseRow key={c.id} db={db} c={c} now={now} onClick={() => go(`/cases/${c.id}`)} />)
        ) : (
          <p className="sub" style={{ fontSize: '1.3rem', lineHeight: 1.45, margin: '6px 0 0' }}>
            No cases raised yet{st.active ? '.' : ` · Eligible after ${db.settings.activeMonthsRequired} continuous paid months.`}
          </p>
        )}
      </section>
    </div>
  );
}
