import {useMemo, useState, type FormEvent} from 'react';
import {AlertDialog} from '@astryxdesign/core/AlertDialog';
import {Avatar} from '@astryxdesign/core/Avatar';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {FileInput} from '@astryxdesign/core/FileInput';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {HStack, VStack} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {RadioList, RadioListItem} from '@astryxdesign/core/RadioList';
import {Selector} from '@astryxdesign/core/Selector';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {Text} from '@astryxdesign/core/Text';
import {TextArea} from '@astryxdesign/core/TextArea';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Token} from '@astryxdesign/core/Token';
import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import {AccountLock, BasicAdd} from 'finicon';
import {CATEGORY_LABEL, getSettings, inr, lastPoll, tasksFor, type CaseInput} from '../domain';
import {act, derive, getDB} from '../store';
import {
  asFiles,
  BackLink,
  BentoKpiCard,
  caseLabel,
  caseTone,
  CATEGORY_ICON,
  CATEGORY_PHOTO,
  CaseStatus,
  CategoryToken,
  date,
  FilterChips,
  FiltersSheet,
  PageTitle,
  photo,
  PhotoBanner,
  SearchField,
  StatPair,
  StatusPill,
  StickyActions,
  SuccessState,
  toDocs,
  useMobileLayout,
  useMobileNavBar,
} from '../ui';
import type {Case, Category, DB, Member} from '../types';

const FILTERS = [
  {key: 'all', label: 'All', badge: 'neutral'},
  {key: 'action', label: 'Needs me', badge: 'orange'},
  {key: 'open', label: 'In progress', badge: 'blue'},
  {key: 'mine', label: 'My cases', badge: 'neutral'},
  {key: 'closed', label: 'Closed', badge: 'green'},
] as const;
type Filter = (typeof FILTERS)[number]['key'];
type SortKey = 'newest' | 'amount-desc' | 'amount-asc';

const SORT_OPTIONS = [
  {value: 'newest', label: 'Newest first'},
  {value: 'amount-desc', label: 'Highest amount'},
  {value: 'amount-asc', label: 'Lowest amount'},
];

const CATEGORIES = Object.keys(CATEGORY_LABEL) as Category[];
const CATEGORY_SHORT: Record<Category, string> = {
  medical: 'Medical',
  accident: 'Accident',
  death: 'Funeral',
  education: 'Education',
  marriage: 'Marriage',
  calamity: 'Calamity',
  other: 'Other',
};

function caseRowStatus(c: Case, needsMyAction: boolean): {label: string; tone: ReturnType<typeof caseTone>} {
  if (needsMyAction) {
    return {
      label: c.status === 'polling' ? 'Your vote needed' : 'Review needed',
      tone: 'warning',
    };
  }
  if (c.status === 'polling') {
    const p = lastPoll(c);
    if (p) {
      const days = Math.max(0, Math.ceil((new Date(p.endsAt).getTime() - Date.now()) / 86_400_000));
      return {
        label: days > 0 ? `Voting open · ${days}d left` : 'Voting open',
        tone: 'accent',
      };
    }
  }
  return {label: caseLabel(c), tone: caseTone(c)};
}

