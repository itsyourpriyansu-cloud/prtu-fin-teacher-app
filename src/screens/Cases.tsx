import {useState, type FormEvent} from 'react';
import {Avatar} from '@astryxdesign/core/Avatar';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {FileInput} from '@astryxdesign/core/FileInput';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {HStack, VStack} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {Selector} from '@astryxdesign/core/Selector';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {Text} from '@astryxdesign/core/Text';
import {TextArea} from '@astryxdesign/core/TextArea';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Token} from '@astryxdesign/core/Token';
import {ChevronRightIcon, LockClosedIcon, PlusIcon} from '@heroicons/react/24/outline';
import {CATEGORY_LABEL, getSettings, inr, tasksFor, type CaseInput} from '../domain';
import {act, derive, getDB} from '../store';
import {asFiles, BackLink, BentoKpiCard, CATEGORY_COLOR, CATEGORY_ICON, CATEGORY_PHOTO, CaseStatus, CategoryToken, date, PageTitle, photo, PhotoBanner, toDocs, useMobileLayout} from '../ui';
import type {Category, DB, Member} from '../types';

const FILTERS = [
  {key: 'all', label: 'All', badge: 'neutral'},
  {key: 'action', label: 'Needs me', badge: 'orange'},
  {key: 'open', label: 'In progress', badge: 'blue'},
  {key: 'mine', label: 'My cases', badge: 'purple'},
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
const CATEGORY_FILTER_OPTIONS = [
  {value: 'all', label: 'All categories'},
  ...CATEGORIES.map((c) => ({value: c, label: CATEGORY_LABEL[c]})),
];

export function Cases({db, me}: {db: DB; me: Member}) {
  const {byId, status} = derive(db);
  const {isPhone, isVeryNarrow, isLargeText} = useMobileLayout();
  const [filter, setFilter] = useState<Filter>('all');
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [sort, setSort] = useState<SortKey>('newest');
  const [q, setQ] = useState('');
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
    setFilter('all');
  };

  const emptyAction =
    q || category !== 'all' ? <Button label="Clear filters" variant="secondary" onClick={resetAll} />
    : filter === 'mine' ? <Button label="Raise a case" variant="primary" href="#/cases/new" />
    : filter !== 'all' ? <Button label="Show all cases" variant="secondary" onClick={() => setFilter('all')} />
    : undefined;

  return (
    <VStack gap={isPhone ? 4 : 5}>
      <PageTitle
        title="Cases"
        subtitle={`${counts.open} in progress · ${counts.closed} closed`}
        action={
          <Button
            label="New case"
            variant="primary"
            size={isPhone ? 'lg' : 'md'}
            width={isPhone ? 'full' : undefined}
            icon={<Icon icon={PlusIcon} />}
            href="#/cases/new"
          />
        }
      />

      <Grid columns={isPhone && (isVeryNarrow || isLargeText) ? 1 : 2} gap={3}>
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

      {isPhone ? (
        <VStack gap={3}>
          <TextInput label="Search cases" isLabelHidden type="search" startIcon="search" placeholder="Search applicant, title, or case #" value={q} onChange={setQ} hasClear />
          <Grid columns={isVeryNarrow || isLargeText ? 1 : 2} gap={2}>
            <Selector
              label="Category"
              value={category}
              onChange={(v) => v && setCategory(v as Category | 'all')}
              options={CATEGORY_FILTER_OPTIONS}
              presentation="adaptive"
              width="100%"
            />
            <Selector
              label="Sort by"
              value={sort}
              onChange={(v) => v && setSort(v as SortKey)}
              options={SORT_OPTIONS}
              presentation="adaptive"
              width="100%"
            />
          </Grid>
        </VStack>
      ) : (
        <>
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
                  color={isSelected ? CATEGORY_COLOR[cat] : 'default'}
                  icon={<Icon icon={CATEGORY_ICON[cat]} size="xsm" color="inherit" />}
                  onClick={() => setCategory(isSelected ? 'all' : cat)}
                  onRemove={isSelected ? () => setCategory('all') : undefined}
                />
              );
            })}
          </HStack>
        </>
      )}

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
                  align={isPhone ? 'start' : 'center'}
                  label={
                    <Text weight="semibold" textWrap="pretty">
                      {c.title}
                    </Text>
                  }
                  description={
                    isPhone ? (
                      <VStack gap={1.5}>
                        <HStack gap={2} vAlign="center" wrap="wrap">
                          <Text weight="bold" color="primary" hasTabularNumbers textWrap="nowrap">
                            {inr(c.amount)}
                          </Text>
                          <CaseStatus c={c} />
                        </HStack>
                        <HStack gap={2} vAlign="center" wrap="wrap">
                          <CategoryToken category={c.category} />
                          <Text type="supporting" color="secondary" textWrap="pretty">
                            {applicant?.name ?? 'Member'} · #{c.no} · {date(c.createdAt)}
                          </Text>
                        </HStack>
                      </VStack>
                    ) : (
                      <VStack gap={1}>
                        <HStack gap={2} vAlign="center" wrap="wrap">
                          <CategoryToken category={c.category} />
                          <Text type="supporting" color="secondary">{applicant?.name ?? 'Member'}</Text>
                        </HStack>
                        <CaseStatus c={c} />
                      </VStack>
                    )
                  }
                  startContent={
                    <Avatar
                      src={photo(CATEGORY_PHOTO[c.category])}
                      name={CATEGORY_LABEL[c.category]}
                      shape="rounded"
                      size={isPhone ? 'md' : 'lg'}
                      tooltip={false}
                    />
                  }
                  endContent={
                    isPhone ? (
                      <Icon icon={ChevronRightIcon} size="sm" color="secondary" />
                    ) : (
                      <VStack gap={0.5} hAlign="end">
                        <Text weight="semibold" hasTabularNumbers textWrap="nowrap">{inr(c.amount)}</Text>
                        <Text type="supporting" color="secondary" textWrap="nowrap">#{c.no} · {date(c.createdAt)}</Text>
                      </VStack>
                    )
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
  const {isPhone} = useMobileLayout();
  const cfg = getSettings(db);
  const st = status.get(me.id)!;
  const open = db.cases.find((c) => c.memberId === me.id && c.status !== 'closed');
  const [v, setV] = useState<Omit<CaseInput, 'docs'>>({title: '', category: 'medical', beneficiary: me.name, relation: 'Self', amount: 0, description: ''});
  const [files, setFiles] = useState<File[]>([]);
  const [er, setEr] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => {
    setV((x) => ({...x, [k]: val}));
    if (k in er) setEr((prev) => ({...prev, [k]: undefined}));
  };

  const setRelation = (rel: string) => {
    setV((x) => {
      let beneficiary = x.beneficiary;
      if (rel !== 'Self' && beneficiary === me.name) beneficiary = '';
      if (rel === 'Self' && !beneficiary.trim()) beneficiary = me.name;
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
    if (act({type: 'createCase', input: {...v, docs}}, 'Case submitted to the President & Secretary')) location.hash = `/cases/${getDB().cases[0].id}`; // reducer prepends the new case
  };

  const blocked = !st.active
    ? `Only active members can raise a case. You have ${st.streak} of ${cfg.activeAfter} continuous months paid.`
    : open ? `You already have an open case (#${open.no}). You can raise a new one once it is closed.` : '';

  return (
    <VStack gap={5}>
      <BackLink href="#/cases" label="Cases" />
      <PageTitle title="New case" subtitle="Ask the welfare fund for support" />
      {blocked ? (
        <Card padding={6}>
          <EmptyState
            icon={<Icon icon={LockClosedIcon} size="lg" />}
            title="You can't raise a case yet"
            description={blocked}
            actions={open ? <Button label={`Open case #${open.no}`} variant="secondary" href={`#/cases/${open.id}`} /> : <Button label="Pay dues" variant="primary" href="#/me" />}
          />
        </Card>
      ) : (
        <form onSubmit={submit} noValidate>
          <VStack gap={isPhone ? 4 : 5}>
            <PhotoBanner id={CATEGORY_PHOTO[v.category]} ratio={isPhone ? 16 / 7 : 3} alt={CATEGORY_LABEL[v.category]} isPriority>
              <VStack gap={0.5}>
                <Text weight="semibold" color="inherit">{CATEGORY_LABEL[v.category]}</Text>
                <Text type="supporting" color="inherit">Up to {inr(max)} available from the welfare fund</Text>
              </VStack>
            </PhotoBanner>

            {errorCount > 1 && (
              <Banner
                status="error"
                title={`Please check ${errorCount} highlighted fields`}
                description="Review the fields marked below before submitting your case."
              />
            )}

            {isPhone ? (
              <>
                <Card padding={4} elevation="low">
                  <VStack gap={4}>
                    <Heading level={2}>1. Request details</Heading>
                    <TextInput
                      label="Title"
                      htmlName="title"
                      value={v.title}
                      onChange={(x) => set('title', x)}
                      placeholder="e.g. Heart surgery for father"
                      status={err(er.title)}
                      isRequired
                    />
                    <Selector
                      label="Category"
                      value={v.category}
                      onChange={(x) => x && set('category', x as Category)}
                      options={Object.entries(CATEGORY_LABEL).map(([value, label]) => ({value, label}))}
                      presentation="adaptive"
                      width="100%"
                    />
                    <Selector
                      label="Relation to beneficiary"
                      value={v.relation}
                      onChange={(x) => x && setRelation(x)}
                      options={RELATIONS}
                      presentation="adaptive"
                      width="100%"
                    />
                    <TextInput
                      label="Beneficiary name"
                      htmlName="beneficiary"
                      value={v.beneficiary}
                      onChange={(x) => set('beneficiary', x)}
                      placeholder={v.relation === 'Self' ? me.name : `Full name of ${v.relation.toLowerCase()}`}
                      autoComplete="off"
                      status={err(er.beneficiary)}
                      isRequired
                    />
                  </VStack>
                </Card>

                <Card padding={4} elevation="low">
                  <VStack gap={4}>
                    <Heading level={2}>2. Amount &amp; reason</Heading>
                    <NumberInput
                      label="Amount requested (₹)"
                      htmlName="amount"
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
                      label="Why is help needed?"
                      htmlName="description"
                      rows={4}
                      value={v.description}
                      onChange={(x) => set('description', x)}
                      placeholder="Explain the situation, hospital or institution, and timeline."
                      description={descLen < 20 ? `${descLen} of 20 characters minimum` : `${descLen} characters`}
                      status={err(er.description)}
                      isRequired
                    />
                  </VStack>
                </Card>

                <Card padding={4} elevation="low">
                  <VStack gap={4}>
                    <Heading level={2}>3. Supporting documents</Heading>
                    <FileInput
                      label="Bills, estimates, or certificates"
                      description="Optional — attach up to 6 photos or PDF files"
                      value={files}
                      onChange={(f) => setFiles(asFiles(f))}
                      isMultiple
                      maxFiles={6}
                      accept="image/*,.pdf"
                      mode="dropzone"
                      isOptional
                    />
                  </VStack>
                </Card>

                <Banner
                  status="info"
                  title="How approval works"
                  description={`Your case goes to the President and Secretary first. Once approved, active members vote for ${cfg.pollDays} day${cfg.pollDays === 1 ? '' : 's'}; it passes when Yes is more than 50% of Yes + No votes.`}
                />

                <VStack gap={2} hAlign="stretch">
                  <Button label="Submit case" variant="primary" size="lg" width="full" type="submit" isLoading={busy} />
                  <Button label="Cancel" variant="secondary" size="lg" width="full" href="#/cases" />
                </VStack>
              </>
            ) : (
              <>
                <TextInput
                  label="Title"
                  htmlName="title"
                  value={v.title}
                  onChange={(x) => set('title', x)}
                  placeholder="e.g. Heart surgery for father"
                  status={err(er.title)}
                  isRequired
                />
                <Grid columns={{minWidth: 200}} gap={4}>
                  <Selector
                    label="Category"
                    value={v.category}
                    onChange={(x) => x && set('category', x as Category)}
                    options={Object.entries(CATEGORY_LABEL).map(([value, label]) => ({value, label}))}
                    presentation="adaptive"
                  />
                  <Selector
                    label="Relation"
                    value={v.relation}
                    onChange={(x) => x && setRelation(x)}
                    options={RELATIONS}
                    presentation="adaptive"
                  />
                </Grid>
                <TextInput
                  label="Beneficiary name"
                  htmlName="beneficiary"
                  value={v.beneficiary}
                  onChange={(x) => set('beneficiary', x)}
                  placeholder={v.relation === 'Self' ? me.name : `Full name of ${v.relation.toLowerCase()}`}
                  autoComplete="off"
                  status={err(er.beneficiary)}
                  isRequired
                />
                <NumberInput
                  label="Amount requested (₹)"
                  htmlName="amount"
                  value={v.amount || undefined}
                  onChange={(x) => set('amount', x ?? 0)}
                  min={cfg.caseMin}
                  max={max}
                  step={500}
                  isIntegerOnly
                  description={`Between ${inr(cfg.caseMin)} and ${inr(max)}: capped at ${inr(cfg.caseCap)} or the current fund balance.`}
                  status={err(er.amount)}
                  isRequired
                />
                <TextArea
                  label="Why is help needed?"
                  htmlName="description"
                  rows={4}
                  value={v.description}
                  onChange={(x) => set('description', x)}
                  placeholder="Explain the situation, hospital or institution, and timeline."
                  description={descLen < 20 ? `${descLen} of 20 characters minimum` : `${descLen} characters`}
                  status={err(er.description)}
                  isRequired
                />
                <FileInput
                  label="Supporting documents"
                  description="Estimates, bills, fee demands or certificates (up to 6 files)"
                  value={files}
                  onChange={(f) => setFiles(asFiles(f))}
                  isMultiple
                  maxFiles={6}
                  accept="image/*,.pdf"
                  mode="dropzone"
                  isOptional
                />
                <Banner
                  status="info"
                  title="How approval works"
                  description={`Your case goes to the President and Secretary first. Once approved, active members vote for ${cfg.pollDays} day${cfg.pollDays === 1 ? '' : 's'}; it passes when Yes is more than 50% of Yes + No votes.`}
                />
                <HStack gap={2} hAlign="end">
                  <Button label="Cancel" variant="secondary" size="lg" href="#/cases" />
                  <Button label="Submit case" variant="primary" size="lg" type="submit" isLoading={busy} />
                </HStack>
              </>
            )}
          </VStack>
        </form>
      )}
    </VStack>
  );
}
