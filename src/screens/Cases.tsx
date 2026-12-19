import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useRef, useState } from 'react';
import { ArrowRight, CaretDown, CaretRight, Check, LockSimple, Plus } from '@phosphor-icons/react';
import { CATEGORIES, currentPoll, fundBalance, isOpen, memberById, memberStatus, openCaseOf, tasksFor } from '../domain';
import { CaseRow, inr } from '../parts';
import { compressImage, go, useStore } from '../store';
import { Empty, Field, Filters, ILock, ISearch, IUpload, TopBar, spring } from '../ui';
import type { Category, NewDoc } from '../types';

type F = 'all' | 'mine' | 'voting' | 'mycases' | 'closed';
type SortBy = 'newest' | 'amount' | 'closing';

export function Cases({ query }: { query: URLSearchParams }) {
  const { db, now, me } = useStore();
  const [f, setF] = useState<F>((query.get('f') as F) || 'all');
  const [cat, setCat] = useState<'all' | Category>('all');
  const [sort, setSort] = useState<SortBy>('newest');
  const [q, setQ] = useState('');
  if (!me) return null;
  const st = memberStatus(db, me.id, now);
  const mine = openCaseOf(db, me.id);
  const needs = new Set(tasksFor(db, me.id, now).map((t) => t.caseId));
  const open = db.cases.filter(isOpen);
  const disbursed = db.ledger.filter((e) => e.type === 'disbursement').reduce((s, e) => s - e.amount, 0);
  const completed = db.cases.filter((c) => c.closingOutcome === 'completed').length;
  const locked = !st.active;

  const list = [...db.cases]
    .filter((c) =>
      f === 'mine'
        ? needs.has(c.id)
        : f === 'voting'
          ? c.status === 'voting'
          : f === 'mycases'
            ? c.applicantId === me.id
            : f === 'closed'
              ? c.status === 'closed'
              : true,
    )
    .filter((c) => cat === 'all' || c.category === cat)
    .filter((c) => {
      const s = q.trim().toLowerCase().replace(/^#/, '');
      if (!s) return true;
      const who = memberById(db, c.applicantId);
      return `${c.caseNumber} ${c.title} ${c.category} ${who?.name} ${who?.district}`.toLowerCase().includes(s);
    })
    .sort((a, b) => {
      if (sort === 'amount') return b.amount - a.amount || b.caseNumber - a.caseNumber;
      if (sort === 'closing') {
        const pa = a.status === 'voting' ? currentPoll(a)?.closesAt ?? Infinity : Infinity;
        const pb = b.status === 'voting' ? currentPoll(b)?.closesAt ?? Infinity : Infinity;
        return pa - pb || b.caseNumber - a.caseNumber;
      }
      return b.caseNumber - a.caseNumber;
    });

  const stats = [
    { label: 'Open Requests', value: String(open.length), color: 'var(--ink)' },
    { label: 'Voting Open', value: String(db.cases.filter((c) => c.status === 'voting').length), color: 'var(--orange-text)' },
    { label: 'Disbursed', value: inr(disbursed), color: 'var(--ink)' },
    { label: 'Completed', value: String(completed), color: 'var(--emerald-text)' },
  ];

  const sortLabel: Record<SortBy, string> = { newest: 'Newest', amount: 'Highest ₹', closing: 'Closing soon' };

  return (
    <div className="screen">
      <header className="row between" style={{ marginBottom: 16, minHeight: 40 }}>
        <h1 className="h-screen">Cases</h1>
        {locked ? (
          <button className="pill-btn pearl" style={{ color: 'var(--gray-text)' }} onClick={() => go('/cases/new')}>
            <LockSimple size={12} weight="bold" /> Raise
          </button>
        ) : (
          <button className="pill-btn" onClick={() => go('/cases/new')}>
            <Plus size={12} weight="bold" /> Raise
          </button>
        )}
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
        {stats.map((s) => (
          <div key={s.label} className="card" style={{ borderRadius: 18, padding: '12px 14px', boxShadow: 'var(--sh-btn)' }}>
            <div style={{ font: '500 1.15rem/1.3 var(--fb)', color: 'var(--gray-text)' }}>{s.label}</div>
            <div className="num" style={{ font: '700 1.75rem/1.25 var(--fh)', color: s.color, marginTop: 3 }}>{s.value}</div>
          </div>
        ))}
      </div>

      {locked && <InactiveGuard streak={st.streak} need={db.settings.activeMonthsRequired} />}
      {!locked && mine && <OpenCaseGuard num={mine.caseNumber} id={mine.id} />}

      <label className="search" style={{ marginBottom: 12 }}>
        <ISearch size={15} />
        <input placeholder="Search title, member, or #1007..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search cases" />
      </label>

      <Filters<F>
        value={f}
        onChange={setF}
        label="Case filter"
        options={[
          { id: 'all', label: 'All' },
          { id: 'mine', label: `Needs me${needs.size ? ` (${needs.size})` : ''}` },
          { id: 'voting', label: 'Voting' },
          { id: 'mycases', label: 'My cases' },
          { id: 'closed', label: 'Closed' },
        ]}
        extra={
          <>
            <label className={`filter ${cat !== 'all' ? 'on' : ''}`} style={{ position: 'relative' }}>
              {cat !== 'all' && <span className="bg" />}
              {cat === 'all' ? 'Category' : CAT_LABEL[cat]} <CaretDown size={11} weight="bold" />
              <select value={cat} onChange={(e) => setCat(e.target.value as 'all' | Category)} aria-label="Category filter" style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}>
                <option value="all">All categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className={`filter ${sort !== 'newest' ? 'on' : ''}`} style={{ position: 'relative' }}>
              {sort !== 'newest' && <span className="bg" />}
              {sortLabel[sort]} <CaretDown size={11} weight="bold" />
              <select value={sort} onChange={(e) => setSort(e.target.value as SortBy)} aria-label="Sort cases" style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}>
                <option value="newest">Newest first</option>
                <option value="amount">Highest amount</option>
                <option value="closing">Closing soonest</option>
              </select>
            </label>
          </>
        }
      />

      <motion.div layout className="card" style={{ marginTop: 14, padding: '3px 0' }}>
        {list.length ? (
          list.map((c) => <CaseRow key={c.id} db={db} c={c} now={now} onClick={() => go(`/cases/${c.id}`)} />)
        ) : (
          <Empty
            title="You're all caught up"
            body="No matching cases or pending actions right now. Try clearing your filters or check back later."
            action={
              <button className="btn pearl" style={{ minHeight: 42, fontSize: '1.3rem' }} onClick={() => (setF('all'), setCat('all'), setSort('newest'), setQ(''))}>
                Clear Filters
              </button>
            }
          />
        )}
      </motion.div>
    </div>
  );
}

