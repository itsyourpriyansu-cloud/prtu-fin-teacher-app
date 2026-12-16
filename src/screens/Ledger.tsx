import {useState} from 'react';
import {Avatar} from '@astryxdesign/core/Avatar';
import {Badge} from '@astryxdesign/core/Badge';
import {BottomSheet} from '@astryxdesign/core/BottomSheet';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {Divider} from '@astryxdesign/core/Divider';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {HStack, Layout, LayoutContent, LayoutFooter, StackItem, VStack} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Selector} from '@astryxdesign/core/Selector';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Token, type TokenColor} from '@astryxdesign/core/Token';
import {
  ArrowDownLeftIcon,
  ArrowDownTrayIcon,
  ArrowUpRightIcon,
  CheckCircleIcon,
  ClipboardDocumentIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import {addMonths, inr, monthKey} from '../domain';
import {derive, toast} from '../store';
import {CATEGORY_PHOTO, date, DualLineChartCard, LogoMark, MemberAvatar, monthlyCashflowSeries, PageTitle, photo, TreasuryBento, useMobileLayout} from '../ui';
import type {DB, LedgerEntry} from '../types';

type Filter = 'all' | 'subscription' | 'disbursement';
type Period = 'all' | 'month' | 'quarter';
type ModeFilter = 'all' | 'UPI' | 'IMPS' | 'Bank transfer';

const PERIOD_OPTIONS = [
  {value: 'all', label: 'All time'},
  {value: 'month', label: 'This month'},
  {value: 'quarter', label: 'Last 3 months'},
];

const MODE_FILTER_OPTIONS = [
  {value: 'all', label: 'All modes'},
  {value: 'UPI', label: 'UPI'},
  {value: 'IMPS', label: 'IMPS'},
  {value: 'Bank transfer', label: 'Bank transfer'},
];

const MODE_COLOR: Record<string, TokenColor> = {
  UPI: 'purple',
  IMPS: 'blue',
  'Bank transfer': 'teal',
  Cash: 'orange',
  Cheque: 'cyan',
  Corpus: 'blue',
};

function detectPaymentMode(e: LedgerEntry): string {
  if (e.type === 'opening') return 'Corpus';
  const hay = `${e.note} ${e.ref ?? ''}`;
  if (/UPI/i.test(hay)) return 'UPI';
  if (/IMPS/i.test(hay)) return 'IMPS';
  if (/NEFT|Bank transfer/i.test(hay)) return 'Bank transfer';
  if (/Cheque/i.test(hay)) return 'Cheque';
  if (/Cash|RCPT/i.test(hay)) return 'Cash';
  return e.type === 'disbursement' ? 'Bank transfer' : 'UPI';
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatMonthGroup(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  return {
    year: String(y),
    month: d.toLocaleString('en-IN', {month: 'long'}),
  };
}

function csvCell(v: string | number) {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function Ledger({db}: {db: DB}) {
  const {balance, byId} = derive(db);
  const {isPhone, isVeryNarrow, isLargeText} = useMobileLayout();
  const [filter, setFilter] = useState<Filter>('all');
  const [period, setPeriod] = useState<Period>('all');
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(40);
  const [selected, setSelected] = useState<LedgerEntry | null>(null);

  const sum = (t: LedgerEntry['type']) => db.ledger.filter((e) => e.type === t).reduce((s, e) => s + e.amount, 0);
  const term = q.trim().toLowerCase();
  const thisMonth = monthKey();
  const threeMonthsAgo = addMonths(thisMonth, -2);

  const rows = db.ledger
    .filter((e) => {
      if (filter !== 'all' && e.type !== filter) return false;
      const entryMonth = e.month ?? e.at.slice(0, 7);
      if (period === 'month' && entryMonth !== thisMonth) return false;
      if (period === 'quarter' && entryMonth < threeMonthsAgo) return false;
      if (modeFilter !== 'all' && detectPaymentMode(e) !== modeFilter) return false;
      if (!term) return true;
      const memberName = e.memberId ? byId.get(e.memberId)?.name ?? '' : 'Welfare fund';
      return `${memberName} ${e.note} ${e.ref ?? ''} ${e.month ?? ''}`.toLowerCase().includes(term);
    })
    .slice()
    .reverse();

  const visibleRows = rows.slice(0, limit);

  // Segregate transactions into GPay / PhonePe-style monthly statement sections
  const grouped: {key: string; entries: LedgerEntry[]; credit: number; debit: number}[] = [];
  const byMonth = new Map<string, (typeof grouped)[number]>();
  for (const e of visibleRows) {
    const mk = e.at.slice(0, 7);
    let g = byMonth.get(mk);
    if (!g) {
      g = {key: mk, entries: [], credit: 0, debit: 0};
      byMonth.set(mk, g);
      grouped.push(g);
    }
    g.entries.push(e);
    if (e.amount >= 0) g.credit += e.amount;
    else g.debit += -e.amount;
  }

  const resetFilters = () => {
    setFilter('all');
    setPeriod('all');
    setModeFilter('all');
    setQ('');
    setLimit(40);
  };

  const exportCsv = () => {
    const header = ['Date', 'Type', 'Mode', 'Member', 'Note', 'Reference', 'Amount (INR)'];
    const lines = [
      header.join(','),
      ...rows.map((e) =>
        [
          e.at.slice(0, 10),
          e.type,
          detectPaymentMode(e),
          e.memberId ? byId.get(e.memberId)?.name ?? 'Member' : 'Welfare fund',
          e.note,
          e.ref ?? '',
          e.amount,
        ]
          .map(csvCell)
          .join(','),
      ),
    ];
    const blob = new Blob([lines.join('\n')], {type: 'text/csv;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prtu-welfare-ledger-${thisMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({text: `Exported ${rows.length} ledger row${rows.length === 1 ? '' : 's'} to CSV`, tone: 'success', uniqueId: 'export-csv'});
  };

  const opening = sum('opening');
  const paidIn = sum('subscription');
  const paidOut = -sum('disbursement');
  const totalPool = Math.max(1, opening + paidIn);
  const balancePct = Math.round((balance / totalPool) * 100);
  const paidInPct = Math.round((paidIn / totalPool) * 100);
  const paidOutPct = Math.round((paidOut / totalPool) * 100);
  const thisMonthIn = db.ledger
    .filter((e) => e.type === 'subscription' && e.month === thisMonth)
    .reduce((s, e) => s + e.amount, 0);
  const cashflow = monthlyCashflowSeries(db.ledger, 6);
  const sixMoIn = cashflow.reduce((s, x) => s + x.inflow, 0);
  const sixMoOut = cashflow.reduce((s, x) => s + x.outflow, 0);

  return (
    <VStack gap={isPhone ? 5 : 6}>
      <PageTitle
        title="Ledger"
        subtitle="Every rupee, in the open"
        action={
          <Button
            label="Export CSV"
            variant="secondary"
            size={isPhone ? 'lg' : 'md'}
            width={isPhone ? 'full' : undefined}
            icon={<Icon icon={ArrowDownTrayIcon} />}
            isDisabled={rows.length === 0}
            onClick={exportCsv}
          />
        }
      />

      <TreasuryBento
        featured={{
          label: 'Current balance',
          value: inr(balance),
          delta: `+${inr(thisMonthIn)}`,
          deltaColor: 'green',
          trend: 'up',
          sub: `${db.ledger.length} verified entries · Opening ${inr(opening)}`,
          isMaskToggleable: true,
        }}
        kpis={[
          {
            label: 'Total paid in',
            value: inr(paidIn),
            delta: `${paidInPct}%`,
            deltaColor: 'green',
            trend: 'up',
            sub: 'Member subscriptions',
          },
          {
            label: 'Total disbursed',
            value: inr(paidOut),
            delta: `${paidOutPct}%`,
            deltaColor: 'orange',
            sub: 'Welfare cases paid',
          },
        ]}
        chartTitle="Fund utilization"
        chartSubtitle="Corpus allocation across reserve, payouts & inflows"
        highlightLabel="Reserve"
        highlightValue={`${balancePct}%`}
        highlightDelta={inr(balance)}
        highlightColor="green"
        stages={[
          {label: 'Total pool', value: inr(totalPool), pct: 100},
          {label: 'Balance', value: inr(balance), pct: balancePct},
          {label: 'Paid out', value: inr(paidOut), pct: paidOutPct},
          {label: 'Paid in', value: inr(paidIn), pct: paidInPct},
        ]}
        mobileCollapsibleCharts={{
          title: 'Fund allocation chart',
          summary: `${balancePct}% reserve · ${inr(balance)} available`,
        }}
      />

      {isPhone ? (
        <Card padding={4} elevation="low">
          <Collapsible
            defaultIsOpen={false}
            trigger={
              <VStack gap={0.5}>
                <Text weight="semibold">6-month collections &amp; payouts</Text>
                <Text type="supporting" color="secondary" textWrap="pretty">
                  +{inr(sixMoIn)} received · −{inr(sixMoOut)} disbursed
                </Text>
              </VStack>
            }
          >
            <VStack paddingBlockStart={3}>
              <DualLineChartCard
                title="Collections & payouts"
                subtitle="6-month subscription inflows vs welfare disbursements"
                primaryLabel="Subscriptions"
                primaryValue={inr(sixMoIn)}
                primaryDelta="6 mo"
                secondaryLabel="Payouts"
                secondaryValue={inr(sixMoOut)}
                secondaryDelta={sixMoOut > 0 ? 'Disbursed' : undefined}
                series={cashflow}
              />
            </VStack>
          </Collapsible>
        </Card>
      ) : (
        <DualLineChartCard
          title="Collections & payouts"
          subtitle="6-month subscription inflows vs welfare disbursements"
          primaryLabel="Subscriptions"
          primaryValue={inr(sixMoIn)}
          primaryDelta="6 mo"
          secondaryLabel="Payouts"
          secondaryValue={inr(sixMoOut)}
          secondaryDelta={sixMoOut > 0 ? 'Disbursed' : undefined}
          series={cashflow}
        />
      )}

      <VStack gap={3}>
        <TextInput
          label="Search ledger"
          isLabelHidden
          type="search"
          startIcon="search"
          placeholder="Search name, case, month, or UTR"
          value={q}
          onChange={(val) => { setQ(val); setLimit(40); }}
          hasClear
        />
        <SegmentedControl label="Filter transactions" value={filter} onChange={(v) => { setFilter(v as Filter); setLimit(40); }} layout="fill">
          <SegmentedControlItem value="all" label="All" />
          <SegmentedControlItem value="subscription" label="Paid in" />
          <SegmentedControlItem value="disbursement" label="Paid out" />
        </SegmentedControl>
        {isPhone ? (
          <Grid columns={isVeryNarrow || isLargeText ? 1 : 2} gap={2}>
            <Selector
              label="Time range"
              value={period}
              onChange={(v) => { if (v) { setPeriod(v as Period); setLimit(40); } }}
              options={PERIOD_OPTIONS}
              presentation="adaptive"
              width="100%"
            />
            <Selector
              label="Payment mode"
              value={modeFilter}
              onChange={(v) => { if (v) { setModeFilter(v as ModeFilter); setLimit(40); } }}
              options={MODE_FILTER_OPTIONS}
              presentation="adaptive"
              width="100%"
            />
          </Grid>
        ) : (
          <HStack gap={2} wrap="wrap" vAlign="center">
            <Token size="sm" label="All time" color={period === 'all' ? 'blue' : 'default'} onClick={() => { setPeriod('all'); setLimit(40); }} />
            <Token size="sm" label="This month" color={period === 'month' ? 'green' : 'default'} onClick={() => { setPeriod('month'); setLimit(40); }} />
            <Token size="sm" label="Last 3 months" color={period === 'quarter' ? 'purple' : 'default'} onClick={() => { setPeriod('quarter'); setLimit(40); }} />
            <Divider orientation="vertical" />
            {(['UPI', 'IMPS', 'Bank transfer'] as const).map((m) => {
              const active = modeFilter === m;
              return (
                <Token
                  key={m}
                  size="sm"
                  label={m}
                  color={active ? MODE_COLOR[m] : 'default'}
                  onClick={() => { setModeFilter(active ? 'all' : m); setLimit(40); }}
                  onRemove={active ? () => { setModeFilter('all'); setLimit(40); } : undefined}
                />
              );
            })}
          </HStack>
        )}
      </VStack>

      {grouped.length ? (
        <VStack gap={5} hAlign="stretch">
          <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
            <Text type="supporting" color="secondary">
              Showing {visibleRows.length} of {rows.length} transaction{rows.length === 1 ? '' : 's'} · Tap any row for receipt
            </Text>
          </HStack>

          {grouped.map((g) => {
            const {year, month} = formatMonthGroup(g.key);
            return (
              <VStack key={g.key} gap={2}>
                <Card variant="muted" padding={3}>
                  <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
                    <HStack gap={2} vAlign="center">
                      <VStack gap={0}>
                        <Text type="supporting" color="secondary" hasTabularNumbers>{year}</Text>
                        <Heading level={3}>{month}</Heading>
                      </VStack>
                      <Badge label={String(g.entries.length)} variant="neutral" />
                    </HStack>
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      {g.credit > 0 && (
                        <Token
                          size="sm"
                          color="green"
                          icon={<Icon icon={ArrowDownLeftIcon} size="xsm" color="inherit" />}
                          label={`+${inr(g.credit)}`}
                        />
                      )}
                      {g.debit > 0 && (
                        <Token
                          size="sm"
                          color="red"
                          icon={<Icon icon={ArrowUpRightIcon} size="xsm" color="inherit" />}
                          label={`−${inr(g.debit)}`}
                        />
                      )}
                    </HStack>
                  </HStack>
                </Card>

                <Card padding={0} elevation="low">
                  <List hasDividers density="spacious">
                    {g.entries.map((e) => (
                      <LedgerRow
                        key={e.id}
                        db={db}
                        e={e}
                        when={formatDateTime(e.at)}
                        onSelect={() => setSelected(e)}
                      />
                    ))}
                  </List>
                </Card>
              </VStack>
            );
          })}

          {rows.length > limit && (
            <Button
              variant="secondary"
              label={`Show more (${rows.length - limit} remaining)`}
              onClick={() => setLimit(limit + 40)}
            />
          )}
        </VStack>
      ) : (
        <Card padding={6}>
          <EmptyState
            isCompact
            title={term ? 'No matching transactions' : 'No transactions in this range'}
            description={term ? `Nothing matched "${q.trim()}".` : 'Try switching the transaction type, payment mode, or time range.'}
            actions={(term || filter !== 'all' || period !== 'all' || modeFilter !== 'all') && <Button label="Reset filters" variant="secondary" onClick={resetFilters} />}
          />
        </Card>
      )}

      <TransactionReceiptSheet db={db} entry={selected} onClose={() => setSelected(null)} />
    </VStack>
  );
}

/** GPay / PhonePe-style transaction row: clean avatar, 2-line identity + mode chip, right-aligned signed amount + status cue. */
export function LedgerRow({
  db,
  e,
  when,
  isLinked,
  onSelect,
}: {
  db: DB;
  e: LedgerEntry;
  when: string;
  isLinked?: boolean;
  onSelect?: () => void;
}) {
  const {byId} = derive(db);
  const {isPhone} = useMobileLayout();
  const name = e.memberId ? byId.get(e.memberId)?.name ?? 'Member' : 'Welfare fund corpus';
  const c = e.caseId ? db.cases.find((x) => x.id === e.caseId) : undefined;
  const start = c
    ? <Avatar src={photo(CATEGORY_PHOTO[c.category])} name={c.title} shape="rounded" size="md" tooltip={false} />
    : e.memberId ? <MemberAvatar id={e.memberId} name={name} size="md" tooltip={false} /> : <LogoMark size={36} />;
  const isOut = e.amount < 0;
  const mode = detectPaymentMode(e);
  const titleText = c ? `${name} · Case #${c.no}` : name;

  return (
    <ListItem
      align={isPhone ? 'start' : 'center'}
      label={<Text weight="semibold" textWrap="pretty">{titleText}</Text>}
      description={
        <HStack gap={1.5} vAlign="center" wrap="wrap">
          <Text type="supporting" color="secondary" textWrap={isPhone ? 'pretty' : 'nowrap'}>{when}</Text>
          <Token size="sm" color={MODE_COLOR[mode] ?? 'default'} label={mode} />
        </HStack>
      }
      startContent={start}
      endContent={
        <VStack gap={0.5} hAlign="end">
          <HStack gap={1} vAlign="center">
            <Icon icon={isOut ? ArrowUpRightIcon : ArrowDownLeftIcon} size="xsm" color={isOut ? 'error' : 'success'} />
            <Text weight="bold" color={isOut ? 'primary' : 'accent'} hasTabularNumbers textWrap="nowrap">
              {isOut ? '−' : '+'}{inr(Math.abs(e.amount))}
            </Text>
          </HStack>
          <Text type="supporting" color="secondary" textWrap="nowrap">
            {isOut ? 'Disbursed' : e.type === 'opening' ? 'Opening' : 'Received'}
          </Text>
        </VStack>
      }
      onClick={onSelect}
      href={!onSelect && isLinked ? (e.caseId ? `#/cases/${e.caseId}` : e.memberId ? `#/members/${e.memberId}` : undefined) : undefined}
    />
  );
}

/** GPay / PhonePe-style Transaction Receipt sheet (tap any ledger row). */
export function TransactionReceiptSheet({
  db,
  entry,
  onClose,
}: {
  db: DB;
  entry: LedgerEntry | null;
  onClose: () => void;
}) {
  const {isPhone, isVeryNarrow} = useMobileLayout();
  const {byId} = derive(db);

  if (!entry) return null;

  const isOut = entry.amount < 0;
  const member = entry.memberId ? byId.get(entry.memberId) : undefined;
  const recorder = entry.by ? byId.get(entry.by) : undefined;
  const kase = entry.caseId ? db.cases.find((c) => c.id === entry.caseId) : undefined;
  const mode = detectPaymentMode(entry);
  const fullTimestamp = new Date(entry.at).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const copyRef = async () => {
    if (!entry.ref) return;
    try {
      await navigator.clipboard.writeText(entry.ref);
      toast({text: `Copied reference ${entry.ref}`, tone: 'info', uniqueId: `copy-${entry.id}`});
    } catch {
      toast({text: `Reference: ${entry.ref}`, tone: 'info', uniqueId: `copy-${entry.id}`});
    }
  };

  const receiptBody = (
    <VStack gap={4}>
      <Card variant={isOut ? 'blue' : 'green'} padding={5}>
        <VStack gap={2} hAlign="center">
          <Icon icon={CheckCircleIcon} size="lg" color={isOut ? 'accent' : 'success'} />
          <Text type="supporting" color="secondary">
            {isOut ? 'Welfare support disbursed' : entry.type === 'opening' ? 'Opening corpus verified' : 'Subscription received'}
          </Text>
          <Text type="display-2" weight="bold" hasTabularNumbers>
            {isOut ? '−' : '+'}{inr(Math.abs(entry.amount))}
          </Text>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Token size="sm" color={MODE_COLOR[mode] ?? 'default'} label={mode} />
            <Text type="supporting" color="secondary">{fullTimestamp}</Text>
          </HStack>
        </VStack>
      </Card>

      <Card padding={4}>
        <MetadataList label={{position: isPhone ? 'top' : 'start'}}>
          <MetadataListItem label={isOut ? 'Paid to' : 'Paid by'}>
            {member ? `${member.name} · ${member.district}` : 'PRTU Welfare Fund'}
          </MetadataListItem>
          {kase && (
            <MetadataListItem label="Welfare case">
              #{kase.no} · {kase.title}
            </MetadataListItem>
          )}
          <MetadataListItem label="Payment mode">{mode}</MetadataListItem>
          <MetadataListItem label="Reference / UTR">
            {entry.ref ? (
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Text type="code">{entry.ref}</Text>
                <IconButton
                  label="Copy reference"
                  tooltip="Copy UTR"
                  variant="ghost"
                  size="sm"
                  icon={<Icon icon={ClipboardDocumentIcon} />}
                  onClick={copyRef}
                />
              </HStack>
            ) : (
              'Verified ledger entry'
            )}
          </MetadataListItem>
          {recorder && (
            <MetadataListItem label="Recorded by">{recorder.name}</MetadataListItem>
          )}
          <MetadataListItem label="Details">{entry.note}</MetadataListItem>
        </MetadataList>
      </Card>
    </VStack>
  );

  const footerActions = (
    <HStack gap={2} hAlign="end" wrap="wrap">
      {kase && (
        <Button label={`Open case #${kase.no}`} variant="secondary" href={`#/cases/${kase.id}`} onClick={onClose} />
      )}
      {member && !kase && (
        <Button label="View member" variant="secondary" href={`#/members/${member.id}`} onClick={onClose} />
      )}
      <Button label="Done" variant="primary" onClick={onClose} />
    </HStack>
  );

  if (isPhone) {
    return (
      <BottomSheet isOpen onOpenChange={(o) => !o && onClose()} label="Transaction receipt" height="capped" padding={isVeryNarrow ? 4 : 5}>
        <VStack gap={4}>
          <HStack gap={2} vAlign="center">
            <StackItem size="fill">
              <Heading level={2}>Transaction receipt</Heading>
            </StackItem>
            <IconButton label="Close receipt" variant="ghost" size="md" icon={<Icon icon={XMarkIcon} />} onClick={onClose} />
          </HStack>
          <Divider isFullBleed />
          {receiptBody}
          <Divider isFullBleed />
          <VStack gap={2} hAlign="stretch">
            <Button label="Done" variant="primary" size="lg" width="full" onClick={onClose} />
            {kase && (
              <Button label={`Open case #${kase.no}`} variant="secondary" size="lg" width="full" href={`#/cases/${kase.id}`} onClick={onClose} />
            )}
            {member && !kase && (
              <Button label="View member" variant="secondary" size="lg" width="full" href={`#/members/${member.id}`} onClick={onClose} />
            )}
          </VStack>
        </VStack>
      </BottomSheet>
    );
  }

  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="info" width={480}>
      <Layout
        header={<DialogHeader title="Transaction receipt" subtitle={date(entry.at)} onOpenChange={(o) => !o && onClose()} hasDivider />}
        content={<LayoutContent>{receiptBody}</LayoutContent>}
        footer={<LayoutFooter hasDivider>{footerActions}</LayoutFooter>}
      />
    </Dialog>
  );
}
