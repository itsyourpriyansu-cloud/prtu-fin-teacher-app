import {useEffect, useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Card, type CardVariant} from '@astryxdesign/core/Card';
import {CheckboxList, CheckboxListItem} from '@astryxdesign/core/CheckboxList';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Divider} from '@astryxdesign/core/Divider';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon, type IconType} from '@astryxdesign/core/Icon';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Selector} from '@astryxdesign/core/Selector';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Token} from '@astryxdesign/core/Token';
import {Tooltip} from '@astryxdesign/core/Tooltip';
import {MediaTheme} from '@astryxdesign/core/theme';
import {
  AccountAlertCircle,
  AccountCalendar,
  AccountClock,
  AccountQrcode,
  AccountUserPlus,
  AccountWallet1,
  BasicCheck,
  BasicIphone1,
  CommunityBook,
  CurrencyRupee,
  TradeChevronRight,
} from 'finicon';
import {DEMO_OTP, formatPhone} from '../demoConfig';
import {ACTIVE_AFTER, addMonths, FEE, getSettings, inr, monthKey, monthLabel, ROLE_LABEL, type MemberStatus} from '../domain';
import {act, derive} from '../store';
import {ActionSheet, BackLink, CaseStatus, MemberAvatar, PageTitle, RoleToken, useMobileLayout} from '../ui';
import type {DB, Member, Role} from '../types';

const OFFICIALS: Role[] = ['admin', 'president', 'secretary', 'treasurer', 'committee'];
const ROLE_OPTIONS = Object.entries(ROLE_LABEL).map(([value, label]) => ({value, label}));
const ROLE_FILTER_OPTIONS = [
  {value: 'all', label: 'All roles'},
  {value: 'officials', label: 'Office bearers'},
  ...OFFICIALS.map((r) => ({value: r, label: ROLE_LABEL[r]})),
];
const BLANK = {name: '', phone: '', school: '', district: '', role: 'member' as Role};
type AddMemberErrors = Partial<Record<'name' | 'phone' | 'school' | 'district', string>>;
const errStatus = (message?: string) => (message ? {type: 'error' as const, message} : undefined);
type RoleFilter = 'all' | 'officials' | Role;

