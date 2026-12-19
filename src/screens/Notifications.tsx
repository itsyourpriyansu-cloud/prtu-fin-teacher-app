import { motion } from 'motion/react';
import { useState } from 'react';
import { caseById, currentPoll, feedUpdatesFor, memberById, relTime, tasksFor, timeLeft } from '../domain';
import { inr, runTask } from '../parts';
import { go, useStore } from '../store';
import { Empty, Filters, IChecks, TopBar, spring } from '../ui';
import type { DB, Task } from '../types';

function actionSub(db: DB, t: Task, now: number) {
  const c = t.caseId ? caseById(db, t.caseId) : undefined;
  const who = c ? memberById(db, c.applicantId)?.name : '';
  if (t.kind === 'vote' && c) return `${who} · ${c.title} · Closes in ${timeLeft(currentPoll(c)!.closesAt - now)}`;
  if (t.kind === 'dues') return t.subtitle.includes('grace') ? `Grace period active · Pay ${inr(db.settings.monthlyFee)} to keep streak` : t.subtitle;
  if (t.kind === 'sanction' && c) return `${c.sanction.president ? 'President signed · Awaiting your approval' : c.sanction.secretary ? 'Secretary signed · Awaiting your approval' : 'Awaiting both signatures'}`;
  return c ? `${who} · ${t.subtitle}` : t.subtitle;
}
const ctaLabel = (t: Task) => ({ vote: 'Vote', dues: 'Pay', sanction: 'Sign', approve: 'Review', review: 'Review', disburse: 'Pay', handover: 'Record', evidence: 'Add' })[t.kind];
const taskTopic = (t: Task) => (t.kind === 'dues' ? 'dues' : t.kind === 'vote' ? 'polls' : 'cases');

export function Notifications() {
  const { db, now, me, prefs, markRead, readIds, openSheet, toast } = useStore();
  const [f, setF] = useState<'all' | 'actions' | 'updates'>('all');
  if (!me) return null;
  const tasks = tasksFor(db, me.id, now)
    .filter((t) => prefs[taskTopic(t)])
    .map((t) => (t.kind === 'dues' ? { ...t, title: t.title.replace(' Dues Due', ' Dues Open') } : t));
  const updates = feedUpdatesFor(db, me.id, now).filter((u) => prefs[u.topic]);
  const allIds = [...tasks.map((t) => t.id), ...updates.map((u) => u.id)];
  const unread = allIds.some((id) => !readIds.includes(id));

  const Section = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <>
      <div className="label" style={{ margin: '18px 0 9px' }}>{label}</div>
      <motion.div className="card" style={{ padding: '2px 0' }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={spring}>
        {children}
      </motion.div>
    </>
  );

  return (
    <div className="screen no-dock">
      <TopBar
        title="Notifications"
        right={
          <button
            className="icon-btn"
            aria-label="Mark all as read"
            disabled={!unread}
            style={{ opacity: unread ? 1 : 0.45 }}
            onClick={() => {
              markRead(allIds);
              toast('All caught up · Marked as read');
            }}
          >
            <IChecks />
          </button>
        }
      />
      <Filters
        value={f}
        onChange={setF}
        label="Notification filter"
        options={[
          { id: 'all', label: 'All' },
          { id: 'actions', label: `Actions (${tasks.length})` },
          { id: 'updates', label: `Updates (${updates.length})` },
        ]}
      />
      {f !== 'updates' && tasks.length > 0 && (
        <Section label="Actions needed">
          {tasks.map((t) => (
            <div key={t.id} className="list-row" style={{ alignItems: 'center', padding: '14px 16px', gap: 10 }}>
              <i style={{ width: 8, height: 8, borderRadius: 999, background: readIds.includes(t.id) ? 'var(--muted-bar)' : 'var(--orange)', flex: 'none' }} />
              <span className="grow col" style={{ gap: 4, minWidth: 0 }}>
                <span className="t-title14">{t.title}</span>
                <span className="sub" style={{ lineHeight: 1.38 }}>{actionSub(db, t, now)}</span>
                <span className="num" style={{ font: '500 1.1rem/1.1 var(--fb)', color: 'var(--gray-text)' }}>{relTime(t.at, now)}</span>
              </span>
              <button
                className="pill-btn"
                style={{ minWidth: 64, padding: '6px 14px' }}
                onClick={() => (markRead([t.id]), runTask(t, me.id, openSheet, go))}
              >
                {ctaLabel(t)}
              </button>
            </div>
          ))}
        </Section>
      )}
      {f !== 'actions' && updates.length > 0 && (
        <Section label="Case & fund updates">
          {updates.map((u) => (
            <button
              key={u.id}
              className="list-row"
              style={{ alignItems: 'flex-start', padding: '14px 16px', gap: 10 }}
              onClick={() => {
                markRead([u.id]);
                if (u.ledgerId) openSheet({ kind: 'receipt', ledgerId: u.ledgerId });
                else if (u.to) go(u.to);
              }}
            >
              <i style={{ width: 8, height: 8, borderRadius: 999, background: u.tone === 'good' ? 'var(--emerald)' : u.tone === 'bad' ? 'var(--red)' : 'var(--muted-bar)', marginTop: 6, flex: 'none', opacity: readIds.includes(u.id) ? 0.45 : 1 }} />
              <span className="grow col" style={{ gap: 4, minWidth: 0 }}>
                <span className="t-title">{u.title}</span>
                <span className="sub">{u.sub}</span>
                <span className="num" style={{ font: '500 1.1rem/1.1 var(--fb)', color: 'var(--gray-text)' }}>{relTime(u.at, now)}</span>
              </span>
            </button>
          ))}
        </Section>
      )}
      {((f === 'actions' && !tasks.length) || (f === 'updates' && !updates.length) || (f === 'all' && !tasks.length && !updates.length)) && (
        <Empty title="You're all caught up" body="New votes, dues reminders and case updates will appear here." />
      )}
    </div>
  );
}