export function Cases({db, me}: {db: DB; me: Member}) {
  const {byId, status} = derive(db);
  const {isPhone} = useMobileLayout();
  const [filter, setFilter] = useState<Filter>('all');
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [sort, setSort] = useState<SortKey>('newest');
  const [q, setQ] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const navAddButton = useMemo(
    () =>
      isPhone ? (
        <IconButton
          label="New case"
          tooltip="New case"
          variant="secondary"
          size="md"
          icon={<Icon icon={BasicAdd} />}
          href="#/cases/new"
        />
      ) : undefined,
    [isPhone],
  );
  useMobileNavBar({trailingAction: navAddButton});

  const mineTasks = new Set(tasksFor(db, me, status.get(me.id)!).map((t) => t.href));

  const counts: Record<Filter, number> = {
    all: db.cases.length,
    action: db.cases.filter((c) => mineTasks.has(`#/cases/${c.id}`)).length,
    open: db.cases.filter((c) => c.status !== 'closed').length,
    mine: db.cases.filter((c) => c.memberId === me.id).length,
    closed: db.cases.filter((c) => c.status === 'closed').length,
  };

  const openCases = db.cases.filter((c) => c.status !== 'closed');
  const pollingCount = db.cases.filter((c) => c.status === 'polling').length;
  const completedCount = db.cases.filter((c) => c.closedAs === 'completed').length;
  const activeAsk = openCases.reduce((s, c) => s + c.amount, 0);
  const disbursedTotal = db.ledger.filter((e) => e.type === 'disbursement').reduce((s, e) => s + -e.amount, 0);

  const list = db.cases
    .filter((c) => {
      if (filter === 'action' && !mineTasks.has(`#/cases/${c.id}`)) return false;
      if (filter === 'open' && c.status === 'closed') return false;
      if (filter === 'closed' && c.status !== 'closed') return false;
      if (filter === 'mine' && c.memberId !== me.id) return false;
      if (category !== 'all' && c.category !== category) return false;
      const s = q.trim().toLowerCase();
      return !s || `${c.no} ${c.title} ${CATEGORY_LABEL[c.category]} ${byId.get(c.memberId)?.name ?? ''}`.toLowerCase().includes(s);
    })
    .slice()
    .sort((a, b) => {
      if (sort === 'amount-desc') return b.amount - a.amount;
      if (sort === 'amount-asc') return a.amount - b.amount;
      return b.createdAt.localeCompare(a.createdAt);
    });

  const resetAll = () => {
    setQ('');
    setCategory('all');
    setSort('newest');
    setFilter('all');
  };

  const hasSheetFilters = category !== 'all' || sort !== 'newest';
  const activeRemovable = [
    ...(category !== 'all'
      ? [{key: 'category', label: CATEGORY_LABEL[category], onRemove: () => setCategory('all')}]
      : []),
    ...(sort !== 'newest'
      ? [{key: 'sort', label: SORT_OPTIONS.find((s) => s.value === sort)?.label ?? sort, onRemove: () => setSort('newest')}]
      : []),
  ];

  const emptyAction =
    q || category !== 'all' ? <Button label="Clear filters" variant="secondary" onClick={resetAll} />
    : filter === 'mine' ? <Button label="Raise a case" variant="primary" href="#/cases/new" />
    : filter !== 'all' ? <Button label="Show all cases" variant="secondary" onClick={() => setFilter('all')} />
    : undefined;

  if (isPhone) {
    return (
      <VStack gap={3}>
        <PageTitle title="Cases" />

        <VStack gap={2}>
          <SearchField
            label="Search cases"
            placeholder="Search cases, names or #no"
            value={q}
            onChange={setQ}
          />
          <FilterChips
            label="Filter cases"
            options={FILTERS.map((f) => ({value: f.key, label: f.label, count: counts[f.key]}))}
            value={filter}
            onChange={(v) => setFilter(v as Filter)}
            onOpenFilters={() => setFiltersOpen(true)}
            hasActiveFilters={hasSheetFilters}
            activeRemovable={activeRemovable}
          />
        </VStack>

        <StatPair
          left={{label: 'Open requests', value: String(counts.open), sub: `${pollingCount} voting`}}
          right={{label: 'Disbursed', value: inr(disbursedTotal), sub: `${completedCount} completed`}}
        />

        {list.length ? (
          <Card variant="group" padding={0}>
            <List hasDividers>
              {list.map((c) => {
                const applicant = byId.get(c.memberId);
                const needsMyAction = mineTasks.has(`#/cases/${c.id}`);
                const stPill = caseRowStatus(c, needsMyAction);
                return (
                  <ListItem
                    key={c.id}
                    align="start"
                    startContent={
                      <Avatar
                        src={photo(CATEGORY_PHOTO[c.category])}
                        name={CATEGORY_LABEL[c.category]}
                        shape="rounded"
                        size={48}
                        tooltip={false}
                      />
                    }
                    label={
                      <Text weight="semibold" maxLines={2}>
                        {c.title}
                      </Text>
                    }
                    description={
                      <VStack gap={1.5}>
                        <HStack gap={1} vAlign="center" wrap="wrap">
                          <Text type="supporting" color="secondary" hasTabularNumbers>
                            #{c.no} ·
                          </Text>
                          <Icon icon={CATEGORY_ICON[c.category]} size="xsm" color="secondary" />
                          <Text type="supporting" color="secondary" textWrap="pretty">
                            {CATEGORY_SHORT[c.category]} · {applicant?.name ?? 'Member'}
                          </Text>
                        </HStack>
                        <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
                          <StatusPill tone={stPill.tone} label={stPill.label} isPulsing={c.status === 'polling'} />
                          <Text weight="semibold" color="primary" hasTabularNumbers textWrap="nowrap">
                            {inr(c.amount)}
                          </Text>
                        </HStack>
                      </VStack>
                    }
                    href={`#/cases/${c.id}`}
                  />
                );
              })}
            </List>
          </Card>
        ) : (
          <Card variant="group" padding={6}>
            <EmptyState
              isCompact
              title={q || category !== 'all' ? 'No matching cases' : 'No cases here'}
              description={
                q ? `No cases match "${q.trim()}".`
                : category !== 'all' ? `No ${CATEGORY_LABEL[category].toLowerCase()} cases in this tab.`
                : filter === 'action' ? 'Nothing needs your action right now.'
                : filter === 'mine' ? 'You have not raised any welfare case yet.'
                : 'Try another filter.'
              }
              actions={emptyAction}
            />
          </Card>
        )}

        <FiltersSheet
          isOpen={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          resultCount={list.length}
          hasActiveFilters={hasSheetFilters}
          onReset={() => {
            setCategory('all');
            setSort('newest');
          }}
          sections={[
            {
              key: 'category',
              label: 'Category',
              value: category,
              onChange: (v) => setCategory(v as Category | 'all'),
              options: [
                {value: 'all', label: 'All categories'},
                ...CATEGORIES.map((cat) => ({
                  value: cat,
                  label: CATEGORY_LABEL[cat],
                  icon: CATEGORY_ICON[cat],
                })),
              ],
            },
            {
              key: 'sort',
              label: 'Sort by',
              value: sort,
              onChange: (v) => setSort(v as SortKey),
              options: SORT_OPTIONS,
            },
          ]}
        />
      </VStack>
    );
  }

  return (
    <VStack gap={5}>
      <PageTitle
        title="Cases"
        subtitle={`${counts.open} in progress · ${counts.closed} closed`}
        action={
          <Button
            label="New case"
            variant="primary"
            size="md"
            icon={<Icon icon={BasicAdd} />}
            href="#/cases/new"
          />
        }
      />

      <Grid columns={2} gap={3}>
        <BentoKpiCard
          item={{
            label: 'In progress',
            value: String(counts.open),
            delta: `${pollingCount} live`,
            deltaColor: 'green',
            sub: `${inr(activeAsk)} total active ask`,
          }}
        />
        <BentoKpiCard
          item={{
            label: 'Completed',
            value: String(completedCount),
            delta: `${counts.closed} closed`,
            deltaColor: 'blue',
            sub: `${db.cases.length} total cases recorded`,
          }}
        />
      </Grid>

      <Grid columns={{minWidth: 200, max: 2}} gap={3}>
        <TextInput label="Search cases" isLabelHidden type="search" startIcon="search" placeholder="Search by applicant, title, category or #" value={q} onChange={setQ} hasClear />
        <Selector
          label="Sort cases"
          isLabelHidden
          value={sort}
          onChange={(v) => v && setSort(v as SortKey)}
          options={SORT_OPTIONS}
        />
      </Grid>

      <HStack gap={2} wrap="wrap" vAlign="center">
        <Token
          size="sm"
          label="All categories"
          color={category === 'all' ? 'blue' : 'default'}
          onClick={() => setCategory('all')}
        />
        {CATEGORIES.map((cat) => {
          const isSelected = category === cat;
          return (
            <Token
              key={cat}
              size="sm"
              label={CATEGORY_LABEL[cat]}
              color={isSelected ? 'blue' : 'default'}
              icon={<Icon icon={CATEGORY_ICON[cat]} size="xsm" color="inherit" />}
              onClick={() => setCategory(isSelected ? 'all' : cat)}
              onRemove={isSelected ? () => setCategory('all') : undefined}
            />
          );
        })}
      </HStack>

      <TabList value={filter} onChange={(v) => setFilter(v as Filter)} edge="bleed" hasDivider>
        {FILTERS.map((f) => (
          <Tab
            key={f.key}
            value={f.key}
            label={f.label}
            endContent={counts[f.key] > 0 && f.key !== 'all' ? <Badge label={String(counts[f.key])} variant={f.badge} /> : undefined}
          />
        ))}
      </TabList>
      {list.length ? (
        <Card padding={0} elevation="low">
          <List hasDividers density="spacious">
            {list.map((c) => {
              const applicant = byId.get(c.memberId);
              return (
                <ListItem
                  key={c.id}
                  align="center"
                  label={
                    <Text weight="semibold" textWrap="pretty">
                      {c.title}
                    </Text>
                  }
                  description={
                    <VStack gap={1}>
                      <HStack gap={2} vAlign="center" wrap="wrap">
                        <CategoryToken category={c.category} />
                        <Text type="supporting" color="secondary">{applicant?.name ?? 'Member'}</Text>
                      </HStack>
                      <CaseStatus c={c} />
                    </VStack>
                  }
                  startContent={
                    <Avatar
                      src={photo(CATEGORY_PHOTO[c.category])}
                      name={CATEGORY_LABEL[c.category]}
                      shape="rounded"
                      size="lg"
                      tooltip={false}
                    />
                  }
                  endContent={
                    <VStack gap={0.5} hAlign="end">
                      <Text weight="semibold" hasTabularNumbers textWrap="nowrap">{inr(c.amount)}</Text>
                      <Text type="supporting" color="secondary" textWrap="nowrap">#{c.no} · {date(c.createdAt)}</Text>
                    </VStack>
                  }
                  href={`#/cases/${c.id}`}
                />
              );
            })}
          </List>
        </Card>
      ) : (
        <Card padding={6}>
          <EmptyState
            isCompact
            title={q || category !== 'all' ? 'No matching cases' : 'No cases here'}
            description={
              q ? `No cases match "${q.trim()}".`
              : category !== 'all' ? `No ${CATEGORY_LABEL[category].toLowerCase()} cases in this tab.`
              : filter === 'action' ? 'Nothing needs your action right now.'
              : filter === 'mine' ? 'You have not raised any welfare case yet.'
              : 'Try another filter.'
            }
            actions={emptyAction}
          />
        </Card>
      )}
    </VStack>
  );
}

const RELATIONS = ['Self', 'Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Other'];
type Errors = Partial<Record<'title' | 'beneficiary' | 'amount' | 'description', string>>;
const err = (message?: string) => (message ? {type: 'error' as const, message} : undefined);

export function NewCase({db, me}: {db: DB; me: Member}) {
  const {status, balance} = derive(db);
  const {isPhone, isVeryNarrow} = useMobileLayout();
  const cfg = getSettings(db);
  const st = status.get(me.id)!;
  const open = db.cases.find((c) => c.memberId === me.id && c.status !== 'closed');
  const [v, setV] = useState<Omit<CaseInput, 'docs'>>({
    title: '',
    category: 'medical',
    beneficiary: me.name,
    relation: 'Self',
    amount: 0,
    description: '',
  });
  const [files, setFiles] = useState<File[]>([]);
  const [er, setEr] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [submitted, setSubmitted] = useState<{id: string; no: number; title: string; amount: number} | null>(null);

  const isDirty = Boolean(
    v.title.trim() ||
    v.amount > 0 ||
    v.description.trim() ||
    files.length > 0 ||
    v.relation !== 'Self' ||
    v.category !== 'medical' ||
    (v.beneficiary.trim() && v.beneficiary.trim() !== me.name),
  );

  const requestCancel = () => {
    if (submitted || !isDirty) {
      location.hash = '#/cases';
      return;
    }
    setConfirmDiscard(true);
  };

  useMobileNavBar({
    backHref: '#/cases',
    backLabel: 'Cases',
    onBack: isPhone ? requestCancel : undefined,
    inlineTitle: 'New case',
  });

  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => {
    setV((x) => ({...x, [k]: val}));
    if (k in er) setEr((prev) => ({...prev, [k]: undefined}));
  };

  const setRelation = (rel: string) => {
    setV((x) => {
      let beneficiary = x.beneficiary;
      if (rel !== 'Self' && beneficiary === me.name) beneficiary = '';
      if (rel === 'Self') beneficiary = me.name;
      return {...x, relation: rel, beneficiary};
    });
    setEr((prev) => ({...prev, beneficiary: undefined}));
  };

  const max = Math.min(cfg.caseCap, balance);
  const errorCount = Object.values(er).filter(Boolean).length;
  const descLen = v.description.trim().length;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (v.title.trim().length < 5) next.title = 'Give a short title (at least 5 characters).';
    if (v.beneficiary.trim().length < 3) next.beneficiary = 'Enter the beneficiary name.';
    if (!(v.amount >= cfg.caseMin && v.amount <= max)) next.amount = `Enter an amount between ${inr(cfg.caseMin)} and ${inr(max)}.`;
    if (v.description.trim().length < 20) next.description = 'Describe the need in at least 20 characters.';
    setEr(next);
    const first = Object.keys(next)[0];
    if (first) return document.querySelector<HTMLElement>(`form [name="${first}"]`)?.focus();
    setBusy(true);
    const docs = await toDocs(files, 'request', me.id);
    setBusy(false);
    if (act({type: 'createCase', input: {...v, docs}}, 'Case submitted to the President & Secretary')) {
      const created = getDB().cases[0]; // reducer prepends the new case
      setSubmitted({id: created.id, no: created.no, title: created.title, amount: created.amount});
    }
  };

  const blocked = !st.active
    ? `Only active members can raise a case. You have ${st.streak} of ${cfg.activeAfter} continuous months paid.`
    : open ? `You already have an open case (#${open.no}). You can raise a new one once it is closed.` : '';

  if (submitted) {
    return (
      <VStack gap={4}>
        <Card variant="group" padding={5}>
          <SuccessState
            title={`Case #${submitted.no} submitted`}
            subtitle={`${submitted.title} · ${inr(submitted.amount)} sent to the President & Secretary for review.`}
            doneLabel="Done"
            onDone={() => {
              location.hash = '#/cases';
            }}
            secondaryLabel="View case"
            secondaryHref={`#/cases/${submitted.id}`}
          />
        </Card>
      </VStack>
    );
  }

  return (
    <VStack gap={isPhone ? 4 : 5}>
      {isPhone ? (
        <VisuallyHidden>
          <Heading level={1}>New case</Heading>
        </VisuallyHidden>
      ) : (
        <>
          <BackLink href="#/cases" label="Cases" onBack={requestCancel} />
          <PageTitle title="New case" subtitle="Ask the welfare fund for support" />
        </>
      )}

      {blocked ? (
        <Card variant="group" padding={6}>
          <EmptyState
            icon={<Icon icon={AccountLock} size="lg" />}
            title="You can't raise a case yet"
            description={blocked}
            actions={
              open ? (
                <Button label={`Open case #${open.no}`} variant="secondary" href={`#/cases/${open.id}`} />
              ) : (
                <Button label="Pay dues" variant="primary" href="#/me" />
              )
            }
          />
        </Card>
      ) : (
        <form onSubmit={submit} noValidate>
          <VStack gap={isPhone ? 4 : 5}>
            {/* S05 / F-13: How it works banner FIRST */}
            <Banner
              status="info"
              title="How it works"
              description={`President & Secretary review → active members vote for ${cfg.pollDays} day${cfg.pollDays === 1 ? '' : 's'} (passes at >50% Yes) → both sanction → Treasurer disburses.`}
            />

            {!isPhone && (
              <PhotoBanner id={CATEGORY_PHOTO[v.category]} ratio={3} alt={CATEGORY_LABEL[v.category]} isPriority>
                <VStack gap={0.5}>
                  <Text weight="semibold" color="inherit">{CATEGORY_LABEL[v.category]}</Text>
                  <Text type="supporting" color="inherit">Up to {inr(max)} available from the welfare fund</Text>
                </VStack>
              </PhotoBanner>
            )}

            {errorCount > 1 && (
              <Banner
                status="error"
                title={`Please check ${errorCount} highlighted fields`}
                description="Review the fields marked below before submitting your case."
              />
            )}

            {/* Category choice tiles (7 tiles: 4+3 at 390px, all visible without horizontal scroll) */}
            <VStack gap={2}>
              <Heading level={2}>What is it for?</Heading>
              <Grid columns={{minWidth: isVeryNarrow ? 92 : 78, max: 4}} gap={2}>
                {CATEGORIES.map((cat) => {
                  const selected = v.category === cat;
                  return (
                    <ClickableCard
                      key={cat}
                      variant={selected ? 'choice-tile-selected' : 'choice-tile'}
                      padding={2}
                      label={CATEGORY_LABEL[cat]}
                      onClick={() => set('category', cat)}
                    >
                      <VStack gap={1.5} hAlign="center" vAlign="center" height="100%">
                        <Icon icon={CATEGORY_ICON[cat]} size="md" color={selected ? 'accent' : 'secondary'} />
                        <Text size="xsm" weight={selected ? 'semibold' : 'medium'} color={selected ? 'accent' : 'primary'} textWrap="nowrap">
                          {CATEGORY_SHORT[cat]}
                        </Text>
                      </VStack>
                    </ClickableCard>
                  );
                })}
              </Grid>
            </VStack>

            {/* Request details (unified single JSX tree — fixes F-36) */}
            <Card variant="group" padding={4}>
              <VStack gap={4}>
                <TextInput
                  label="Title"
                  htmlName="title"
                  value={v.title}
                  onChange={(x) => set('title', x)}
                  placeholder="e.g. Heart surgery for father"
                  status={err(er.title)}
                  isRequired
                />

                <RadioList
                  label="Who is it for?"
                  value={v.relation}
                  onChange={setRelation}
                  isRequired
                >
                  {RELATIONS.map((rel) => (
                    <RadioListItem key={rel} value={rel} label={rel} />
                  ))}
                </RadioList>

                {v.relation === 'Self' ? (
                  <Text type="supporting" color="secondary">
                    Beneficiary: {me.name} (Self)
                  </Text>
                ) : (
                  <TextInput
                    label="Beneficiary name"
                    htmlName="beneficiary"
                    value={v.beneficiary}
                    onChange={(x) => set('beneficiary', x)}
                    placeholder={`Full name of ${v.relation.toLowerCase()}`}
                    autoComplete="off"
                    status={err(er.beneficiary)}
                    isRequired
                  />
                )}
              </VStack>
            </Card>

            {/* Amount & Details */}
            <Card variant="group" padding={4}>
              <VStack gap={4}>
                <NumberInput
                  label="Amount needed (₹)"
                  htmlName="amount"
                  size={isPhone ? 'lg' : 'md'}
                  value={v.amount || undefined}
                  onChange={(x) => set('amount', x ?? 0)}
                  min={cfg.caseMin}
                  max={max}
                  step={500}
                  isIntegerOnly
                  description={`Between ${inr(cfg.caseMin)} and ${inr(max)} (capped by fund balance).`}
                  status={err(er.amount)}
                  isRequired
                />
                <TextArea
                  label="Details"
                  htmlName="description"
                  rows={4}
                  value={v.description}
                  onChange={(x) => set('description', x)}
                  placeholder="Explain the situation, hospital or institution, and timeline."
                  description={descLen < 20 ? `${descLen}/500 · at least 20 characters` : `${descLen}/500`}
                  status={err(er.description)}
                  isRequired
                />
              </VStack>
            </Card>

            {/* Documents */}
            <Card variant="group" padding={4}>
              <FileInput
                label="Documents"
                description="Optional — attach up to 6 photos or PDF files"
                value={files}
                onChange={(f) => setFiles(asFiles(f))}
                isMultiple
                maxFiles={6}
                accept="image/*,.pdf"
                mode="dropzone"
                isOptional
              />
            </Card>

            {isPhone ? (
              <StickyActions
                primary={
                  <Button
                    label="Submit case"
                    variant="primary"
                    size="lg"
                    width="full"
                    type="submit"
                    isLoading={busy}
                  />
                }
              />
            ) : (
              <HStack gap={3} wrap="wrap">
                <Button label="Submit case" variant="primary" type="submit" isLoading={busy} />
                <Button label="Cancel" variant="secondary" onClick={requestCancel} />
              </HStack>
            )}
          </VStack>
        </form>
      )}

      {/* C30 Discard confirmation when dirty (fixes F-14) */}
      <AlertDialog
        isOpen={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        title="Discard this case?"
        description="Your details won't be saved."
        actionLabel="Discard"
        cancelLabel="Keep editing"
        actionVariant="destructive"
        onAction={() => {
          setConfirmDiscard(false);
          location.hash = '#/cases';
        }}
      />
    </VStack>
  );
}