export function InactiveGuard({ streak, need, cta }: { streak: number; need: number; cta?: boolean }) {
  const { openSheet, me } = useStore();
  return (
    <div className="card" style={{ borderRadius: 20, borderColor: 'var(--orange-line)', boxShadow: 'var(--sh-btn)', padding: '16px', marginBottom: 14, display: 'flex', gap: 12 }}>
      <span className="circle" style={{ width: 38, height: 38, background: 'var(--orange-soft)' }}>
        <ILock size={15} color="#9c4500" />
      </span>
      <div className="grow">
        <div style={{ font: '700 1.45rem/1.25 var(--fh)', color: 'var(--ink)' }}>{need} Continuous Months Required</div>
        <p style={{ font: '400 1.25rem/1.4 var(--fb)', color: 'var(--gray-text)', margin: '4px 0 10px' }}>
          Complete {Math.max(0, need - streak)} more continuous paid months to raise a case or vote on polls.
        </p>
        <div className="row gap8">
          <div className="progress grow" style={{ background: 'var(--pearl)' }}>
            <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: Math.min(1, streak / need) }} transition={{ ...spring, delay: 0.1 }} />
          </div>
          <span className="num" style={{ font: '700 1.15rem/1 var(--fb)', color: 'var(--orange-text)', whiteSpace: 'nowrap' }}>{streak} / {need} mo</span>
        </div>
        {cta && me && (
          <button className="link" style={{ marginTop: 8 }} onClick={() => openSheet({ kind: 'dues', memberId: me.id })}>
            Pay dues to stay on track <ArrowRight size={13} weight="bold" />
          </button>
        )}
      </div>
    </div>
  );
}