export function Members({db, me}: {db: DB; me: Member}) {
  const {status} = derive(db);
  const {isPhone, isVeryNarrow} = useMobileLayout();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [adding, setAdding] = useState(false);
  const [v, setV] = useState(BLANK);
  const [er, setEr] = useState<AddMemberErrors>({});
  const active = [...status.values()].filter((s) => s.active).length;
  const list = db.members.filter((m) => {
    const st = status.get(m.id)!;
    if (filter === 'active' && !st.active) return false;
    if (filter === 'inactive' && st.active) return false;
    if (roleFilter === 'officials' && m.role === 'member') return false;
    if (roleFilter !== 'all' && roleFilter !== 'officials' && m.role !== roleFilter) return false;
    const s = q.trim().toLowerCase();
    return !s || `${m.name} ${m.phone} ${m.school} ${m.district} ${ROLE_LABEL[m.role]}`.toLowerCase().includes(s);
  });

  const resetFilters = () => {
    setQ('');
    setFilter('all');
    setRoleFilter('all');
  };

  const setField = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => {
    setV((prev) => ({...prev, [k]: val}));
    if (k in er) setEr((prev) => ({...prev, [k]: undefined}));
  };

  const submitAddMember = () => {
    const next: AddMemberErrors = {};
    if (v.name.trim().length < 3) next.name = 'Enter the full name (at least 3 characters).';
    if (!/^[6-9]\d{9}$/.test(v.phone)) next.phone = 'Enter a valid 10-digit mobile number starting with 6–9.';
    else if (db.members.some((m) => m.phone === v.phone)) next.phone = 'A member with this mobile number already exists.';
    if (!v.school.trim()) next.school = 'Enter the school name.';
    if (!v.district.trim()) next.district = 'Enter the district.';
    setEr(next);
    if (Object.keys(next).length > 0) return false;
    return act(
      {type: 'addMember', member: v},
      `${v.name.trim()} added (${formatPhone(v.phone)}) — sign in with OTP ${DEMO_OTP}`,
    );
  };

  return (
    <VStack gap={isPhone ? 4 : 5}>
      <PageTitle
        title="Members"
        subtitle={`${active} active of ${db.members.length}`}
        action={me.role === 'admin' && <Button label="Add member" variant="primary" size={isPhone ? 'lg' : 'md'} width={isPhone ? 'full' : undefined} icon={<Icon icon={AccountUserPlus} />} onClick={() => { setV(BLANK); setEr({}); setAdding(true); }} />}
      />
      <TextInput label="Search members" isLabelHidden type="search" startIcon="search" placeholder="Search name, phone, school, or district" value={q} onChange={setQ} hasClear />
      <SegmentedControl label="Filter members" value={filter} onChange={(x) => setFilter(x as typeof filter)} layout="fill">
        <SegmentedControlItem value="all" label={isVeryNarrow ? `All (${db.members.length})` : `All ${db.members.length}`} />
        <SegmentedControlItem value="active" label={isVeryNarrow ? `Active (${active})` : `Active ${active}`} />
        <SegmentedControlItem value="inactive" label={isVeryNarrow ? `Other (${db.members.length - active})` : `Inactive ${db.members.length - active}`} />
      </SegmentedControl>
      {isPhone ? (
        <Selector
          label="Filter by role"
          value={roleFilter}
          onChange={(x) => x && setRoleFilter(x as RoleFilter)}
          options={ROLE_FILTER_OPTIONS}
          presentation="adaptive"
          width="100%"
        />
      ) : (
        <HStack gap={2} wrap="wrap" vAlign="center">
          <Token size="sm" label="All roles" color={roleFilter === 'all' ? 'blue' : 'default'} onClick={() => setRoleFilter('all')} />
          <Token size="sm" label="Officials" color={roleFilter === 'officials' ? 'blue' : 'default'} onClick={() => setRoleFilter(roleFilter === 'officials' ? 'all' : 'officials')} />
          {OFFICIALS.map((r) => {
            const isSelected = roleFilter === r;
            return (
              <Token
                key={r}
                size="sm"
                label={ROLE_LABEL[r]}
                color={isSelected ? 'blue' : 'default'}
                onClick={() => setRoleFilter(isSelected ? 'all' : r)}
                onRemove={isSelected ? () => setRoleFilter('all') : undefined}
              />
            );
          })}
        </HStack>
      )}
      {list.length ? (
        <Card padding={0} elevation="low">
          <List hasDividers density={isPhone ? 'spacious' : undefined}>
            {list.map((m) => {
              const st = status.get(m.id)!;
              return (
                <ListItem
                  key={m.id}
                  align={isPhone ? 'start' : 'center'}
                  label={
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <Text weight="semibold">{m.name}</Text>
                      {m.role !== 'member' && <RoleToken role={m.role} />}
                    </HStack>
                  }
                  description={
                    isPhone ? (
                      <VStack gap={1}>
                        <Text type="supporting" color="secondary" textWrap="pretty">
                          {m.district} · {st.streak} mo streak
                        </Text>
                        <HStack gap={2} vAlign="center" wrap="wrap">
                          <ActiveTag isActive={st.active} />
                          {st.dues.length > 0 && <Token size="sm" color="orange" label={`${st.dues.length} due`} />}
                        </HStack>
                      </VStack>
                    ) : (
                      `${m.district} · ${st.streak} mo streak`
                    )
                  }
                  startContent={<MemberAvatar id={m.id} name={m.name} size="md" tooltip={false} />}
                  endContent={
                    isPhone ? (
                      <Icon icon={TradeChevronRight} size="sm" color="secondary" />
                    ) : (
                      <HStack gap={2} vAlign="center">
                        {st.dues.length > 0 && <Token size="sm" color="orange" label={`${st.dues.length} due`} />}
                        <ActiveTag isActive={st.active} />
                      </HStack>
                    )
                  }
                  href={`#/members/${m.id}`}
                />
              );
            })}
          </List>
        </Card>
      ) : (
        <Card padding={6}>
          <EmptyState
            isCompact
            title="No members found"
            description="Try a different search term or status filter."
            actions={<Button label="Reset filters" variant="secondary" onClick={resetFilters} />}
          />
        </Card>
      )}

      <ActionSheet
        isOpen={adding}
        title="Add member"
        subtitle="First subscription is due this month."
        submitLabel="Add member"
        width={520}
        bottomSheetHeight="hug"
        onClose={() => setAdding(false)}
        onSubmit={submitAddMember}
      >
        <TextInput label="Full name" value={v.name} onChange={(x) => setField('name', x)} autoComplete="off" status={errStatus(er.name)} isRequired />
        <TextInput
          label="Mobile number"
          type="tel"
          inputMode="numeric"
          value={v.phone}
          onChange={(x) => setField('phone', x.replace(/\D/g, '').slice(0, 10))}
          placeholder="10-digit mobile"
          description="10-digit Indian mobile number starting with 6–9"
          status={errStatus(er.phone)}
          isRequired
        />
        <Grid columns={{minWidth: 160}} gap={4}>
          <TextInput label="School" value={v.school} onChange={(x) => setField('school', x)} status={errStatus(er.school)} isRequired />
          <TextInput label="District" value={v.district} onChange={(x) => setField('district', x)} status={errStatus(er.district)} isRequired />
        </Grid>
        <Selector label="Role" value={v.role} onChange={(x) => x && setField('role', x as Role)} options={ROLE_OPTIONS} />
      </ActionSheet>
    </VStack>
  );
}

