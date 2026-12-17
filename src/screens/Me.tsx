import {useEffect, useState} from 'react';
import {AlertDialog} from '@astryxdesign/core/AlertDialog';
import {BottomSheet} from '@astryxdesign/core/BottomSheet';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Divider} from '@astryxdesign/core/Divider';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {HStack, Layout, LayoutContent, StackItem, VStack} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {Switch} from '@astryxdesign/core/Switch';
import {Text} from '@astryxdesign/core/Text';
import {Token} from '@astryxdesign/core/Token';
import {
  AccountQrcode,
  AccountSettings,
  AccountUsers2,
  BasicLight,
  BasicLogout,
  BasicMonitor,
  BasicMoon,
  CurrencyCoinRupee,
  FundReceiptLines,
  TradeChevronRight,
  TradeRefresh,
} from 'finicon';
import {DEMO_OTP, formatPhone} from '../demoConfig';
import {DEFAULT_SETTINGS, getSettings, inr, monthLabel, ROLE_LABEL} from '../domain';
import {act, derive, resetDemo, setTextScale, setThemeMode, signIn, signOut, toast, updateNotificationPrefs, useStore} from '../store';
import {
  ActionSheet,
  IconActionRow,
  IconPlate,
  MemberAvatar,
  PageTitle,
  RoleToken,
  SectionHeader,
  StatusPill,
  useMobileLayout,
  type IconActionItem,
} from '../ui';
import {TransactionReceiptSheet} from './Ledger';
import {CaseRows, MembershipCard, MemberSignatureCard, PaySheet, ProfileHeader} from './Members';
import type {DB, FundSettings, LedgerEntry, Member, TextScale, ThemeMode} from '../types';

