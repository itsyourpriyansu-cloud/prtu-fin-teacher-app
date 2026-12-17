import {useEffect, useMemo, useRef, useState} from 'react';
import {AspectRatio} from '@astryxdesign/core/AspectRatio';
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
import {Token} from '@astryxdesign/core/Token';
import {useTheme} from '@astryxdesign/core/theme';
import {
  BasicCheckCircle,
  BasicCopy,
  BasicDownload,
  BasicShare1,
  TradeChevronRight,
  TradeImportArrowDown,
  TradeImportArrowUp,
} from 'finicon';
import {addMonths, CATEGORY_LABEL, inr, monthKey} from '../domain';
import {derive, toast} from '../store';
import {
  CATEGORY_PHOTO,
  date,
  DualLineChartCard,
  FilterChips,
  FiltersSheet,
  formatShortDate,
  FundCard,
  IconPlate,
  LogoMark,
  MemberAvatar,
  monthlyCashflowSeries,
  PageTitle,
  photo,
  SearchField,
  StatPair,
  StatusPill,
  TreasuryBento,
  useMobileLayout,
  useMobileNavBar,
} from '../ui';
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
  const {isPhone} = useMobileLayout();
  const [filter, setFilter] = useState<Filter>('all');
  const [period, setPeriod] = useState<Period>('all');
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all');
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(40);
  const [selected, setSelected] = useState<LedgerEntry | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const loadMoreRef = useRef<HTMLButtonElement | null>(null);

  const sum = (t: LedgerEntry['type']) => db.ledger.filter((e) => e.type === t).reduce((s, e) => s + e.amount, 0);
  const term = q.trim().toLowerCase();
  const thisMonth = monthKey();
  const threeMonthsAgo = addMonths(thisMonth, -2);

  const rows = db.ledger
    .filter((e) => {
      if (filter !== 'all' && e.type !== filter) return false;
      const entryMonth = e.month ?? e.at.slice(0, 7);
      if (selectedMonth && entryMonth !== selectedMonth) return false;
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
  const hasMore = rows.length > limit;

  // S07: infinite load (+40 on same limit state) via IntersectionObserver on phones
  useEffect(() => {
    if (!isPhone || !hasMore) return;
    const el = loadMoreRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const scrollRoot = el.closest('.astryx-layout-content');
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setLimit((cur) => cur + 40);
        }
      },
      {root: scrollRoot, rootMargin: '200px'},
    );
    io.observe(el);
    return () => io.disconnect();
  }, [isPhone, hasMore, visibleRows.length]);

  // Segregate transactions into monthly statement sections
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
    setSelectedMonth(null);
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

  const navExportButton = useMemo(
    () =>
      isPhone ? (
        <IconButton
          label="Export CSV"
          tooltip="Export CSV"
          variant="secondary"
          size="md"
          icon={<Icon icon={BasicDownload} />}
          isDisabled={rows.length === 0}
          onClick={exportCsv}
        />
      ) : undefined,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isPhone, rows.length, filter, period, modeFilter, selectedMonth, q],
  );
  useMobileNavBar({trailingAction: navExportButton});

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
  const thisMonthOut = db.ledger
    .filter((e) => e.type === 'disbursement' && e.at.slice(0, 7) === thisMonth)
    .reduce((s, e) => s + -e.amount, 0);
  const cashflow = monthlyCashflowSeries(db.ledger, 6);
  const sixMoIn = cashflow.reduce((s, x) => s + x.inflow, 0);
  const sixMoOut = cashflow.reduce((s, x) => s + x.outflow, 0);

  const rangePaidIn = rows.filter((e) => e.type === 'subscription').reduce((s, e) => s + e.amount, 0);
  const rangePaidOut = rows.filter((e) => e.type === 'disbursement').reduce((s, e) => s + -e.amount, 0);
  const hasSheetFilters = period !== 'all' || modeFilter !== 'all';
  const activeRemovable = [
    ...(selectedMonth
      ? [{
          key: 'month',
          label: `${formatMonthGroup(selectedMonth).month} ${formatMonthGroup(selectedMonth).year}`,
          onRemove: () => { setSelectedMonth(null); setLimit(40); },
        }]
      : []),
    ...(period !== 'all'
      ? [{
          key: 'period',
          label: PERIOD_OPTIONS.find((p) => p.value === period)?.label ?? period,
          onRemove: () => { setPeriod('all'); setLimit(40); },
        }]
      : []),
    ...(modeFilter !== 'all'
      ? [{
          key: 'mode',
          label: modeFilter,
          onRemove: () => { setModeFilter('all'); setLimit(40); },
        }]
      : []),
  ];

  if (isPhone) {
    return (
      <VStack gap={4}>
        <PageTitle title="Ledger" />

        {/* C05 Compact Fund Card */}
        <FundCard
          balance={balance}
          monthDelta={thisMonthIn - thisMonthOut}
          isCompact
        />

        {/* C17 Paid in / Paid out for selected range */}
        <StatPair
          left={{label: 'Paid in', value: inr(rangePaidIn)}}
          right={{label: 'Paid out', value: inr(rangePaidOut)}}
        />

        {/* C35 6-month paired bar chart (tap month to filter) */}
        <SixMonthBarsCard
          series={cashflow}
          totalIn={sixMoIn}
          totalOut={sixMoOut}
          selectedMonth={selectedMonth}
          onSelectMonth={(mk) => {
            setSelectedMonth((cur) => (cur === mk ? null : mk));
            setLimit(40);
          }}
        />

        {/* C19 Search + C18 Filter chips + FiltersSheet */}
        <VStack gap={2}>
          <SearchField
            label="Search ledger"
            placeholder="Search by name, note or UTR"
            value={q}
            onChange={(val) => { setQ(val); setLimit(40); }}
          />
          <FilterChips
            label="Filter transactions"
            options={[
              {value: 'all', label: 'All'},
              {value: 'subscription', label: 'Paid in'},
              {value: 'disbursement', label: 'Paid out'},
            ]}
            value={filter}
            onChange={(v) => { setFilter(v as Filter); setLimit(40); }}
            onOpenFilters={() => setFiltersOpen(true)}
            hasActiveFilters={hasSheetFilters}
            activeRemovable={activeRemovable}
          />
        </VStack>

        {/* Grouped monthly statement with sticky month headers */}
        {grouped.length ? (
          <VStack gap={4} hAlign="stretch">
            {grouped.map((g) => {
              const {year, month} = formatMonthGroup(g.key);
              return (
                <VStack key={g.key} gap={2}>
                  <Card variant="sticky-header" padding={2}>
                    <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
                      <Text size="xsm" weight="semibold" color="secondary" hasTabularNumbers>
                        {month.toUpperCase()} {year}
                      </Text>
                      <Text size="xsm" color="secondary" hasTabularNumbers>
                        {g.credit > 0 ? `+${inr(g.credit)}` : ''}
                        {g.credit > 0 && g.debit > 0 ? ' · ' : ''}
                        {g.debit > 0 ? `−${inr(g.debit)}` : ''}
                      </Text>
                    </HStack>
                  </Card>

                  <Card variant="group" padding={0}>
                    <List hasDividers>
                      {g.entries.map((e) => (
                        <LedgerRow
                          key={e.id}
                          db={db}
                          e={e}
                          when={formatShortDate(e.at)}
                          onSelect={() => setSelected(e)}
                        />
                      ))}
                    </List>
                  </Card>
                </VStack>
              );
            })}

            {hasMore && (
              <Button
                ref={loadMoreRef}
                variant="secondary"
                size="lg"
                width="full"
                label={`Load more (${rows.length - limit} remaining)`}
                onClick={() => setLimit((cur) => cur + 40)}
              />
            )}
          </VStack>
        ) : (
          <Card variant="group" padding={6}>
            <EmptyState
              isCompact
              title={term ? 'No matching payments' : 'No transactions in this range'}
              description={term ? 'Check the name, note or UTR.' : 'Try switching the transaction type, payment mode, or time range.'}
              actions={(term || filter !== 'all' || period !== 'all' || modeFilter !== 'all' || selectedMonth) && <Button label="Clear filters" variant="secondary" onClick={resetFilters} />}
            />
          </Card>
        )}

        {/* Collapsed Where the money went summary */}
        <Card variant="group" padding={4}>
          <Collapsible
            defaultIsOpen={false}
            trigger={
              <VStack gap={0.5}>
                <Text weight="semibold">Where the money went</Text>
                <Text type="supporting" color="secondary" hasTabularNumbers>
                  {balancePct}% reserve · {inr(paidOut)} disbursed
                </Text>
              </VStack>
            }
          >
            <VStack paddingBlockStart={3}>
              <List hasDividers>
                <ListItem label="Opening corpus" endContent={<Text weight="semibold" hasTabularNumbers>{inr(opening)}</Text>} />
                <ListItem label="Total paid in" endContent={<Text weight="semibold" color="success" hasTabularNumbers>+{inr(paidIn)}</Text>} />
                <ListItem label="Total disbursed" endContent={<Text weight="semibold" hasTabularNumbers>−{inr(paidOut)}</Text>} />
                <ListItem label="Current reserve" endContent={<Text weight="semibold" hasTabularNumbers>{inr(balance)} ({balancePct}%)</Text>} />
              </List>
            </VStack>
          </Collapsible>
        </Card>

        <FiltersSheet
          isOpen={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          resultCount={rows.length}
          hasActiveFilters={hasSheetFilters}
          onReset={() => {
            setPeriod('all');
            setModeFilter('all');
            setLimit(40);
          }}
          sections={[
            {
              key: 'period',
              label: 'Time range',
              value: period,
              onChange: (v) => { setPeriod(v as Period); setLimit(40); },
              options: PERIOD_OPTIONS,
            },
            {
              key: 'mode',
              label: 'Payment mode',
              value: modeFilter,
              onChange: (v) => { setModeFilter(v as ModeFilter); setLimit(40); },
              options: MODE_FILTER_OPTIONS,
            },
          ]}
        />

        <TransactionReceiptSheet db={db} entry={selected} onClose={() => setSelected(null)} />
      </VStack>
    );
  }

  return (
    <VStack gap={6}>
      <PageTitle
        title="Ledger"
        subtitle="Every rupee, in the open"
        action={
          <Button
            label="Export CSV"
            variant="secondary"
            size="md"
            icon={<Icon icon={BasicDownload} />}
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
      />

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
        <HStack gap={2} wrap="wrap" vAlign="center">
          <Token size="sm" label="All time" color={period === 'all' ? 'blue' : 'default'} onClick={() => { setPeriod('all'); setLimit(40); }} />
          <Token size="sm" label="This month" color={period === 'month' ? 'blue' : 'default'} onClick={() => { setPeriod('month'); setLimit(40); }} />
          <Token size="sm" label="Last 3 months" color={period === 'quarter' ? 'blue' : 'default'} onClick={() => { setPeriod('quarter'); setLimit(40); }} />
          <Divider orientation="vertical" />
          {(['UPI', 'IMPS', 'Bank transfer'] as const).map((m) => {
            const active = modeFilter === m;
            return (
              <Token
                key={m}
                size="sm"
                label={m}
                color={active ? 'blue' : 'default'}
                onClick={() => { setModeFilter(active ? 'all' : m); setLimit(40); }}
                onRemove={active ? () => { setModeFilter('all'); setLimit(40); } : undefined}
              />
            );
          })}
        </HStack>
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
                          icon={<Icon icon={TradeImportArrowDown} size="xsm" color="inherit" />}
                          label={`+${inr(g.credit)}`}
                        />
                      )}
                      {g.debit > 0 && (
                        <Token
                          size="sm"
                          color="gray"
                          icon={<Icon icon={TradeImportArrowUp} size="xsm" color="inherit" />}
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

          {hasMore && (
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

/** C35 Last 6 months paired bar chart (in = success, out = neutral); tappable months filter the list. */
function SixMonthBarsCard({
  series,
  totalIn,
  totalOut,
  selectedMonth,
  onSelectMonth,
}: {
  series: {key: string; label: string; inflow: number; outflow: number}[];
  totalIn: number;
  totalOut: number;
  selectedMonth: string | null;
  onSelectMonth: (monthKey: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const {token, mode} = useTheme();
  const sig = series.map((s) => `${s.key}:${s.inflow}:${s.outflow}`).join('|');
  const summaryText = `${inr(totalIn)} in · ${inr(totalOut)} out since ${series[0]?.label ?? ''}`;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !series.length) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 360;
    const H = 96;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const maxVal = Math.max(1000, ...series.map((s) => Math.max(s.inflow, s.outflow)));
    const green = token('--color-success') || '#34C759';
    const neutral = mode === 'dark' ? 'rgba(174, 174, 178, 0.55)' : 'rgba(94, 94, 99, 0.35)';
    const dimGreen = mode === 'dark' ? 'rgba(48, 209, 88, 0.32)' : 'rgba(52, 199, 89, 0.28)';
    const dimNeutral = mode === 'dark' ? 'rgba(174, 174, 178, 0.20)' : 'rgba(94, 94, 99, 0.16)';

    const colW = W / series.length;
    const barW = Math.min(14, Math.floor((colW - 14) / 2));
    const padT = 8;
    const padB = 6;
    const plotH = H - padT - padB;

    series.forEach((s, i) => {
      const cx = colW * i + colW / 2;
      const active = !selectedMonth || selectedMonth === s.key;
      const inH = s.inflow > 0 ? Math.max(6, (s.inflow / maxVal) * plotH) : 3;
      const outH = s.outflow > 0 ? Math.max(6, (s.outflow / maxVal) * plotH) : 3;

      ctx.fillStyle = active ? green : dimGreen;
      ctx.beginPath();
      ctx.roundRect(cx - barW - 2, H - padB - inH, barW, inH, 4);
      ctx.fill();

      ctx.fillStyle = active ? neutral : dimNeutral;
      ctx.beginPath();
      ctx.roundRect(cx + 2, H - padB - outH, barW, outH, 4);
      ctx.fill();
    });
  }, [sig, series, selectedMonth, token, mode]);

  return (
    <Card variant="group" padding={4}>
      <VStack gap={3}>
        <VStack gap={0.5}>
          <HStack gap={2} vAlign="center" hAlign="between">
            <Text weight="semibold">Last 6 months</Text>
            {selectedMonth && (
              <Button
                label="All months"
                variant="section-link"
                size="sm"
                onClick={() => onSelectMonth(selectedMonth)}
              />
            )}
          </HStack>
          <Text id="ledger-6m-summary" type="supporting" color="secondary" hasTabularNumbers>
            {summaryText}
          </Text>
        </VStack>

        <AspectRatio ratio={360 / 96} fit="contain">
          <canvas
            ref={canvasRef}
            width={360}
            height={96}
            role="img"
            aria-label={`Last 6 months cashflow: ${summaryText}`}
            aria-describedby="ledger-6m-summary"
          />
        </AspectRatio>

        <Grid columns={series.length} gap={0.5}>
          {series.map((s) => {
            const isSelected = selectedMonth === s.key;
            const shortMo = s.label.slice(0, 3);
            return (
              <Button
                key={s.key}
                label={`${shortMo}: ${inr(s.inflow)} in, ${inr(s.outflow)} out`}
                variant={isSelected ? 'primary' : 'ghost'}
                size="sm"
                width="full"
                aria-pressed={isSelected}
                onClick={() => onSelectMonth(s.key)}
              >
                <Text size="2xs" weight={isSelected ? 'semibold' : 'medium'} color="inherit" textWrap="nowrap">
                  {shortMo}
                </Text>
              </Button>
            );
          })}
        </Grid>
      </VStack>
    </Card>
  );
}

/** C10 Transaction row: 40px semantic icon plate, 2-line plain subtitle, right-aligned signed amount + date. */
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
  const isOut = e.amount < 0;
  const mode = detectPaymentMode(e);

  if (isPhone) {
    const phoneTitle = isOut && c ? `Case #${c.no} · ${CATEGORY_LABEL[c.category]}` : name;
    const noteHasMode = e.note.toLowerCase().includes(mode.toLowerCase());
    const phoneSub = isOut
      ? `To ${name} · ${mode}`
      : e.type === 'opening'
        ? `Opening corpus · ${mode}`
        : noteHasMode
          ? e.note
          : `${e.note} · ${mode}`;
    return (
      <ListItem
        align="center"
        startContent={
          <IconPlate
            icon={isOut ? TradeImportArrowUp : TradeImportArrowDown}
            tone={isOut ? 'neutral' : 'success'}
            shape="circle"
            size={40}
          />
        }
        label={<Text weight="semibold" textWrap="pretty">{phoneTitle}</Text>}
        description={
          <Text type="supporting" color="secondary" textWrap="pretty">
            {phoneSub}
          </Text>
        }
        endContent={
          <VStack gap={0.5} hAlign="end">
            <Text weight="semibold" color={isOut ? 'primary' : 'success'} hasTabularNumbers textWrap="nowrap">
              {isOut ? '−' : '+'}{inr(Math.abs(e.amount))}
            </Text>
            <Text size="xsm" color="secondary" textWrap="nowrap">
              {when}
            </Text>
          </VStack>
        }
        onClick={onSelect}
        href={!onSelect && isLinked ? (e.caseId ? `#/cases/${e.caseId}` : e.memberId ? `#/members/${e.memberId}` : undefined) : undefined}
      />
    );
  }

  const start = c
    ? <Avatar src={photo(CATEGORY_PHOTO[c.category])} name={c.title} shape="rounded" size="md" tooltip={false} />
    : e.memberId ? <MemberAvatar id={e.memberId} name={name} size="md" tooltip={false} /> : <LogoMark size={36} />;
  const titleText = c ? `${name} · Case #${c.no}` : name;

  return (
    <ListItem
      align="center"
      label={<Text weight="semibold" textWrap="pretty">{titleText}</Text>}
      description={
        <Text type="supporting" color="secondary" textWrap="nowrap">
          {when} · {mode}
        </Text>
      }
      startContent={start}
      endContent={
        <VStack gap={0.5} hAlign="end">
          <HStack gap={1} vAlign="center">
            <Icon icon={isOut ? TradeImportArrowUp : TradeImportArrowDown} size="xsm" color={isOut ? 'secondary' : 'success'} />
            <Text weight="bold" color={isOut ? 'primary' : 'success'} hasTabularNumbers textWrap="nowrap">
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

/** C25 Transaction Receipt sheet (tap any ledger row). */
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
      toast({text: 'UTR copied', tone: 'info', uniqueId: `copy-${entry.id}`});
    } catch {
      toast({text: `Reference: ${entry.ref}`, tone: 'info', uniqueId: `copy-${entry.id}`});
    }
  };

  const shareReceipt = async () => {
    const amountStr = `${isOut ? '−' : '+'}${inr(Math.abs(entry.amount))}`;
    const summary = `PRTU Welfare receipt: ${amountStr} · ${member?.name ?? 'PRTU Welfare Fund'} · ${mode}${entry.ref ? ` · UTR ${entry.ref}` : ''} · ${fullTimestamp}`;
    if (typeof navigator !== 'undefined' && 'share' in navigator && typeof navigator.share === 'function') {
      try {
        await navigator.share({title: 'PRTU Welfare Receipt', text: summary});
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(summary);
      toast({text: 'Receipt copied to clipboard', tone: 'info', uniqueId: `share-${entry.id}`});
    } catch {
      toast({text: summary, tone: 'info', uniqueId: `share-${entry.id}`});
    }
  };

  if (isPhone) {
    return (
      <BottomSheet
        isOpen
        onOpenChange={(o) => !o && onClose()}
        label="Transaction receipt"
        purpose="info"
        height="hug"
        padding={isVeryNarrow ? 3 : 4}
      >
        <VStack gap={4} paddingBlockEnd={2}>
          <VStack gap={2} hAlign="center" paddingBlockStart={1}>
            <IconPlate
              icon={isOut ? TradeImportArrowUp : TradeImportArrowDown}
              tone={isOut ? 'neutral' : 'success'}
              shape="circle"
              size={56}
            />
            <Text
              type="display-1"
              weight="semibold"
              color={isOut ? 'primary' : 'success'}
              hasTabularNumbers
              textWrap="nowrap"
            >
              {isOut ? '−' : '+'}{inr(Math.abs(entry.amount))}
            </Text>
            <HStack gap={2} vAlign="center" wrap="wrap" hAlign="center">
              <StatusPill label="Completed" tone="success" />
              <Text size="xsm" color="secondary">{fullTimestamp}</Text>
            </HStack>
          </VStack>

          <Card variant="muted" padding={0}>
            <List hasDividers>
              <ListItem
                label={isOut ? 'To' : 'From'}
                description={member ? `${member.name} · ${member.district}` : 'PRTU Welfare Fund'}
                endContent={member ? <Icon icon={TradeChevronRight} size="sm" color="secondary" /> : undefined}
                href={member ? `#/members/${member.id}` : undefined}
                onClick={member ? onClose : undefined}
              />
              {kase && (
                <ListItem
                  label="Welfare case"
                  description={`#${kase.no} · ${kase.title}`}
                  endContent={<Icon icon={TradeChevronRight} size="sm" color="secondary" />}
                  href={`#/cases/${kase.id}`}
                  onClick={onClose}
                />
              )}
              <ListItem label="For" description={entry.note} />
              <ListItem label="Method" description={mode} />
              <ListItem
                label="UTR / Reference"
                description={entry.ref ?? 'Verified ledger entry'}
                endContent={
                  entry.ref ? (
                    <IconButton
                      label="Copy UTR"
                      tooltip="Copy UTR"
                      variant="ghost"
                      size="md"
                      icon={<Icon icon={BasicCopy} />}
                      onClick={copyRef}
                    />
                  ) : undefined
                }
              />
              {recorder && <ListItem label="Recorded by" description={recorder.name} />}
            </List>
          </Card>

          <Button
            label="Share receipt"
            variant="secondary"
            size="lg"
            width="full"
            icon={<Icon icon={BasicShare1} />}
            onClick={shareReceipt}
          />
        </VStack>
      </BottomSheet>
    );
  }

  const receiptBody = (
    <VStack gap={4}>
      <Card variant={isOut ? 'muted' : 'green'} padding={5}>
        <VStack gap={2} hAlign="center">
          <Icon icon={BasicCheckCircle} size="lg" color={isOut ? 'secondary' : 'success'} />
          <Text type="supporting" color="secondary">
            {isOut ? 'Welfare support disbursed' : entry.type === 'opening' ? 'Opening corpus verified' : 'Subscription received'}
          </Text>
          <Text type="display-2" weight="bold" hasTabularNumbers>
            {isOut ? '−' : '+'}{inr(Math.abs(entry.amount))}
          </Text>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <StatusPill label="Completed" tone="success" />
            <Text type="supporting" color="secondary">{mode} · {fullTimestamp}</Text>
          </HStack>
        </VStack>
      </Card>

      <Card padding={4}>
        <MetadataList label={{position: 'start'}}>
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
                  icon={<Icon icon={BasicCopy} />}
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