export function ActiveTag({isActive}: {isActive: boolean}) {
  return (
    <HStack gap={1.5} vAlign="center">
      <StatusDot variant={isActive ? 'success' : 'neutral'} label={isActive ? 'Active' : 'Non-active'} />
      <Text type="supporting" color="secondary" textWrap="nowrap">{isActive ? 'Active' : 'Non-active'}</Text>
    </HStack>
  );
}

function ProfileMetaTile({
  icon,
  iconColor,
  tileVariant,
  label,
  value,
  isTabular,
}: {
  icon: IconType;
  iconColor: 'accent' | 'success' | 'secondary';
  tileVariant: CardVariant;
  label: string;
  value: string;
  isTabular?: boolean;
}) {
  return (
    <Card variant="muted" padding={3}>
      <HStack gap={3} vAlign="center">
        <Card variant={tileVariant} width={34} height={34} padding={0}>
          <HStack width="100%" height="100%" hAlign="center" vAlign="center">
            <Icon icon={icon} size="sm" color={iconColor} />
          </HStack>
        </Card>
        <StackItem size="fill">
          <VStack gap={0}>
            <Text type="supporting" color="secondary" textWrap="nowrap">{label}</Text>
            <Text weight="semibold" hasTabularNumbers={isTabular} textWrap="nowrap">{value}</Text>
          </VStack>
        </StackItem>
      </HStack>
    </Card>
  );
}

/** Avatar, name, role, workplace, and segregated key facts shared by MemberDetail and Me. */
export function ProfileHeader({
  m,
  phone,
  contributed,
  joinedLabel,
}: {
  m: Member;
  phone?: string;
  contributed?: string;
  joinedLabel: string;
}) {
  const {isPhone, isCompact, isVeryNarrow, isLargeText} = useMobileLayout();
  const singleCol = isVeryNarrow || isLargeText;

  const phoneTile = phone ? (
    <ProfileMetaTile
      icon={BasicIphone1}
      iconColor="accent"
      tileVariant="blue"
      label="Mobile"
      value={phone}
      isTabular
    />
  ) : null;

  const contribTile = contributed ? (
    <ProfileMetaTile
      icon={CurrencyRupee}
      iconColor="success"
      tileVariant="green"
      label="Contributed"
      value={contributed}
      isTabular
    />
  ) : null;

  const joinedTile = (
    <ProfileMetaTile
      icon={AccountCalendar}
      iconColor="secondary"
      tileVariant="default"
      label="Member since"
      value={joinedLabel}
    />
  );

  const secondaryCount = (contribTile ? 1 : 0) + 1;
  const totalCount = (phoneTile ? 1 : 0) + secondaryCount;

  return (
    <Card padding={isPhone ? 4 : 5} elevation="low">
      <VStack gap={4}>
        <HStack gap={isPhone ? 3 : 4} vAlign={isPhone ? 'start' : 'center'}>
          <MemberAvatar id={m.id} name={m.name} size={isCompact ? 60 : 72} tooltip={false} />
          <StackItem size="fill">
            <VStack gap={1.5}>
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Heading level={1} textWrap="balance">{m.name}</Heading>
                <RoleToken role={m.role} />
              </HStack>
              <HStack gap={3} vAlign="center" wrap="wrap">
                <HStack gap={1} vAlign="center">
                  <Icon icon={CommunityBook} size="sm" color="secondary" />
                  <Text type="supporting" color="secondary" textWrap="pretty">{m.school}</Text>
                </HStack>
                <HStack gap={1} vAlign="center">
                  <Icon icon={CommunityBook} size="sm" color="secondary" />
                  <Text type="supporting" color="secondary" textWrap="nowrap">{m.district}</Text>
                </HStack>
              </HStack>
            </VStack>
          </StackItem>
        </HStack>

        <Divider />

        {isPhone ? (
          <VStack gap={2}>
            {phoneTile}
            <Grid columns={singleCol ? 1 : secondaryCount} gap={2}>
              {contribTile}
              {joinedTile}
            </Grid>
          </VStack>
        ) : (
          <Grid columns={totalCount} gap={3}>
            {phoneTile}
            {contribTile}
            {joinedTile}
          </Grid>
        )}
      </VStack>
    </Card>
  );
}