export function Me({db, me}: {db: DB; me: Member}) {
  const {notifPrefs, themeMode, textScale} = useStore();
  const {isPhone, isVeryNarrow} = useMobileLayout();
  const st = derive(db).status.get(me.id)!;
  const cfg = getSettings(db);
  const [paying, setPaying] = useState(false);
  const [editingSettings, setEditingSettings] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [receipt, setReceipt] = useState<LedgerEntry | null>(null);
  const cases = db.cases.filter((c) => c.memberId === me.id);
  const myPayments = db.ledger.filter((e) => e.type === 'subscription' && e.memberId === me.id);
  const paidTotal = myPayments.reduce((s, e) => s + e.amount, 0);

  const sharedSheets = (
    <>
      <PaySheet isOpen={paying} onClose={() => setPaying(false)} member={me} dues={st.dues} fee={cfg.fee} isSelf />
      {me.role === 'admin' && (
        <FundSettingsSheet isOpen={editingSettings} onClose={() => setEditingSettings(false)} current={cfg} />
      )}
      <TransactionReceiptSheet db={db} entry={receipt} onClose={() => setReceipt(null)} />
      <AlertDialog
        isOpen={resetting}
        onOpenChange={setResetting}
        title="Reset demo data?"
        description="All cases, votes, payments, settings, notification preferences, and photos added in this browser will be replaced with the original demo data."
        actionLabel="Reset demo data"
        actionVariant="destructive"
        onAction={() => {
          resetDemo();
          setResetting(false);
        }}
      />
    </>
  );

  if (isPhone) {
    const pad = isVeryNarrow ? 3 : 4;
    const duesTotal = st.dues.length * cfg.fee;
    const actionItems: IconActionItem[] = [
      ...(st.dues.length > 0
        ? [{key: 'pay', label: 'Pay', icon: CurrencyCoinRupee, onClick: () => setPaying(true)}]
        : []),
      {key: 'history', label: 'History', icon: FundReceiptLines, href: '#/ledger'},
      {key: 'qr', label: showQr ? 'Card' : 'Card QR', icon: AccountQrcode, onClick: () => setShowQr((x) => !x)},
    ];

    return (
      <VStack gap={5}>
        <PageTitle title="Me" />

        {/* C05 Signature PRTU Membership Card */}
        <MemberSignatureCard
          member={me}
          st={st}
          showQr={showQr}
          onToggleQr={() => setShowQr((x) => !x)}
        />

        {/* C07 Icon Action Row (Pay only when dues > 0; History; Card QR) */}
        <IconActionRow items={actionItems} />

        {/* Due row ONLY when dues > 0 (fixes F-25: no ₹0 due card) */}
        {st.dues.length > 0 && (
          <Card variant="group" padding={4}>
            <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
              <HStack gap={3} vAlign="center">
                <IconPlate icon={CurrencyCoinRupee} tone="warning" shape="circle" size={40} />
                <VStack gap={0}>
                  <Text weight="semibold" hasTabularNumbers>
                    Due: {inr(duesTotal)}
                  </Text>
                  <Text type="supporting" color="secondary">
                    {st.dues.length} month{st.dues.length === 1 ? '' : 's'} unpaid
                  </Text>
                </VStack>
              </HStack>
              <Button
                label={`Pay ${inr(duesTotal)}`}
                variant="primary"
                size="md"
                onClick={() => setPaying(true)}
              />
            </HStack>
          </Card>
        )}

        {/* C28 Year membership grid */}
        <MembershipCard
          st={st}
          joined={me.joined}
          activeAfter={cfg.activeAfter}
          fee={cfg.fee}
          onPay={st.dues.length > 0 ? () => setPaying(true) : undefined}
          onSelectPaidMonth={(ym) => {
            const match = myPayments.find((e) => e.month === ym);
            if (match) setReceipt(match);
          }}
        />

        {/* My cases */}
        <VStack gap={2}>
          <SectionHeader title="My cases" count={cases.length} actionLabel="All" actionHref="#/cases" />
          {cases.length ? (
            <CaseRows cases={cases.slice(0, 3)} />
          ) : (
            <Card variant="group" padding={5}>
              <EmptyState
                isCompact
                title="No cases yet"
                description="Active members can raise a welfare support request anytime."
                actions={<Button label="Raise a case" variant="secondary" href="#/cases/new" />}
              />
            </Card>
          )}
        </VStack>

        {/* C36 Display group */}
        <VStack gap={2}>
          <SectionHeader title="Display" />
          <Card variant="group" padding={4}>
            <VStack gap={4}>
              <VStack gap={2}>
                <Text weight="semibold">Appearance</Text>
                <SegmentedControl
                  label="Appearance"
                  size="lg"
                  value={themeMode}
                  onChange={(m) => setThemeMode(m as ThemeMode)}
                  layout="fill"
                >
                  <SegmentedControlItem value="light" label="Light" icon={<Icon icon={BasicLight} />} />
                  <SegmentedControlItem value="dark" label="Dark" icon={<Icon icon={BasicMoon} />} />
                  <SegmentedControlItem value="system" label="System" icon={<Icon icon={BasicMonitor} />} />
                </SegmentedControl>
              </VStack>
              <Divider />
              <VStack gap={2}>
                <Text weight="semibold">Text size</Text>
                <SegmentedControl
                  label="Text size"
                  size="lg"
                  value={textScale}
                  onChange={(v) => setTextScale(v as TextScale)}
                  layout="fill"
                >
                  <SegmentedControlItem value="standard" label={isVeryNarrow ? 'Std' : 'Standard'} />
                  <SegmentedControlItem value="large" label="Large" />
                  <SegmentedControlItem value="xlarge" label="Extra" />
                </SegmentedControl>
              </VStack>
            </VStack>
          </Card>
        </VStack>

        {/* C36 Notifications switches */}
        <VStack gap={2}>
          <SectionHeader title="Notifications" />
          <Card variant="group" padding={4}>
            <VStack gap={4}>
              <Switch
                label="New cases to vote on"
                description="Notify when active polls need your vote"
                value={notifPrefs.polls}
                onChange={(v) => updateNotificationPrefs({polls: v})}
                labelPosition="start"
                labelSpacing="spread"
                width="100%"
              />
              <Divider />
              <Switch
                label="Dues reminders"
                description="Remind when monthly dues are unpaid"
                value={notifPrefs.dues}
                onChange={(v) => updateNotificationPrefs({dues: v})}
                labelPosition="start"
                labelSpacing="spread"
                width="100%"
              />
              <Divider />
              <Switch
                label="Case updates"
                description="Approvals, document requests, disbursements, and outcomes"
                value={notifPrefs.cases}
                onChange={(v) => updateNotificationPrefs({cases: v})}
                labelPosition="start"
                labelSpacing="spread"
                width="100%"
              />
              <Divider />
              <Switch
                label="Confirmation toasts"
                description="Brief confirmations after actions (errors always stay on)"
                value={notifPrefs.toasts}
                onChange={(v) => updateNotificationPrefs({toasts: v})}
                labelPosition="start"
                labelSpacing="spread"
                width="100%"
              />
            </VStack>
          </Card>
        </VStack>

        {/* C36 Fund settings (admin only — tappable value rows, fixes "E." truncation F-26) */}
        {me.role === 'admin' && (
          <VStack gap={2}>
            <SectionHeader title="Fund settings" />
            <Card variant="group" padding={0}>
              <List hasDividers>
                <ListItem
                  label={<Text weight="medium">Monthly fee</Text>}
                  endContent={
                    <HStack gap={1.5} vAlign="center">
                      <Text color="secondary" hasTabularNumbers>{inr(cfg.fee)}</Text>
                      <Icon icon={TradeChevronRight} size="sm" color="secondary" />
                    </HStack>
                  }
                  onClick={() => setEditingSettings(true)}
                />
                <ListItem
                  label={<Text weight="medium">Active streak</Text>}
                  endContent={
                    <HStack gap={1.5} vAlign="center">
                      <Text color="secondary" hasTabularNumbers>{cfg.activeAfter} mo</Text>
                      <Icon icon={TradeChevronRight} size="sm" color="secondary" />
                    </HStack>
                  }
                  onClick={() => setEditingSettings(true)}
                />
                <ListItem
                  label={<Text weight="medium">Case limit</Text>}
                  endContent={
                    <HStack gap={1.5} vAlign="center">
                      <Text color="secondary" hasTabularNumbers>{inr(cfg.caseMin)}–{inr(cfg.caseCap)}</Text>
                      <Icon icon={TradeChevronRight} size="sm" color="secondary" />
                    </HStack>
                  }
                  onClick={() => setEditingSettings(true)}
                />
                <ListItem
                  label={<Text weight="medium">Poll window</Text>}
                  endContent={
                    <HStack gap={1.5} vAlign="center">
                      <Text color="secondary" hasTabularNumbers>{cfg.pollDays} day{cfg.pollDays === 1 ? '' : 's'}</Text>
                      <Icon icon={TradeChevronRight} size="sm" color="secondary" />
                    </HStack>
                  }
                  onClick={() => setEditingSettings(true)}
                />
              </List>
            </Card>
          </VStack>
        )}

        {/* C36 Demo account switcher row -> C22 sheet */}
        <VStack gap={2}>
          <SectionHeader title="Demo" />
          <Card variant="group" padding={0}>
            <List>
              <ListItem
                startContent={<IconPlate icon={AccountUsers2} shape="settings" />}
                label={<Text weight="medium">Switch demo account</Text>}
                description={<Text type="supporting" color="secondary">{me.name} · {ROLE_LABEL[me.role]}</Text>}
                endContent={<Icon icon={TradeChevronRight} size="sm" color="secondary" />}
                onClick={() => setSwitcherOpen(true)}
              />
            </List>
          </Card>
        </VStack>

        {/* Sign out & Reset demo data (C36 centred rows) */}
        <VStack gap={2} hAlign="stretch">
          <Card variant="group" padding={0}>
            <Button
              label="Sign out"
              variant="ghost"
              size="lg"
              width="full"
              onClick={signOut}
            >
              <Text weight="semibold" color="accent">Sign out</Text>
            </Button>
          </Card>
          <Card variant="group" padding={0}>
            <Button
              label="Reset demo data"
              variant="ghost"
              size="lg"
              width="full"
              onClick={() => setResetting(true)}
            >
              <Text weight="semibold" color="error">Reset demo data</Text>
            </Button>
          </Card>
        </VStack>

        <Text size="xsm" color="secondary" justify="center">
          PRTU Welfare · demo build 2026.12
        </Text>

        {/* Demo account switcher sheet (C22 + C12 rows) */}
        <BottomSheet
          isOpen={switcherOpen}
          onOpenChange={setSwitcherOpen}
          label="Switch demo account"
          purpose="info"
          height="capped"
          padding={0}
        >
          <Layout
            height="auto"
            header={
              <HStack gap={2} vAlign="center" hAlign="between" paddingInline={pad} paddingBlock={3}>
                <HStack width={72} hAlign="start">
                  <Button label="Done" variant="ghost" size="md" onClick={() => setSwitcherOpen(false)} />
                </HStack>
                <StackItem size="fill">
                  <Heading level={2} justify="center">Demo accounts</Heading>
                </StackItem>
                <HStack width={72} aria-hidden="true" />
              </HStack>
            }
            content={
              <LayoutContent padding={pad}>
                <VStack gap={3}>
                  <Card variant="group" padding={0}>
                    <List hasDividers>
                      {db.members.slice(0, 8).map((m) => {
                        const isCurrent = m.id === me.id;
                        return (
                          <ListItem
                            key={m.id}
                            align="center"
                            startContent={<MemberAvatar id={m.id} name={m.name} size={40} tooltip={false} />}
                            label={<Text weight={isCurrent ? 'semibold' : 'medium'}>{m.name}</Text>}
                            description={
                              <Text type="supporting" color="secondary">
                                {ROLE_LABEL[m.role]} · {m.district}
                              </Text>
                            }
                            endContent={
                              isCurrent ? (
                                <StatusPill tone="accent" label="Current" />
                              ) : (
                                <Icon icon={TradeChevronRight} size="sm" color="secondary" />
                              )
                            }
                            onClick={
                              isCurrent
                                ? undefined
                                : () => {
                                    signIn(m.id);
                                    setSwitcherOpen(false);
                                    toast({text: `Switched to ${m.name} (${formatPhone(m.phone)})`, tone: 'info', uniqueId: 'switch-demo'});
                                  }
                            }
                          />
                        );
                      })}
                    </List>
                  </Card>
                  <Text size="xsm" color="secondary" justify="center">
                    Demo OTP is {DEMO_OTP} if you sign out to test login.
                  </Text>
                </VStack>
              </LayoutContent>
            }
          />
        </BottomSheet>

        {sharedSheets}
      </VStack>
    );
  }

  return (
    <VStack gap={6}>
      <ProfileHeader
        m={me}
        phone={formatPhone(me.phone)}
        contributed={inr(paidTotal)}
        joinedLabel={monthLabel(me.joined)}
      />

      {st.dues.length > 0 && (
        <Card padding={5} elevation="low">
          <HStack gap={4} vAlign="center" wrap="wrap">
            <StackItem size="fill">
              <VStack gap={0.5}>
                <Text type="supporting" color="secondary">Subscription due</Text>
                <Text type="display-3" weight="semibold" hasTabularNumbers>{inr(st.dues.length * cfg.fee)}</Text>
                <Text type="supporting" color="secondary">
                  {st.dues.length} month{st.dues.length > 1 ? 's' : ''} · {inr(cfg.fee)}/month
                </Text>
              </VStack>
            </StackItem>
            <Button label="Pay now" variant="primary" size="lg" icon={<Icon icon={CurrencyCoinRupee} />} onClick={() => setPaying(true)} />
          </HStack>
        </Card>
      )}

      <MembershipCard
        st={st}
        joined={me.joined}
        activeAfter={cfg.activeAfter}
        fee={cfg.fee}
        onPay={st.dues.length > 0 ? () => setPaying(true) : undefined}
      />

      <VStack gap={3}>
        <Heading level={2}>My cases</Heading>
        {cases.length ? (
          <CaseRows cases={cases} />
        ) : (
          <Card padding={5}>
            <EmptyState isCompact title="You haven't raised any case" description="Active members can submit a welfare support request anytime." actions={<Button label="Raise a case" variant="secondary" href="#/cases/new" />} />
          </Card>
        )}
      </VStack>

      <VStack gap={3}>
        <VStack gap={0.5}>
          <Heading level={2}>Appearance</Heading>
          <Text type="supporting" color="secondary">Switch between daylight and dark mode</Text>
        </VStack>
        <Card padding={5} elevation="low">
          <SegmentedControl
            label="Color mode"
            value={themeMode}
            onChange={(m) => setThemeMode(m as ThemeMode)}
            layout="fill"
          >
            <SegmentedControlItem value="light" label="Light" icon={<Icon icon={BasicLight} />} />
            <SegmentedControlItem value="dark" label="Dark" icon={<Icon icon={BasicMoon} />} />
            <SegmentedControlItem value="system" label="System" icon={<Icon icon={BasicMonitor} />} />
          </SegmentedControl>
        </Card>
      </VStack>

      <VStack gap={3}>
        <VStack gap={0.5}>
          <Heading level={2}>Notifications</Heading>
          <Text type="supporting" color="secondary">Choose which alerts appear in your notification bell and confirmation toasts</Text>
        </VStack>
        <Card padding={5}>
          <VStack gap={4}>
            <Switch
              label="Open poll alerts"
              description="Notify you when active welfare polls need your vote"
              value={notifPrefs.polls}
              onChange={(v) => updateNotificationPrefs({polls: v})}
              labelPosition="start"
              labelSpacing="spread"
              width="100%"
            />
            <Divider />
            <Switch
              label="Subscription dues reminders"
              description="Show a reminder when monthly dues are unpaid"
              value={notifPrefs.dues}
              onChange={(v) => updateNotificationPrefs({dues: v})}
              labelPosition="start"
              labelSpacing="spread"
              width="100%"
            />
            <Divider />
            <Switch
              label="Case & officer updates"
              description="Track approvals, evidence requests, disbursements, and case outcomes"
              value={notifPrefs.cases}
              onChange={(v) => updateNotificationPrefs({cases: v})}
              labelPosition="start"
              labelSpacing="spread"
              width="100%"
            />
            <Divider />
            <Switch
              label="Action confirmation toasts"
              description="Show brief confirmation toasts after actions (error alerts always stay on)"
              value={notifPrefs.toasts}
              onChange={(v) => updateNotificationPrefs({toasts: v})}
              labelPosition="start"
              labelSpacing="spread"
              width="100%"
            />
          </VStack>
        </Card>
      </VStack>

      {me.role === 'admin' && (
        <VStack gap={3}>
          <HStack gap={2} vAlign="center">
            <StackItem size="fill">
              <VStack gap={0.5}>
                <Heading level={2}>Fund settings</Heading>
                <Text type="supporting" color="secondary">Admin controls for subscription, eligibility, case caps, and voting</Text>
              </VStack>
            </StackItem>
            <Button label="Edit" variant="secondary" icon={<Icon icon={AccountSettings} />} onClick={() => setEditingSettings(true)} />
          </HStack>
          <Card padding={5}>
            <MetadataList label={{position: 'start'}}>
              <MetadataListItem label="Monthly subscription">{inr(cfg.fee)} / month</MetadataListItem>
              <MetadataListItem label="Active membership streak">{cfg.activeAfter} continuous month{cfg.activeAfter === 1 ? '' : 's'}</MetadataListItem>
              <MetadataListItem label="Case amount range">{inr(cfg.caseMin)} – {inr(cfg.caseCap)}</MetadataListItem>
              <MetadataListItem label="Poll voting window">{cfg.pollDays} day{cfg.pollDays === 1 ? '' : 's'}</MetadataListItem>
            </MetadataList>
          </Card>
        </VStack>
      )}

      <Divider />

      <VStack gap={3}>
        <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
          <VStack gap={0.5}>
            <Heading level={2}>Account &amp; demo switcher</Heading>
            <Text type="supporting" color="secondary">Tap any role to switch accounts during a demo, or sign out to test Phone + OTP login</Text>
          </VStack>
          <Token size="sm" color="green" label={`Demo OTP: ${DEMO_OTP}`} />
        </HStack>

        <Card padding={0} elevation="low">
          <List hasDividers>
            {db.members.slice(0, 8).map((m) => {
              const isCurrent = m.id === me.id;
              return (
                <ListItem
                  key={m.id}
                  startContent={<MemberAvatar id={m.id} name={m.name} size="sm" tooltip={false} />}
                  label={
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <Text weight={isCurrent ? 'semibold' : 'medium'}>{m.name}</Text>
                      <RoleToken role={m.role} />
                    </HStack>
                  }
                  description={
                    <Text type="supporting" color="secondary" hasTabularNumbers>
                      {formatPhone(m.phone)} · {m.district}
                    </Text>
                  }
                  endContent={
                    isCurrent ? (
                      <Token size="sm" color="blue" label="Current" />
                    ) : (
                      <Icon icon={TradeChevronRight} size="sm" color="secondary" />
                    )
                  }
                  onClick={
                    isCurrent
                      ? undefined
                      : () => {
                          signIn(m.id);
                          toast({text: `Switched to ${m.name} (${formatPhone(m.phone)})`, tone: 'info', uniqueId: 'switch-demo'});
                        }
                  }
                />
              );
            })}
          </List>
        </Card>

        <HStack gap={3} wrap="wrap">
          <Button label="Sign out" variant="secondary" icon={<Icon icon={BasicLogout} />} onClick={signOut} />
          <Button label="Reset demo data" variant="ghost" icon={<Icon icon={TradeRefresh} />} onClick={() => setResetting(true)} />
        </HStack>
      </VStack>

      {sharedSheets}
    </VStack>
  );
}