function OpenCaseGuard({ num, id }: { num: number; id: string }) {
  return (
    <div className="card" style={{ borderRadius: 20, boxShadow: 'var(--sh-btn)', padding: '16px 18px', marginBottom: 14, display: 'flex', gap: 10 }}>
      <i style={{ width: 10, height: 10, borderRadius: 999, background: 'var(--orange)', marginTop: 5, flex: 'none' }} />
      <div className="grow">
        <div className="t-title14">You already have Case #{num} open</div>
        <div style={{ font: '400 1.25rem/1.35 var(--fb)', color: 'var(--gray-text)', marginTop: 4 }}>Only one open case per member at a time.</div>
        <button className="row link" style={{ color: 'var(--ink)', marginTop: 4 }} onClick={() => go(`/cases/${id}`)}>
          View Case #{num} <CaretRight size={13} weight="bold" />
        </button>
      </div>
    </div>
  );
}

const CAT_LABEL: Record<Category, string> = { Medical: 'Medical', Accident: 'Accident', 'Death / Funeral': 'Funeral', Education: 'Education', Marriage: 'Marriage', 'Natural calamity': 'Calamity', Other: 'Family' };

export function RaiseCase() {
  const { db, now, me, dispatch, openModal, toast } = useStore();
  const [cat, setCat] = useState<Category>('Medical');
  const [title, setTitle] = useState('');
  const [ben, setBen] = useState('');
  const [rel, setRel] = useState('Self');
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [docs, setDocs] = useState<(NewDoc & { size: number })[]>([]);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const nextNum = useMemo(() => Math.max(1000, ...db.cases.map((c) => c.caseNumber)) + 1, [db.cases]);
  if (!me) return null;

  const st = memberStatus(db, me.id, now);
  const mine = openCaseOf(db, me.id);
  const { minCaseAmount: min, maxCaseAmount: max } = db.settings;
  const cap = Math.min(max, fundBalance(db));
  const amt = Number(amount.replace(/\D/g, '')) || 0;
  const errors = {
    title: title.trim().length < 5 ? 'Give the case a title of at least 5 letters.' : null,
    ben: !ben.trim() ? 'Add who the help is for.' : null,
    rel: !rel.trim() ? 'Add the relation.' : null,
    amount: amt < min ? `Enter at least ${inr(min)}.` : amt > cap ? `Amount can be at most ${inr(cap)}.` : null,
    desc: desc.trim().length < 20 ? 'Describe what happened in a little more detail (20+ letters).' : null,
  };
  const ok = Object.values(errors).every((e) => !e);
  const blocked = !st.active || !!mine;

  const submit = () => {
    setTried(true);
    if (!ok || blocked) return;
    const next = dispatch({ type: 'createCase', category: cat, title, beneficiary: ben, relation: rel, amount: amt, description: desc, documents: docs.map(({ name, dataUrl }) => ({ name, dataUrl })) });
    if (next) {
      const c = next.cases[next.cases.length - 1];
      toast(`Case #${c.caseNumber} sent for approval`);
      location.replace(`#/cases/${c.id}`);
    }
  };

  const addFiles = async (list: FileList | null) => {
    if (!list) return;
    setBusy(true);
    try {
      const added = await Promise.all([...list].slice(0, 4).map((f) => compressImage(f)));
      setDocs((d) => [...d, ...added].slice(0, 5));
    } catch (e) {
      toast((e as Error).message, 'err');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="screen no-dock has-cta">
        <TopBar title="Raise a Case" fallback="/cases" right={<span className="chip pearl num" style={{ minWidth: 58 }}>#{nextNum}</span>} />

        {!st.active ? (
          <InactiveGuard streak={st.streak} need={db.settings.activeMonthsRequired} cta />
        ) : mine ? (
          <OpenCaseGuard num={mine.caseNumber} id={mine.id} />
        ) : (
          <div className="row gap6" style={{ justifyContent: 'center', minHeight: 38, padding: '6px 12px', borderRadius: 12, background: 'var(--emerald-soft)', font: '600 1.2rem/1.3 var(--fb)', color: 'var(--emerald-text)', marginBottom: 12, textAlign: 'center' }}>
            <Check size={14} weight="bold" color="#007a4b" style={{ flex: 'none' }} />
            <span className="num">Active ({st.streak} mo) · 0 Open Cases · Max {inr(cap)}</span>
          </div>
        )}

        <fieldset disabled={blocked} className="card" style={{ padding: 18, margin: 0, opacity: blocked ? 0.55 : 1 }}>
          <span className="field-label">Category</span>
          <div style={{ marginBottom: 16 }}>
            <Filters<Category> inline value={cat} onChange={setCat} label="Category" options={CATEGORIES.map((c) => ({ id: c, label: CAT_LABEL[c] }))} />
          </div>
          <Field label="Case title" hint={<span className="num">{title.trim().length}/60 · min 5</span>} error={tried ? errors.title : null}>
            <input className={`input ${tried && errors.title ? 'bad' : ''}`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Spouse Cardiac Surgery Assistance" maxLength={60} />
          </Field>
          <div className="two-col-form">
            <Field label="Beneficiary" error={tried ? errors.ben : null}>
              <input className={`input ${tried && errors.ben ? 'bad' : ''}`} value={ben} onChange={(e) => setBen(e.target.value)} placeholder={me.name} />
            </Field>
            <Field label="Relation" error={tried ? errors.rel : null}>
              <select className="input" value={rel} onChange={(e) => setRel(e.target.value)}>
                {['Self', 'Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Other'].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label={`Requested amount (${inr(min)} – ${inr(max)})`} error={tried || amt ? errors.amount : null}>
            <div className="row" style={{ minHeight: 50, borderRadius: 12, background: 'var(--canvas)', border: `1px solid ${amt && errors.amount ? 'var(--red)' : 'var(--input-line)'}`, padding: '0 14px', gap: 6 }}>
              <span style={{ font: '700 1.9rem/1 var(--fh)', color: 'var(--ink)' }}>₹</span>
              <input
                inputMode="numeric"
                aria-label="Requested amount"
                className="num"
                value={amt ? amt.toLocaleString('en-IN') : ''}
                onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="45,000"
                style={{ flex: 1, minWidth: 0, border: 0, outline: 0, background: 'none', font: '700 1.9rem/1 var(--fh)', color: 'var(--ink)' }}
              />
              {amt > 0 && !errors.amount && (
                <span className="row gap4" style={{ font: '600 1.15rem/1 var(--fb)', color: 'var(--emerald-text)', flex: 'none' }}>
                  Within balance <Check size={13} weight="bold" color="#007a4b" />
                </span>
              )}
            </div>
          </Field>
          <Field label="Hardship details" hint={<span className="num">{desc.trim().length}/500 · min 20</span>} error={tried ? errors.desc : null}>
            <textarea className={`input ${tried && errors.desc ? 'bad' : ''}`} rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Emergency coronary bypass scheduled at NIMS Hyderabad. Hospital estimate attached." maxLength={500} />
          </Field>
          <span className="field-label">Supporting documents</span>
          <button type="button" className="dropzone" style={{ minHeight: 88, flexDirection: 'column', justifyContent: 'center', gap: 6, background: 'var(--pearl)', borderStyle: 'solid', borderWidth: 1 }} onClick={() => file.current?.click()}>
            <IUpload size={20} />
            <span style={{ font: '600 1.4rem/1.2 var(--fh)', color: 'var(--ink)' }}>{busy ? 'Resizing…' : 'Add photos or hospital bills'}</span>
            <span style={{ font: '400 1.15rem/1.25 var(--fb)', color: 'var(--gray-text)' }}>Optional now · Auto-resized for fast upload</span>
          </button>
          <input ref={file} type="file" accept="image/*,application/pdf" multiple hidden onChange={(e) => (addFiles(e.target.files), (e.target.value = ''))} />
          <AnimatePresence>
            {docs.map((d, i) => (
              <motion.div key={d.name + i} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="row gap10" style={{ marginTop: 8, padding: '8px 10px', borderRadius: 12, background: 'var(--canvas)' }}>
                <button
                  type="button"
                  className="row gap10 grow"
                  style={{ minWidth: 0, textAlign: 'left' }}
                  onClick={() => openModal({ kind: 'photo', src: d.dataUrl, name: d.name })}
                >
                  <span className="circle" style={{ width: 28, height: 28, background: 'var(--emerald-soft)' }}>
                    <Check size={14} weight="bold" color="#007a4b" />
                  </span>
                  <span className="grow ellipsis" style={{ font: '600 1.25rem/1.2 var(--fb)', color: 'var(--ink)' }}>{d.name}</span>
                </button>
                <span className="sub num">{Math.max(1, Math.round(d.size / 1024))} KB</span>
                <button type="button" className="sub" style={{ color: 'var(--red-text)', fontWeight: 600, minHeight: 36, padding: '0 6px' }} onClick={() => setDocs((x) => x.filter((_, j) => j !== i))}>Remove</button>
              </motion.div>
            ))}
          </AnimatePresence>
        </fieldset>
      </div>
      <div className="cta-bar">
        <button className="cta" disabled={blocked} onClick={submit}>
          Submit Case for Approval
        </button>
      </div>
    </>
  );
}