export function MemberDetail({db, me, id}: {db: DB; me: Member; id: string}) {
  const {status, byId} = derive(db);
  const {isPhone} = useMobileLayout();
  const cfg = getSettings(db);
  const m = byId.get(id);
  const [paying, setPaying] = useState(false);
  if (!m) {
    return (
      <VStack gap={5}>
        <BackLink href="#/members" label="Members" />
        <EmptyState headingLevel={1} title="This member doesn't exist" actions={<Button label="Back to members" variant="secondary" href="#/members" />} />
      </VStack>
    );
  }
  const st = status.get(m.id)!;
  const official = OFFICIALS.includes(me.role);
  const canCollect = me.role === 'treasurer' || me.role === 'admin';
  const cases = db.cases.filter((c) => c.memberId === m.id);
  const paidTotal = db.ledger
    .filter((e) => e.type === 'subscription' && e.memberId === m.id)
    .reduce((s, e) => s + e.amount, 0);

  return (
    <VStack gap={isPhone ? 5 : 6}>
      <BackLink href="#/members" label="Members" />
      <ProfileHeader
        m={m}
        phone={official ? formatPhone(m.phone) : undefined}
        contributed={inr(paidTotal)}
        joinedLabel={monthLabel(m.joined)}
      />
      <MembershipCard
        st={st}
        joined={m.joined}
        activeAfter={cfg.activeAfter}
        fee={cfg.fee}
        onPay={canCollect && st.dues.length > 0 ? () => setPaying(true) : undefined}
      />
      {canCollect && st.dues.length > 0 && (
        <Card variant="orange" padding={isPhone ? 4 : 5} elevation="low">
          {isPhone ? (
            <VStack gap={3} hAlign="stretch">
              <VStack gap={0.5}>
                <Text type="supporting" color="secondary">Subscription dues</Text>
                <Text type="display-3" weight="semibold" hasTabularNumbers>{inr(st.dues.length * cfg.fee)}</Text>
                <Text type="supporting" color="secondary">{st.dues.length} month{st.dues.length > 1 ? 's' : ''} unpaid</Text>
              </VStack>
              <Button label="Record payment" variant="primary" size="lg" width="full" icon={<Icon icon={AccountWallet1} />} onClick={() => setPaying(true)} />
            </VStack>
          ) : (
            <HStack gap={4} vAlign="center" wrap="wrap">
              <StackItem size="fill">
                <VStack gap={0.5}>
                  <Text type="supporting" color="secondary">Subscription dues</Text>
                  <Text type="display-3" weight="semibold" hasTabularNumbers>{inr(st.dues.length * cfg.fee)}</Text>
                  <Text type="supporting" color="secondary">{st.dues.length} month{st.dues.length > 1 ? 's' : ''} unpaid</Text>
                </VStack>
              </StackItem>
              <Button label="Record payment" variant="primary" size="lg" icon={<Icon icon={AccountWallet1} />} onClick={() => setPaying(true)} />
            </HStack>
          )}
        </Card>
      )}
      {me.role === 'admin' && m.id !== me.id && (
        <Card padding={5}>
          <Selector
            label="Role"
            description="Controls which approvals, disbursements, or committee actions this member can perform."
            value={m.role}
            onChange={(x) => {
              if (!x || x === m.role) return;
              const prevRole = m.role;
              const nextRole = x as Role;
              act(
                {type: 'setRole', memberId: m.id, role: nextRole},
                {
                  text: `${m.name} is now ${ROLE_LABEL[nextRole]}`,
                  tone: 'success',
                  uniqueId: `role-${m.id}`,
                  action: {
                    label: 'Undo',
                    onClick: () =>
                      act(
                        {type: 'setRole', memberId: m.id, role: prevRole},
                        {text: `Role reverted to ${ROLE_LABEL[prevRole]}`, tone: 'info', uniqueId: `role-${m.id}`},
                      ),
                  },
                },
              );
            }}
            options={ROLE_OPTIONS}
          />
        </Card>
      )}
      {cases.length > 0 && (
        <VStack gap={3}>
          <Heading level={2}>Cases</Heading>
          <CaseRows cases={cases} />
        </VStack>
      )}
      <PaySheet isOpen={paying} onClose={() => setPaying(false)} member={m} dues={st.dues} fee={cfg.fee} />
    </VStack>
  );
}