const fieldStatus = (message?: string) => (message ? {type: 'error' as const, message} : undefined);

function FundSettingsSheet({
  isOpen,
  onClose,
  current,
}: {
  isOpen: boolean;
  onClose: () => void;
  current: FundSettings;
}) {
  const [draft, setDraft] = useState<FundSettings>(current);

  useEffect(() => {
    if (isOpen) setDraft(current);
  }, [isOpen, current]);

  const setField = <K extends keyof FundSettings>(k: K, val: number | undefined) =>
    setDraft((prev) => ({...prev, [k]: val ?? 0}));

  const feeError =
    draft.fee < 10 || draft.fee > 10_000 ? 'Must be between ₹10 and ₹10,000.' : undefined;
  const activeError =
    draft.activeAfter < 1 || draft.activeAfter > 36 ? 'Must be between 1 and 36 months.' : undefined;
  const minError =
    draft.caseMin < 100 || draft.caseMin > 1_000_000 ? 'Must be between ₹100 and ₹10,00,000.' : undefined;
  const capError =
    draft.caseCap < draft.caseMin
      ? `Must be at least ${inr(draft.caseMin)}.`
      : draft.caseCap > 5_000_000
        ? 'Must be at most ₹50,00,000.'
        : undefined;
  const pollError =
    draft.pollDays < 1 || draft.pollDays > 30 ? 'Must be between 1 and 30 days.' : undefined;

  const isInvalid = Boolean(feeError || activeError || minError || capError || pollError);

  const changes: string[] = [];
  if (draft.fee !== current.fee) changes.push(`Monthly fee: ${inr(current.fee)} → ${inr(draft.fee)}`);
  if (draft.activeAfter !== current.activeAfter) changes.push(`Active streak: ${current.activeAfter} mo → ${draft.activeAfter} mo`);
  if (draft.caseMin !== current.caseMin) changes.push(`Minimum case: ${inr(current.caseMin)} → ${inr(draft.caseMin)}`);
  if (draft.caseCap !== current.caseCap) changes.push(`Maximum case: ${inr(current.caseCap)} → ${inr(draft.caseCap)}`);
  if (draft.pollDays !== current.pollDays) changes.push(`Poll window: ${current.pollDays} d → ${draft.pollDays} d`);

  const isDefault =
    draft.fee === DEFAULT_SETTINGS.fee &&
    draft.activeAfter === DEFAULT_SETTINGS.activeAfter &&
    draft.caseMin === DEFAULT_SETTINGS.caseMin &&
    draft.caseCap === DEFAULT_SETTINGS.caseCap &&
    draft.pollDays === DEFAULT_SETTINGS.pollDays;

  return (
    <ActionSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Fund settings"
      subtitle="Changes apply immediately. Poll duration applies to new polls."
      submitLabel="Save changes"
      width={520}
      bottomSheetHeight="hug"
      isSubmitDisabled={isInvalid || changes.length === 0}
      onSubmit={() => act({type: 'updateSettings', settings: draft}, 'Fund settings updated')}
      review={
        changes.length > 0 ? (
          <Card variant="muted" padding={3}>
            <VStack gap={1}>
              <Text size="sm" weight="semibold">Review changes</Text>
              {changes.map((line) => (
                <Text key={line} type="supporting" color="secondary" hasTabularNumbers>
                  {line}
                </Text>
              ))}
            </VStack>
          </Card>
        ) : undefined
      }
    >
      <Grid columns={{minWidth: 160}} gap={4}>
        <NumberInput
          label="Monthly subscription (₹)"
          value={draft.fee || undefined}
          onChange={(x) => setField('fee', x)}
          min={10}
          max={10_000}
          step={10}
          isIntegerOnly
          description="₹10 – ₹10,000 / month"
          status={fieldStatus(feeError)}
          isRequired
        />
        <NumberInput
          label="Active streak (months)"
          value={draft.activeAfter || undefined}
          onChange={(x) => setField('activeAfter', x)}
          min={1}
          max={36}
          step={1}
          isIntegerOnly
          description="1 – 36 continuous months"
          status={fieldStatus(activeError)}
          isRequired
        />
      </Grid>
      <Grid columns={{minWidth: 160}} gap={4}>
        <NumberInput
          label="Minimum case amount (₹)"
          value={draft.caseMin || undefined}
          onChange={(x) => setField('caseMin', x)}
          min={100}
          max={1_000_000}
          step={500}
          isIntegerOnly
          description="Minimum request allowed"
          status={fieldStatus(minError)}
          isRequired
        />
        <NumberInput
          label="Maximum case amount (₹)"
          value={draft.caseCap || undefined}
          onChange={(x) => setField('caseCap', x)}
          min={draft.caseMin || 100}
          max={5_000_000}
          step={5_000}
          isIntegerOnly
          description="Up to ₹50,00,000 (also capped by balance)"
          status={fieldStatus(capError)}
          isRequired
        />
      </Grid>
      <NumberInput
        label="Poll voting duration (days)"
        value={draft.pollDays || undefined}
        onChange={(x) => setField('pollDays', x)}
        min={1}
        max={30}
        step={1}
        isIntegerOnly
        description="1 – 30 days per voting round"
        status={fieldStatus(pollError)}
        isRequired
      />
      {!isDefault && (
        <HStack hAlign="start">
          <Button
            label="Reset to defaults"
            variant="ghost"
            size="sm"
            onClick={() => setDraft(DEFAULT_SETTINGS)}
          />
        </HStack>
      )}
    </ActionSheet>
  );
}
