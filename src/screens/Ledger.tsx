import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { CaretDown, Plus, X } from '@phosphor-icons/react';
import { addMonths, canRecordDues, caseById, fundBalance, ledgerCsv, memberById, monthFlows, monthOf, monthShort } from '../domain';
import { LedgerRow, modeShort, signed } from '../parts';
import { downloadText, go, useStore } from '../store';
import { Empty, Filters, IDownload, ISearch, Rupee, spring } from '../ui';
import type { Month } from '../types';

type F = 'all' | 'in' | 'out';
type Period = 'month' | '3m' | 'year' | 'all';
const MODES = ['All modes', 'UPI', 'IMPS', 'Bank', 'Cash', 'Cheque'];

export function Ledger({ query }: { query: URLSearchParams }) {
  const { db, now, me, hideBalance, openSheet, toast } = useStore();
  const cur = monthOf(now);
  const [month, setMonth] = useState<Month | null>(cur);
  const [period, setPeriod] = useState<Period>('month');
  const [f, setF] = useState<F>('all');
  const [mode, setMode] = useState('All modes');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(30);

  useEffect(() => {
    const r = query.get('r');
    if (r && db.ledger.some((e) => e.id === r)) openSheet({ kind: 'receipt', ledgerId: r });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const months = useMemo(() => Array.from({ length: 6 }, (_, i) => addMonths(cur, i - 5)), [cur]);
  const flows = months.map((m) => monthFlows(db, m));
  const max = Math.max(1, ...flows.map((x) => x.inflow + x.outflow));
  const sel = month ? monthFlows(db, month) : flows.reduce((a, b) => ({ inflow: a.inflow + b.inflow, outflow: a.outflow + b.outflow }), { inflow: 0, outflow: 0 });

  const minMonth = period === '3m' ? addMonths(cur, -2) : period === 'year' ? `${cur.slice(0, 4)}-01` : null;

  const list = useMemo(() => {
    const s = q.trim().toLowerCase().replace(/^#/, '');
    return [...db.ledger]
      .sort((a, b) => b.timestamp - a.timestamp)
      .filter((e) => {
        const em = monthOf(e.timestamp);
        if (month) return em === month;
        if (minMonth) return em >= minMonth;
        return true;
      })
      .filter((e) => (f === 'in' ? e.amount > 0 : f === 'out' ? e.amount < 0 : true))
      .filter((e) => mode === 'All modes' || modeShort(e.mode) === mode)
      .filter((e) => {
        if (!s) return true;
        const who = memberById(db, e.memberId ?? '')?.name ?? '';
        const cNum = e.caseId ? String(caseById(db, e.caseId)?.caseNumber ?? '') : '';
        return `${e.id} ${who} ${cNum} ${e.reference ?? ''} ${e.mode ?? ''} ${e.monthPaid ?? ''}`.toLowerCase().includes(s);
      });
  }, [db, month, minMonth, f, mode, q]);

  if (!me) return null;
  const recorder = canRecordDues(me.role);
  const periodLabel: Record<Period, string> = { month: month ? monthShort(month) : 'Period', '3m': 'Last 3 mo', year: cur.slice(0, 4), all: 'All time' };

  return (
    <div className="screen">
      <header className="row gap8" style={{ marginBottom: 18, minHeight: 40 }}>
        <h1 className="h-screen grow">Open Ledger</h1>
        <button
          className="icon-btn"
          aria-label="Download CSV"
          onClick={() => {
            downloadText(`prtu-ledger-${month ?? period}.csv`, ledgerCsv(db, list));
            toast(`${list.length} entries exported as CSV`);
          }}
        >
          <IDownload />
        </button>
        <button className="pill-btn" onClick={() => (recorder ? go('/members?f=inactive') : openSheet({ kind: 'dues', memberId: me.id }))}>
          <Plus size={12} weight="bold" /> {recorder ? 'Record' : 'Pay'}
        </button>
      </header>

      <div style={{ font: '600 1.1rem/1.2 var(--fb)', letterSpacing: '0.06em', color: 'var(--gray-text)' }}>PERMANENT APPEND-ONLY CORPUS</div>
      <div className="h-hero" style={{ margin: '6px 0 10px' }}>
        <Rupee value={fundBalance(db)} hidden={hideBalance} />
      </div>
      <div className="row gap8">
        <span className="chip green num" style={{ flex: 1, minHeight: 36, fontWeight: 700 }}>Paid In&nbsp; {signed(sel.inflow)}</span>
        <span className="chip pearl num" style={{ flex: 1, minHeight: 36, fontWeight: 700 }}>Paid Out&nbsp; {sel.outflow ? signed(-sel.outflow) : '₹0'}</span>
      </div>

      <section className="card" style={{ padding: '16px 14px 14px', marginTop: 12 }}>
        <div className="row between gap8" style={{ minHeight: 26 }}>
          <span style={{ font: '700 1.1rem/1.2 var(--fb)', letterSpacing: '0.06em', color: 'var(--gray-text)' }}>6-MONTH CASHFLOW</span>
          {month && (
            <button
              className="chip orange sm"
              onClick={() => {
                setMonth(null);
                setPeriod('all');
              }}
              aria-label="Clear month filter"
            >
              Filtered: {monthShort(month)} <X size={11} weight="bold" />
            </button>
          )}
        </div>
        <div className="row" style={{ height: 112, marginTop: 10, alignItems: 'flex-end', borderBottom: '1px solid var(--divider)', justifyContent: 'space-between', gap: 4 }}>
          {months.map((m, i) => {
            const ratio = Math.max(0.12, Math.sqrt((flows[i].inflow + flows[i].outflow) / max));
            const h = Math.round(ratio * 74);
            const on = month === m;
            return (
              <button
                key={m}
                onClick={() => {
                  const next = on ? null : m;
                  setMonth(next);
                  setPeriod(next ? 'month' : 'all');
                }}
                aria-pressed={on}
                aria-label={`${monthShort(m)} cashflow`}
                className="col"
                style={{ flex: 1, maxWidth: 48, minWidth: 0, height: '100%', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}
              >
                {on && (
                  <motion.span
                    layoutId="active-bar-pill"
                    transition={spring}
                    style={{ padding: '2px 7px', borderRadius: 999, background: 'var(--orange-soft)', color: 'var(--orange-dark)', font: '700 1rem/1.2 var(--fb)', whiteSpace: 'nowrap' }}
                  >
                    Active
                  </motion.span>
                )}
                <span style={{ height: h, width: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 2 }}>
                  {Array.from({ length: 8 }, (_, k) => (
                    <motion.i
                      key={k}
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1, backgroundColor: on ? '#ff7800' : '#c8ccd4' }}
                      transition={{ ...spring, delay: i * 0.035 + k * 0.01 }}
                      style={{ width: 2.2, height: '100%', borderRadius: 1.5, display: 'block', transformOrigin: 'bottom' }}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        <div className="row" style={{ justifyContent: 'space-between', gap: 4, marginTop: 8 }}>
          {months.map((m) => (
            <span key={m} style={{ flex: 1, maxWidth: 48, textAlign: 'center', font: `${month === m ? 700 : 500} 1.15rem/1 var(--fb)`, color: month === m ? 'var(--ink)' : 'var(--gray-text)' }}>
              {monthShort(m)}
            </span>
          ))}
        </div>
      </section>

      <label className="search" style={{ marginTop: 14, marginBottom: 10 }}>
        <ISearch size={15} />
        <input placeholder="Search member, case #, or UTR ref..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search ledger" />
      </label>

      <div style={{ marginBottom: 12 }}>
        <Filters<F>
          value={f}
          onChange={setF}
          label="Ledger filter"
          options={[
            { id: 'all', label: 'All' },
            { id: 'in', label: 'Paid In' },
            { id: 'out', label: 'Paid Out' },
          ]}
          extra={
            <>
              <label className={`filter ${period !== 'all' && !month ? 'on' : ''}`} style={{ position: 'relative' }}>
                {period !== 'all' && !month && <span className="bg" />}
                {periodLabel[period]} <CaretDown size={11} weight="bold" />
                <select
                  value={month ? 'month' : period}
                  onChange={(e) => {
                    const p = e.target.value as Period;
                    setPeriod(p);
                    setMonth(p === 'month' ? cur : null);
                  }}
                  aria-label="Time period"
                  style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                >
                  <option value="month">This month</option>
                  <option value="3m">Last 3 months</option>
                  <option value="year">This year ({cur.slice(0, 4)})</option>
                  <option value="all">All time</option>
                </select>
              </label>
              <label className={`filter ${mode !== 'All modes' ? 'on' : ''}`} style={{ position: 'relative' }}>
                {mode !== 'All modes' && <span className="bg" />}
                {mode === 'All modes' ? 'Mode' : mode} <CaretDown size={11} weight="bold" />
                <select value={mode} onChange={(e) => setMode(e.target.value)} aria-label="Payment mode" style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}>
                  {MODES.map((m) => <option key={m}>{m}</option>)}
                </select>
              </label>
            </>
          }
        />
      </div>

      <div className="card" style={{ padding: '3px 0' }}>
        {list.length ? (
          list.slice(0, limit).map((e) => <LedgerRow key={e.id} db={db} e={e} variant="ledger" onClick={() => openSheet({ kind: 'receipt', ledgerId: e.id })} />)
        ) : (
          <Empty
            title="No entries"
            body="Nothing matches these filters. Try another month, search term, or payment mode."
            action={
              <button className="btn pearl" style={{ minHeight: 42 }} onClick={() => (setMonth(null), setPeriod('all'), setF('all'), setMode('All modes'), setQ(''))}>
                Clear Filters
              </button>
            }
          />
        )}
        {list.length > limit && (
          <button className="btn pearl" style={{ margin: '8px 14px 12px', width: 'calc(100% - 28px)', minHeight: 42, fontSize: '1.3rem' }} onClick={() => setLimit((l) => l + 50)}>
            Show more · {list.length - limit} left
          </button>
        )}
      </div>
    </div>
  );
}