export function CaseRows({cases}: {cases: DB['cases']}) {
  const {isPhone} = useMobileLayout();
  return (
    <Card padding={0}>
      <List hasDividers density={isPhone ? 'spacious' : undefined}>
        {cases.map((c) => (
          <ListItem
            key={c.id}
            align={isPhone ? 'start' : 'center'}
            label={<Text weight="semibold" textWrap="pretty">{c.title}</Text>}
            description={
              isPhone ? (
                <VStack gap={1}>
                  <Text type="supporting" color="secondary" hasTabularNumbers>
                    #{c.no} · {inr(c.amount)}
                  </Text>
                  <CaseStatus c={c} />
                </VStack>
              ) : (
                `#${c.no} · ${inr(c.amount)}`
              )
            }
            endContent={isPhone ? <Icon icon={TradeChevronRight} size="sm" color="secondary" /> : <CaseStatus c={c} />}
            href={`#/cases/${c.id}`}
          />
        ))}
      </List>
    </Card>
  );
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const LEGEND_SCALE: CardVariant[] = ['contrib-empty', 'contrib-l1', 'contrib-l2', 'contrib-l3', 'contrib-l4'];

type HeatmapCell = {
  key: string;
  label: string;
  status: 'paid' | 'due' | 'missed' | 'na' | 'future';
  variant: CardVariant;
  streakAt: number;
  tooltip: string;
};

function paidVariantForStreak(streak: number): CardVariant {
  if (streak >= 12) return 'contrib-l4';
  if (streak >= 6) return 'contrib-l3';
  if (streak >= 3) return 'contrib-l2';
  return 'contrib-l1';
}

function mobileTileVariant(status: HeatmapCell['status']): CardVariant {
  if (status === 'paid') return 'month-tile-paid';
  if (status === 'due') return 'month-tile-due';
  if (status === 'missed') return 'month-tile-missed';
  return 'month-tile-empty';
}

/** C05 Signature PRTU Membership Card (dark wallet card for Me & MemberDetail). */
export function MemberSignatureCard({
  member,
  st,
  showQr,
  onToggleQr,
}: {
  member: Member;
  st: MemberStatus;
  showQr?: boolean;
  onToggleQr?: () => void;
}) {
  const [internalQr, setInternalQr] = useState(false);
  const isQr = showQr ?? internalQr;
  const toggleQr = onToggleQr ?? (() => setInternalQr((x) => !x));

  const currentYear = Number(monthKey().slice(0, 4));
  const paidThisYear = MONTHS_SHORT.reduce(
    (n, _, idx) => n + (st.paid.has(`${currentYear}-${String(idx + 1).padStart(2, '0')}`) ? 1 : 0),
    0,
  );
  const memberCode = `PRTU-${member.id.replace(/^m/i, '').padStart(4, '0')}`;
  const statusLabel = st.active ? 'Active' : st.dues.length > 0 ? 'Due' : 'Inactive';
  const statusVariant = st.active ? 'success' : st.dues.length > 0 ? 'warning' : 'neutral';

  return (
    <Card
      variant="signature"
      padding={5}
      aria-label={`Membership card: ${member.name}, ${statusLabel}, ${paidThisYear} of 12 months paid in ${currentYear}`}
    >
      <MediaTheme mode="dark">
        {isQr ? (
          <VStack gap={3} hAlign="center">
            <HStack width="100%" vAlign="center" hAlign="between">
              <Text size="xsm" weight="semibold" color="secondary">PRTU MEMBER QR</Text>
              <Button label="Show card" variant="ghost" size="sm" onClick={toggleQr} />
            </HStack>
            <Card variant="default" padding={4}>
              <Icon icon={AccountQrcode} size="lg" color="primary" />
            </Card>
            <VStack gap={0.5} hAlign="center">
              <Text weight="semibold" color="primary">{member.name}</Text>
              <Text size="xsm" color="secondary" hasTabularNumbers>{memberCode} · Show this at PRTU meetings</Text>
            </VStack>
          </VStack>
        ) : (
          <VStack gap={3}>
            <HStack gap={2} vAlign="center" hAlign="between">
              <Text size="xsm" weight="semibold" color="secondary">PRTU MEMBER</Text>
              <Token
                size="sm"
                color="on-card"
                icon={<StatusDot variant={statusVariant} label={statusLabel} />}
                label={statusLabel}
              />
            </HStack>

            <VStack gap={0.5}>
              <Heading level={2} color="primary" textWrap="balance">{member.name}</Heading>
              <Text type="supporting" color="secondary" hasTabularNumbers>
                {memberCode} · {ROLE_LABEL[member.role]}
              </Text>
              <Text type="supporting" color="secondary" textWrap="pretty">
                {member.school} · {member.district}
              </Text>
            </VStack>

            <VStack gap={1.5}>
              <ProgressBar
                label={`${paidThisYear} of 12 months paid in ${currentYear}`}
                isLabelHidden
                value={paidThisYear}
                max={12}
                variant={st.active ? 'success' : 'warning'}
              />
              <HStack gap={2} vAlign="center" hAlign="between">
                <Text size="xsm" color="secondary" hasTabularNumbers>
                  {paidThisYear} of 12 months paid {currentYear}
                </Text>
                <Button label="QR" variant="ghost" size="sm" icon={<Icon icon={AccountQrcode} size="sm" />} onClick={toggleQr} />
              </HStack>
            </VStack>
          </VStack>
        )}
      </MediaTheme>
    </Card>
  );
}

export function MembershipCard({
  st,
  joined,
  activeAfter = ACTIVE_AFTER,
  fee = FEE,
  onPay,
  onSelectPaidMonth,
}: {
  st: MemberStatus;
  joined: string;
  activeAfter?: number;
  fee?: number;
  onPay?: () => void;
  onSelectPaidMonth?: (ym: string) => void;
}) {
  const {isPhone, isVeryNarrow, isLargeText} = useMobileLayout();
  const [range, setRange] = useState<'3y' | '1y'>('3y');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const nowKey = monthKey();
  const currentYear = Number(nowKey.slice(0, 4));
  const joinedYear = Number(joined.slice(0, 4)) || currentYear;
  const yearChoices = [currentYear - 2, currentYear - 1, currentYear].filter((y) => y >= joinedYear);
  const availableYears = yearChoices.length > 0 ? yearChoices : [currentYear];
  const [mobileYear, setMobileYear] = useState<number>(currentYear);
  const years = isPhone ? [availableYears.includes(mobileYear) ? mobileYear : currentYear] : range === '3y' ? [currentYear - 2, currentYear - 1, currentYear] : [currentYear];

  // Compute running consecutive streak up to every month so GitHub-style emerald intensity deepens along unbroken streaks
  const streakAt = (key: string) => {
    let k = key;
    let n = 0;
    while (st.paid.has(k)) {
      n++;
      k = addMonths(k, -1);
    }
    return n;
  };

  const rows = years.map((year) => {
    const cells: HeatmapCell[] = MONTHS_SHORT.map((_, idx) => {
      const key = `${year}-${String(idx + 1).padStart(2, '0')}`;
      const label = monthLabel(key);
      if (key > nowKey) {
        return {key, label, status: 'future', variant: 'contrib-empty', streakAt: 0, tooltip: `${label} · Upcoming`};
      }
      if (key < joined) {
        return {key, label, status: 'na', variant: 'contrib-empty', streakAt: 0, tooltip: `${label} · Before joining`};
      }
      if (st.paid.has(key)) {
        const s = streakAt(key);
        return {
          key,
          label,
          status: 'paid',
          variant: paidVariantForStreak(s),
          streakAt: s,
          tooltip: `${label} · Paid ${inr(fee)} · Streak month ${s}`,
        };
      }
      if (key === nowKey) {
        return {key, label, status: 'due', variant: 'contrib-due', streakAt: 0, tooltip: `${label} · Due now (${inr(fee)})`};
      }
      return {key, label, status: 'missed', variant: 'contrib-missed', streakAt: 0, tooltip: `${label} · Missed`};
    });
    return {year, cells};
  });

  const allCells = rows.flatMap((r) => r.cells);
  const eligibleCount = allCells.filter((c) => c.status === 'paid' || c.status === 'due' || c.status === 'missed').length;
  const paidCount = allCells.filter((c) => c.status === 'paid').length;
  const selected = selectedKey ? allCells.find((c) => c.key === selectedKey) ?? null : null;

  return (
    <Card padding={isPhone ? 4 : 5} elevation="low">
      <VStack gap={4}>
        <HStack gap={3} vAlign="center" wrap="wrap">
          <StackItem size="fill">
            <VStack gap={0.5}>
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Heading level={2}>Membership</Heading>
                <ActiveTag isActive={st.active} />
              </HStack>
              <Text type="supporting" color="secondary" textWrap="pretty">
                {paidCount} contribution{paidCount === 1 ? '' : 's'} in {years.length === 1 ? years[0] : `${years[0]}–${years[years.length - 1]}`}
                {` · ${st.streak} continuous month${st.streak === 1 ? '' : 's'} paid`}
                {!st.active && ` · ${Math.max(0, activeAfter - st.streak)} more to become active`}
              </Text>
            </VStack>
          </StackItem>
          {!isPhone && (
            <SegmentedControl
              label="Contribution range"
              value={range}
              onChange={(v) => { setRange(v as '3y' | '1y'); setSelectedKey(null); }}
              size="sm"
            >
              <SegmentedControlItem value="1y" label="1Y" />
              <SegmentedControlItem value="3y" label="3Y" />
            </SegmentedControl>
          )}
        </HStack>

        {isPhone && availableYears.length > 1 && (
          <SegmentedControl
            label="Select year"
            size="lg"
            value={String(years[0])}
            onChange={(v) => { setMobileYear(Number(v)); setSelectedKey(null); }}
            layout="fill"
          >
            {availableYears.map((y) => (
              <SegmentedControlItem key={y} value={String(y)} label={String(y)} />
            ))}
          </SegmentedControl>
        )}

        {!isPhone && !st.active && (
          <ProgressBar
            label="Progress toward active status"
            isLabelHidden
            hasValueLabel
            formatValueLabel={(val, max) => `${val} / ${max} mo`}
            value={Math.min(st.streak, activeAfter)}
            max={activeAfter}
            variant="warning"
          />
        )}

        {isPhone ? (
          <VStack gap={3}>
            <VStack gap={1.5}>
              <HStack gap={2} vAlign="center" hAlign="between">
                <Text type="supporting" color="secondary">Months paid in {years[0]}</Text>
                <Text type="supporting" weight="semibold" hasTabularNumbers>{paidCount} / 12</Text>
              </HStack>
              <ProgressBar
                label={`Months paid in ${years[0]}`}
                isLabelHidden
                value={paidCount}
                max={12}
                variant={st.dues.length > 0 ? 'warning' : 'success'}
              />
              {st.dues.length > 0 && (
                <Text size="xsm" color="warning" hasTabularNumbers>
                  {st.dues.length} month{st.dues.length === 1 ? '' : 's'} due · {inr(st.dues.length * fee)}
                </Text>
              )}
            </VStack>
            <Grid columns={isVeryNarrow || isLargeText ? 3 : 4} gap={2}>
              {rows[0].cells.map((cell, idx) => {
                const isSelected = selectedKey === cell.key;
                const statusWord =
                  cell.status === 'paid' ? 'Paid'
                  : cell.status === 'due' ? 'Due'
                  : cell.status === 'missed' ? 'Missed'
                  : '—';
                const statusGlyph =
                  cell.status === 'paid' ? BasicCheck
                  : cell.status === 'due' ? AccountClock
                  : cell.status === 'missed' ? AccountAlertCircle
                  : undefined;
                const statusTextColor =
                  cell.status === 'paid' ? 'success'
                  : cell.status === 'due' ? 'warning'
                  : cell.status === 'missed' ? 'error'
                  : 'secondary';
                const handleCellTap = () => {
                  if (cell.status === 'paid' && onSelectPaidMonth) {
                    onSelectPaidMonth(cell.key);
                    return;
                  }
                  if ((cell.status === 'due' || cell.status === 'missed') && onPay) {
                    onPay();
                    return;
                  }
                  setSelectedKey(isSelected ? null : cell.key);
                };
                return (
                  <ClickableCard
                    key={cell.key}
                    label={cell.tooltip}
                    variant={mobileTileVariant(cell.status)}
                    elevation={isSelected ? 'med' : 'none'}
                    padding={2}
                    onClick={handleCellTap}
                  >
                    <VStack gap={0.5} hAlign="center" vAlign="center" height="100%">
                      <Text size="sm" weight="semibold" textWrap="nowrap">{MONTHS_SHORT[idx]}</Text>
                      <HStack gap={0.5} vAlign="center">
                        {statusGlyph && <Icon icon={statusGlyph} size="xsm" color={statusTextColor} />}
                        <Text size="xsm" color={statusTextColor} textWrap="nowrap">{statusWord}</Text>
                      </HStack>
                    </VStack>
                  </ClickableCard>
                );
              })}
            </Grid>
          </VStack>
        ) : (
          <Card variant="muted" padding={4}>
            <VStack gap={2}>
              <HStack gap={2} vAlign="center">
                <VStack width={36}>
                  <Text type="supporting" color="secondary" size="2xs">Year</Text>
                </VStack>
                <StackItem size="fill">
                  <Grid columns={12} gap={1}>
                    {MONTHS_SHORT.map((m) => (
                      <Text key={m} size="2xs" color="secondary" justify="center">
                        {m}
                      </Text>
                    ))}
                  </Grid>
                </StackItem>
              </HStack>

              {rows.map(({year, cells}) => (
                <HStack key={year} gap={2} vAlign="center">
                  <VStack width={36}>
                    <Text size="sm" color="secondary" hasTabularNumbers>{year}</Text>
                  </VStack>
                  <StackItem size="fill">
                    <Grid columns={12} gap={1}>
                      {cells.map((cell) => {
                        const isSelected = selectedKey === cell.key;
                        return (
                          <Tooltip key={cell.key} content={cell.tooltip} placement="above" delay={60}>
                            <ClickableCard
                              label={cell.tooltip}
                              variant={cell.variant}
                              elevation={isSelected ? 'med' : 'none'}
                              padding={0}
                              height={24}
                              onClick={() => setSelectedKey(isSelected ? null : cell.key)}
                            />
                          </Tooltip>
                        );
                      })}
                    </Grid>
                  </StackItem>
                </HStack>
              ))}

              <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap" paddingBlockStart={2}>
                <HStack gap={3} vAlign="center" wrap="wrap">
                  <HStack gap={1} vAlign="center">
                    <Card variant="contrib-due" width={12} height={12} padding={0} />
                    <Text size="sm" color="secondary">Due now</Text>
                  </HStack>
                  <HStack gap={1} vAlign="center">
                    <Card variant="contrib-missed" width={12} height={12} padding={0} />
                    <Text size="sm" color="secondary">Missed</Text>
                  </HStack>
                  <Text size="sm" color="secondary">
                    {eligibleCount > 0 ? `${Math.round((paidCount / eligibleCount) * 100)}% consistency` : ''}
                  </Text>
                </HStack>
                <HStack gap={1} vAlign="center">
                  <Text size="sm" color="secondary">Less</Text>
                  {LEGEND_SCALE.map((v) => (
                    <Card key={v} variant={v} width={12} height={12} padding={0} />
                  ))}
                  <Text size="sm" color="secondary">More</Text>
                </HStack>
              </HStack>
            </VStack>
          </Card>
        )}

        {selected && (
          <Card
            variant={
              selected.status === 'paid'
                ? 'green'
                : selected.status === 'due'
                  ? 'orange'
                  : selected.status === 'missed'
                    ? 'red'
                    : 'default'
            }
            padding={3}
          >
            <HStack gap={3} vAlign="center" wrap="wrap">
              <StackItem size="fill">
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Card variant={selected.variant} width={16} height={16} padding={0} />
                  <Text weight="semibold">{selected.label}</Text>
                  <Text type="supporting" color="secondary">
                    {selected.status === 'paid'
                      ? `Paid ${inr(fee)} · Streak month ${selected.streakAt}`
                      : selected.status === 'due'
                        ? `Due now (${inr(fee)})`
                        : selected.status === 'missed'
                          ? 'Missed — breaks continuous streak until cleared'
                          : selected.status === 'future'
                            ? 'Upcoming month'
                            : 'Before joining date'}
                  </Text>
                </HStack>
              </StackItem>
              {(selected.status === 'due' || selected.status === 'missed') && onPay && (
                <Button label="Pay now" variant="primary" size="sm" onClick={onPay} />
              )}
            </HStack>
          </Card>
        )}
      </VStack>
    </Card>
  );
}

const PAY_MODES_SELF = ['UPI (GPay / PhonePe)', 'NetBanking / IMPS', 'Bank transfer'];
const PAY_MODES_OFFICE = ['UPI (GPay / PhonePe)', 'Bank transfer', 'Cash / District Receipt'];

export function PaySheet({isOpen, onClose, member, dues, fee = FEE, isSelf}: {isOpen: boolean; onClose: () => void; member: Member; dues: string[]; fee?: number; isSelf?: boolean}) {
  const modes = isSelf ? PAY_MODES_SELF : PAY_MODES_OFFICE;
  const [sel, setSel] = useState<string[]>(dues);
  const [mode, setMode] = useState<string>(modes[0]);
  const [refInput, setRefInput] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSel(dues);
      setMode(modes[0]);
      setRefInput('');
    }
  }, [isOpen, dues]); // eslint-disable-line react-hooks/exhaustive-deps

  const allSelected = sel.length === dues.length;
  const done = () => { onClose(); };

  const submitPay = () => {
    const prefix = mode.startsWith('UPI') ? 'UPI' : mode.startsWith('Cash') ? 'RCPT' : 'IMPS';
    const receiptRef = refInput.trim() || `PRTU-${prefix}-${String(Math.floor(100000 + Math.random() * 900000))}`;
    return act(
      {type: 'pay', memberId: member.id, months: sel, mode, ref: receiptRef},
      {
        title: `${inr(sel.length * fee)} paid`,
        text: `Receipt ${receiptRef} posted to the open ledger`,
        tone: 'success',
        action: {label: 'View ledger', href: '#/ledger'},
      },
    );
  };

  return (
    <ActionSheet
      isOpen={isOpen}
      title={isSelf ? 'Pay subscription' : `Record payment · ${member.name}`}
      subtitle={`${inr(fee)} per month · ${sel.length} of ${dues.length} due month${dues.length === 1 ? '' : 's'} selected.`}
      submitLabel={sel.length ? `${isSelf ? 'Pay' : 'Record'} ${inr(sel.length * fee)}` : 'Select at least 1 month'}
      isSubmitDisabled={sel.length === 0}
      bottomSheetHeight="hug"
      onClose={done}
      onSubmit={submitPay}
    >
      {dues.length > 1 && (
        <HStack gap={2} hAlign="end">
          <Button
            label={allSelected ? 'Clear all' : 'Select all'}
            variant="ghost"
            size="sm"
            onClick={() => setSel(allSelected ? [] : dues)}
          />
        </HStack>
      )}
      <CheckboxList label="Months due" isLabelHidden value={sel} onChange={setSel} hasDividers>
        {dues.map((k) => <CheckboxListItem key={k} value={k} label={monthLabel(k)} />)}
      </CheckboxList>
      <Selector label="Payment method" value={mode} onChange={(x) => x && setMode(x)} options={modes} />
      <TextInput
        label="UTR / Receipt reference"
        value={refInput}
        onChange={setRefInput}
        placeholder="Auto-generated if left blank"
        description="Optional — an instant receipt ID is generated and logged on the open ledger."
        isOptional
      />
    </ActionSheet>
  );
}
